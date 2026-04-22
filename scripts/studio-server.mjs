/**
 * studio-server.mjs
 *
 * Workspace management API server.
 * Runs on port 4000 alongside Remotion Studio (port 3000).
 *
 * Usage:
 *   node scripts/studio-server.mjs
 *   npm run studio
 *
 * API:
 *   GET  /api/workspaces            — list all workspaces + build status
 *   GET  /api/workspaces/:slug      — single workspace detail
 *   POST /api/workspaces            — create a new workspace { slug, title, subtitle }
 *   POST /api/build/:slug           — trigger build:assets for a workspace
 *   GET  /api/build/:slug/status    — stream build log (SSE)
 *   POST /api/render/:slug          — trigger remotion render for a workspace
 *   GET  /api/render/:slug/status   — stream render log (SSE)
 *   GET  /api/remotion/status       — is remotion studio running?
 *   POST /api/remotion/start        — start remotion studio
 */

import express from 'express';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {
  mkdir, readFile, writeFile, readdir, access, rm, mkdtemp,
} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {resolveCompositionId, readWorkspacesRegistry, writeWorkspacesRegistry} from './resolve-composition.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cwd = path.join(__dirname, '..');
const WORKSPACES_DIR = path.join(cwd, 'workspaces');
const PORT = process.env.STUDIO_PORT ?? 4000;
const MAX_UPLOAD_SOURCE_CHARS = 24000;
const MAX_FILE_EXCERPT_CHARS = 3200;
const TEXT_EXTENSIONS = new Set(['.txt', '.md', '.markdown', '.json', '.csv', '.tsv', '.html', '.htm', '.xml', '.yaml', '.yml', '.log', '.ini', '.conf']);
const TEXTUTIL_EXTENSIONS = new Set(['.rtf', '.doc', '.docx', '.odt', '.html', '.htm']);
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp']);

// In-memory job store: slug → { status, log[], startedAt, finishedAt }
const buildJobs = new Map();
const renderJobs = new Map();

// ─── History helpers ─────────────────────────────────────────────────────────
const historyDir = (slug) => path.join(WORKSPACES_DIR, slug, '.history');

/** Archive a completed build/render log to .history/build-<ts>.json */
const archiveBuildLog = async (slug, job) => {
  try {
    const dir = historyDir(slug);
    await mkdir(dir, {recursive: true});
    const ts  = new Date(job.startedAt).toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const file = path.join(dir, `build-${ts}.json`);
    await writeFile(file, JSON.stringify({
      slug, startedAt: job.startedAt, finishedAt: job.finishedAt,
      status: job.status, log: job.log,
    }, null, 2));
  } catch { /* non-fatal */ }
};

/** Archive a script snapshot to .history/script-<ts>.json */
const archiveScript = async (slug, script) => {
  try {
    const dir = historyDir(slug);
    await mkdir(dir, {recursive: true});
    const ts  = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const file = path.join(dir, `script-${ts}.json`);
    await writeFile(file, JSON.stringify(script, null, 2));
  } catch { /* non-fatal */ }
};

/** Read history entries for a slug, sorted newest-first */
const readHistory = async (slug, prefix) => {
  try {
    const dir = historyDir(slug);
    const files = (await readdir(dir)).filter(f => f.startsWith(prefix)).sort().reverse();
    return files.map(f => ({file: f, slug}));
  } catch { return []; }
};

// ─── Helpers ────────────────────────────────────────────────────────────────

const wsExists = (slug) => existsSync(path.join(WORKSPACES_DIR, slug));

const readJson = async (filePath) => {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'));
  } catch {
    return null;
  }
};

const clampText = (value, max = MAX_FILE_EXCERPT_CHARS) => {
  const compact = (value ?? '').replace(/\u0000/g, '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if (compact.length <= max) return compact;
  return `${compact.slice(0, max)}\n…`;
};

const safeSegment = (value, fallback = 'file') => {
  const normalized = String(value ?? '')
    .normalize('NFKD')
    .replace(/[^\w.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return normalized || fallback;
};

const sanitizeRelativePath = (relativePath, fallbackName = 'file') => {
  const rawParts = String(relativePath || fallbackName)
    .split(/[\\/]+/)
    .filter(Boolean)
    .slice(-8);
  const safeParts = rawParts.map((part, index) => safeSegment(part, index === rawParts.length - 1 ? fallbackName : 'dir'));
  return safeParts.length ? safeParts.join('/') : safeSegment(fallbackName, 'file');
};

const decodeDataUrl = (dataUrl) => {
  const match = /^data:([^;,]+)?;base64,(.+)$/s.exec(String(dataUrl ?? ''));
  if (!match) {
    throw new Error('上传内容缺少合法 data URL');
  }
  return {
    mimeType: match[1] || 'application/octet-stream',
    buffer: Buffer.from(match[2], 'base64'),
  };
};

const runCommandCapture = (command, args) => new Promise((resolve, reject) => {
  const proc = spawn(command, args, {cwd, stdio: ['ignore', 'pipe', 'pipe']});
  let stdout = '';
  let stderr = '';
  proc.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
  proc.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
  proc.on('error', reject);
  proc.on('close', (code) => {
    if (code === 0) resolve({stdout, stderr});
    else reject(new Error(stderr.trim() || `${command} exited with code ${code}`));
  });
});

const maybeExtractPdfText = async (filePath) => {
  try {
    const {stdout} = await runCommandCapture('pdftotext', ['-layout', filePath, '-']);
    return stdout;
  } catch {
    return '';
  }
};

const maybeExtractTextutilText = async (filePath) => {
  try {
    const {stdout} = await runCommandCapture('textutil', ['-convert', 'txt', '-stdout', filePath]);
    return stdout;
  } catch {
    return '';
  }
};

const extractAttachmentText = async ({buffer, filePath, ext, mimeType}) => {
  if (TEXT_EXTENSIONS.has(ext) || mimeType.startsWith('text/') || mimeType === 'application/json') {
    return buffer.toString('utf8');
  }
  if (TEXTUTIL_EXTENSIONS.has(ext)) {
    return maybeExtractTextutilText(filePath);
  }
  if (ext === '.pdf') {
    return maybeExtractPdfText(filePath);
  }
  return '';
};

const buildSourceContext = (processedFiles) => {
  const blocks = processedFiles.map((file) => {
    const header = `文件: ${file.relativePath}\n类型: ${file.kind}${file.mimeType ? ` (${file.mimeType})` : ''}`;
    if (file.url) {
      return `${header}\n可用图片资源: ${file.url}`;
    }
    if (file.excerpt) {
      return `${header}\n摘录:\n${file.excerpt}`;
    }
    return `${header}\n说明: 该文件已导入，但当前只能作为附件资源引用。`;
  });
  return clampText(blocks.join('\n\n---\n\n'), MAX_UPLOAD_SOURCE_CHARS);
};

const prepareUploadedSources = async (slug, attachments = []) => {
  const publicUploadsDir = path.join(cwd, 'public', 'workspaces', slug, 'uploads');
  await mkdir(publicUploadsDir, {recursive: true});

  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'video-agi-upload-'));
  try {
    const processedFiles = [];
    for (const attachment of attachments.slice(0, 40)) {
      if (!attachment?.dataUrl || !attachment?.name) continue;
      const {buffer, mimeType} = decodeDataUrl(attachment.dataUrl);
      const ext = path.extname(attachment.name).toLowerCase();
      const relativePath = sanitizeRelativePath(attachment.relativePath || attachment.name, attachment.name);
      const tempPath = path.join(tempRoot, relativePath);
      await mkdir(path.dirname(tempPath), {recursive: true});
      await writeFile(tempPath, buffer);

      if (mimeType.startsWith('image/') || IMAGE_EXTENSIONS.has(ext)) {
        const publicPath = path.join(publicUploadsDir, relativePath);
        await mkdir(path.dirname(publicPath), {recursive: true});
        await writeFile(publicPath, buffer);
        processedFiles.push({
          name: attachment.name,
          relativePath,
          kind: 'image',
          mimeType,
          url: `workspaces/${slug}/uploads/${relativePath.split(path.sep).join('/')}`,
          width: Number.isFinite(attachment.width) ? attachment.width : undefined,
          height: Number.isFinite(attachment.height) ? attachment.height : undefined,
        });
        continue;
      }

      const extractedText = clampText(await extractAttachmentText({buffer, filePath: tempPath, ext, mimeType}));
      processedFiles.push({
        name: attachment.name,
        relativePath,
        kind: extractedText ? 'document' : 'asset',
        mimeType,
        excerpt: extractedText,
      });
    }

    return {
      files: processedFiles,
      sourceContext: buildSourceContext(processedFiles),
      imageAssets: processedFiles
        .filter((file) => file.kind === 'image' && file.url)
        .map((file) => ({
          name: file.name,
          relativePath: file.relativePath,
          url: file.url,
          width: file.width,
          height: file.height,
        })),
    };
  } finally {
    await rm(tempRoot, {recursive: true, force: true});
  }
};

/** Derive the workspace status from what files exist on disk. */
const getWorkspaceInfo = async (slug) => {
  const wsRoot = path.join(WORKSPACES_DIR, slug);
  const scriptPath = path.join(wsRoot, 'narration-script.json');
  const metaPath = path.join(wsRoot, 'generated', 'video-meta.json');
  const audioPath = path.join(cwd, 'public', 'workspaces', slug, 'narration.m4a');

  const script = await readJson(scriptPath);
  const meta = await readJson(metaPath);

  const built = existsSync(audioPath) && meta !== null;
  const buildJob = buildJobs.get(slug);
  const renderJob = renderJobs.get(slug);

  // Auto-derive category from slug prefix (e.g. "ai-xxx" → "AI", "tech-xxx" → "技术")
  // or use explicit script.category field if set
  const autoCategory = (() => {
    if (script?.category) return script.category;
    const prefix = slug.split('-')[0].toLowerCase();
    const map = {ai:'AI',tech:'技术',science:'科技',history:'历史',bio:'传记',product:'产品',finance:'金融',edu:'教育',news:'资讯',demo:'演示'};
    return map[prefix] ?? '未分类';
  })();

  return {
    slug,
    compositionId: (await resolveCompositionId(slug)) ?? (slug.charAt(0).toUpperCase() + slug.slice(1)),
    title: script?.title ?? slug,
    subtitle: script?.subtitle ?? '',
    category: autoCategory,
    segments: script?.segments?.length ?? 0,
    chapters: script?.chapters?.length ?? 0,
    built,
    durationInFrames: meta?.durationInFrames ?? null,
    totalDurationMs: meta?.totalDurationMs ?? null,
    building: buildJob?.status === 'running',
    rendering: renderJob?.status === 'running',
    buildStatus: buildJob?.status ?? (built ? 'done' : 'idle'),
    renderStatus: renderJob?.status ?? 'idle',
    outputMp4: existsSync(path.join(cwd, 'out', `${slug}.mp4`))
      ? `out/${slug}.mp4`
      : null,
  };
};

/** List all workspace slugs from the filesystem. */
const listSlugs = async () => {
  try {
    const entries = await readdir(WORKSPACES_DIR, {withFileTypes: true});
    return entries
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
};

/** Run a child process and stream output to an SSE job record. */
const runJob = (jobs, slug, command, args, env = {}) => {
  const existing = jobs.get(slug);
  if (existing?.status === 'running') {
    return {alreadyRunning: true};
  }

  const job = {
    status: 'running',
    log: [],
    startedAt: new Date().toISOString(),
    finishedAt: null,
    listeners: new Set(),
  };
  jobs.set(slug, job);

  const proc = spawn(command, args, {
    cwd,
    env: {...process.env, ...env, FORCE_COLOR: '0'},
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const emit = (line, stream = 'stdout') => {
    const entry = {ts: Date.now(), stream, line};
    job.log.push(entry);
    for (const listener of job.listeners) {
      listener(entry);
    }
  };

  const onData = (stream) => (chunk) => {
    chunk.toString().split('\n').filter(Boolean).forEach((line) => emit(line, stream));
  };

  proc.stdout.on('data', onData('stdout'));
  proc.stderr.on('data', onData('stderr'));

  proc.on('close', (code) => {
    job.status = code === 0 ? 'done' : 'error';
    job.finishedAt = new Date().toISOString();
    emit(`[exit ${code}]`, 'system');
    for (const listener of job.listeners) {
      listener(null); // signal end
    }
    job.listeners.clear();
    // Archive the finished log to disk
    archiveBuildLog(slug, job);
  });

  return {started: true};
};

// ─── Template for new workspace ─────────────────────────────────────────────

const makeNarrationScript = (title, subtitle, voiceType = 'BV002_streaming', category = '未分类') => ({
  title,
  subtitle,
  captionSignature: '> AI_之一',  // ← Default signature, can be customized
  category,
  template: 'universal',
  voiceProvider: 'doubao',
  tts: {
    encoding: 'mp3',
    rate: 24000,
    speedRatio: 1.08,
    volumeRatio: 1,
    pitchRatio: 1,
    silenceDuration: 0,
    language: 'cn',
    emotion: '通用',
    gapMs: 200,
    endPadMs: 900,
    voiceType,
  },
  segments: [
    {chapterId: 'intro', text: '在这里写第一句话。'},
    {chapterId: 'intro', text: '在这里写第二句话。'},
  ],
  chapters: [
    {
      id: 'intro',
      index: '00',
      title: '介绍',
      kicker: '开篇',
      summary: '视频开篇摘要。',
      bullets: ['要点一', '要点二'],
      accent: '#F25F4C',
      variant: 'hero',
      layout: 'hero',
      backgroundStyle: 'mesh',
      elements: [
        {type: 'badge', text: '开篇', region: 'hero'},
        {type: 'headline', title: '介绍', text: '视频开篇摘要。', region: 'hero'},
        {type: 'bullet-list', region: 'left', items: [{label: '要点一'}, {label: '要点二'}]},
        {type: 'cards', region: 'right', items: [{title: '数据', value: '???', detail: '说明'}]},
      ],
      cards: [{title: '数据', value: '???', detail: '说明'}],
    },
  ],
});

// ─── Express app ────────────────────────────────────────────────────────────

const app = express();
app.use(express.json({limit: '80mb'}));

// CORS — allow Remotion Studio (port 3000) and any local origin
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// ── Serve the management UI ──────────────────────────────────────────────────
app.use(express.static(path.join(cwd, 'public', 'studio')));

// ── GET /api/workspaces ──────────────────────────────────────────────────────
app.get('/api/workspaces', async (_req, res) => {
  const slugs = await listSlugs();
  const infos = await Promise.all(slugs.map(getWorkspaceInfo));
  res.json(infos);
});

// ── GET /api/workspaces/:slug ────────────────────────────────────────────────
app.get('/api/workspaces/:slug', async (req, res) => {
  const {slug} = req.params;
  if (!wsExists(slug)) return res.status(404).json({error: 'Not found'});
  res.json(await getWorkspaceInfo(slug));
});

// ── GET /api/workspaces/:slug/script ────────────────────────────────────────
app.get('/api/workspaces/:slug/script', async (req, res) => {
  const {slug} = req.params;
  const p = path.join(WORKSPACES_DIR, slug, 'narration-script.json');
  if (!existsSync(p)) return res.status(404).json({error: 'Not found'});
  res.json(await readJson(p));
});

// ── PUT /api/workspaces/:slug/script ─────────────────────────────────────────
app.put('/api/workspaces/:slug/script', async (req, res) => {
  const {slug} = req.params;
  if (!wsExists(slug)) return res.status(404).json({error: 'Workspace not found'});

  const body = req.body;
  // Accept either { json: "<string>" } or the script object directly
  let script;
  if (typeof body?.json === 'string') {
    try { script = JSON.parse(body.json); } catch (e) {
      return res.status(400).json({error: `Invalid JSON: ${e.message}`});
    }

  // ── Archive script snapshot to .history before saving ─────
  await archiveScript(slug, script);

  const p = path.join(WORKSPACES_DIR, slug, 'narration-script.json');
  await writeFile(p, JSON.stringify(script, null, 2));
  res.json({ok: true, archived: true});
  } else if (body && typeof body === 'object' && !Array.isArray(body)) {
    script = body;
  } else {
    return res.status(400).json({error: 'Body must be the script object or { json: "<string>" }'});
  }

  // Basic sanity check
  if (!Array.isArray(script?.segments) || !Array.isArray(script?.chapters)) {
    return res.status(400).json({error: 'Script must have "segments" and "chapters" arrays'});
  }

  const scriptPath = path.join(WORKSPACES_DIR, slug, 'narration-script.json');

  // Preserve tts.voiceType from the existing file if the incoming script doesn't set it
  const existing = await readJson(scriptPath);
  if (existing?.tts?.voiceType && !script.tts?.voiceType) {
    script.tts = { ...(script.tts ?? {}), voiceType: existing.tts.voiceType };
  }

  await writeFile(scriptPath, JSON.stringify(script, null, 2));
  // Archive this save to .history/
  archiveScript(slug, script);

  res.json({saved: true, segments: script.segments.length, chapters: script.chapters.length});
});

// ── PATCH /api/workspaces/:slug/voice ────────────────────────────────────────
// Update only tts.voiceType in the narration-script, leaving everything else intact.
app.patch('/api/workspaces/:slug/voice', async (req, res) => {
  const {slug} = req.params;
  if (!wsExists(slug)) return res.status(404).json({error: 'Workspace not found'});
  const {voiceType} = req.body ?? {};
  if (!voiceType || typeof voiceType !== 'string') {
    return res.status(400).json({error: 'voiceType is required'});
  }
  const scriptPath = path.join(WORKSPACES_DIR, slug, 'narration-script.json');
  const script = await readJson(scriptPath);
  if (!script) return res.status(404).json({error: 'Script not found'});
  script.tts = { ...(script.tts ?? {}), voiceType };
  await writeFile(scriptPath, JSON.stringify(script, null, 2));
  res.json({ok: true, voiceType});
});

// ── PATCH /api/workspaces/:slug/meta ─────────────────────────────────────────
// Update title, subtitle, and/or category in the narration-script.
app.patch('/api/workspaces/:slug/meta', async (req, res) => {
  const {slug} = req.params;
  if (!wsExists(slug)) return res.status(404).json({error: 'Workspace not found'});
  const {title, subtitle, category} = req.body ?? {};
  const scriptPath = path.join(WORKSPACES_DIR, slug, 'narration-script.json');
  const script = await readJson(scriptPath);
  if (!script) return res.status(404).json({error: 'Script not found'});
  if (title    !== undefined) script.title    = title;
  if (subtitle !== undefined) script.subtitle = subtitle;
  if (category !== undefined) script.category = category;
  await writeFile(scriptPath, JSON.stringify(script, null, 2));
  // Also update registry label if title changed
  if (title !== undefined) {
    try {
      const entries = await readWorkspacesRegistry();
      const entry = entries.find(e => e.slug === slug);
      if (entry) { entry.label = title; await writeWorkspacesRegistry(entries); }
    } catch { /* non-fatal */ }
  }
  res.json({ok: true, title: script.title, subtitle: script.subtitle, category: script.category});
});

// ── GET /api/workspaces/:slug/history/builds ──────────────────────────────────
app.get('/api/workspaces/:slug/history/builds', async (req, res) => {
  const {slug} = req.params;
  const entries = await readHistory(slug, 'build-');
  const result = await Promise.all(entries.slice(0, 20).map(async ({file}) => {
    try {
      const data = JSON.parse(await readFile(path.join(historyDir(slug), file), 'utf8'));
      return {file, startedAt: data.startedAt, finishedAt: data.finishedAt, status: data.status, lines: data.log?.length ?? 0};
    } catch { return {file, status: 'unknown'}; }
  }));
  res.json(result);
});

// ── GET /api/workspaces/:slug/history/builds/:file ────────────────────────────
app.get('/api/workspaces/:slug/history/builds/:file', async (req, res) => {
  const {slug, file} = req.params;
  if (!file.startsWith('build-') || file.includes('/')) return res.status(400).json({error: 'Invalid'});
  try {
    const data = JSON.parse(await readFile(path.join(historyDir(slug), file), 'utf8'));
    res.json(data);
  } catch { res.status(404).json({error: 'Not found'}); }
});

// ── GET /api/workspaces/:slug/history/scripts ─────────────────────────────────
app.get('/api/workspaces/:slug/history/scripts', async (req, res) => {
  const {slug} = req.params;
  const entries = await readHistory(slug, 'script-');
  const result = entries.slice(0, 30).map(({file}) => {
    const ts = file.replace('script-', '').replace('.json', '').replace('T', ' ').replace(/-(\d{2})-(\d{2})-(\d{3})Z$/, ':$1:$2');
    return {file, savedAt: ts};
  });
  res.json(result);
});

// ── GET /api/workspaces/:slug/history/scripts/:file ───────────────────────────
app.get('/api/workspaces/:slug/history/scripts/:file', async (req, res) => {
  const {slug, file} = req.params;
  if (!file.startsWith('script-') || file.includes('/')) return res.status(400).json({error: 'Invalid'});
  try {
    const data = await readFile(path.join(historyDir(slug), file), 'utf8');
    res.setHeader('Content-Type', 'application/json');
    res.send(data);
  } catch { res.status(404).json({error: 'Not found'}); }
});

// ── POST /api/workspaces ─────────────────────────────────────────────────────
app.post('/api/workspaces', async (req, res) => {
  const {slug, title = `New Video – ${slug}`, subtitle = '', voiceType = 'BV002_streaming', category = '未分类'} = req.body ?? {};

  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return res.status(400).json({error: 'slug must be lowercase alphanumeric with hyphens'});
  }
  if (wsExists(slug)) {
    return res.status(409).json({error: `Workspace "${slug}" already exists`});
  }

  const wsRoot = path.join(WORKSPACES_DIR, slug);
  await mkdir(path.join(wsRoot, 'generated'), {recursive: true});
  await mkdir(path.join(cwd, 'public', 'workspaces', slug, 'generated'), {recursive: true});
  await mkdir(path.join(cwd, 'outputs', slug), {recursive: true});

  await writeFile(
    path.join(wsRoot, 'narration-script.json'),
    JSON.stringify(makeNarrationScript(title, subtitle, voiceType, category), null, 2),
  );

  // Register in workspaces/registry.json (shared with Root.tsx via import)
  try {
    const entries = await readWorkspacesRegistry();
    if (!entries.find(e => e.slug === slug)) {
      const compositionId = slug.charAt(0).toUpperCase() + slug.slice(1);
      entries.push({compositionId, slug, label: title});
      await writeWorkspacesRegistry(entries);
    }
  } catch { /* non-fatal */ }

  res.status(201).json(await getWorkspaceInfo(slug));
});

// ── DELETE /api/workspaces/:slug ─────────────────────────────────────────────
app.delete('/api/workspaces/:slug', async (req, res) => {
  const {slug} = req.params;
  if (!wsExists(slug)) return res.status(404).json({error: 'Not found'});

  await rm(path.join(WORKSPACES_DIR, slug), {recursive: true, force: true});
  await rm(path.join(cwd, 'public', 'workspaces', slug), {recursive: true, force: true});
  await rm(path.join(cwd, 'outputs', slug), {recursive: true, force: true});
  // leave .cache for now — harmless

  // Remove from registry
  try {
    const entries = await readWorkspacesRegistry();
    await writeWorkspacesRegistry(entries.filter(e => e.slug !== slug));
  } catch { /* non-fatal */ }

  res.json({deleted: slug});
});

// ── POST /api/build/:slug ────────────────────────────────────────────────────
app.post('/api/build/:slug', async (req, res) => {
  const {slug} = req.params;
  if (!wsExists(slug)) return res.status(404).json({error: 'Not found'});

  const result = runJob(
    buildJobs,
    slug,
    'node',
    ['scripts/build-assets.mjs', slug],
  );

  if (result.alreadyRunning) {
    return res.status(409).json({error: 'Build already running'});
  }
  res.json({started: true, slug});
});

// ── GET /api/build/:slug/status (SSE) ───────────────────────────────────────
app.get('/api/build/:slug/status', (req, res) => {
  const {slug} = req.params;
  const job = buildJobs.get(slug);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  if (!job) {
    send({status: 'idle'});
    return res.end();
  }

  // Replay existing log
  for (const entry of job.log) send(entry);

  if (job.status !== 'running') {
    send({status: job.status, done: true});
    return res.end();
  }

  // Subscribe to new lines
  const listener = (entry) => {
    if (entry === null) {
      send({status: job.status, done: true});
      res.end();
    } else {
      send(entry);
    }
  };
  job.listeners.add(listener);
  req.on('close', () => job.listeners.delete(listener));
});

// ── POST /api/render/:slug ───────────────────────────────────────────────────
app.post('/api/render/:slug', async (req, res) => {
  const {slug} = req.params;
  if (!wsExists(slug)) return res.status(404).json({error: 'Not found'});

  const metaPath = path.join(cwd, 'public', 'workspaces', slug, 'generated', 'video-meta.json');
  const audioPath = path.join(cwd, 'public', 'workspaces', slug, 'narration.m4a');
  if (!existsSync(metaPath) || !existsSync(audioPath)) {
    return res.status(400).json({error: 'Workspace not built yet. Run build first.'});
  }

  await mkdir(path.join(cwd, 'out'), {recursive: true});
  const compositionId = (await resolveCompositionId(slug)) ?? (slug.charAt(0).toUpperCase() + slug.slice(1));

  const result = runJob(
    renderJobs,
    slug,
    'npx',
    ['remotion', 'render', 'src/index.ts', compositionId, `out/${slug}.mp4`],
  );

  if (result.alreadyRunning) {
    return res.status(409).json({error: 'Render already running'});
  }
  res.json({started: true, slug});
});

// ── GET /api/reveal/:slug — reveal output MP4 in Finder ─────────────────────
app.get('/api/reveal/:slug', async (req, res) => {
  const {slug} = req.params;
  const mp4 = path.join(cwd, 'out', `${slug}.mp4`);
  if (!existsSync(mp4)) {
    return res.status(404).json({error: 'MP4 not found. Render first.'});
  }
  // macOS: `open -R <file>` reveals the file in Finder
  spawn('open', ['-R', mp4], {detached: true, stdio: 'ignore'}).unref();
  res.json({ok: true});
});

// ── GET /api/render/:slug/status (SSE) ──────────────────────────────────────
app.get('/api/render/:slug/status', (req, res) => {
  const {slug} = req.params;
  const job = renderJobs.get(slug);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  if (!job) {
    send({status: 'idle'});
    return res.end();
  }

  for (const entry of job.log) send(entry);

  if (job.status !== 'running') {
    send({status: job.status, done: true});
    return res.end();
  }

  const listener = (entry) => {
    if (entry === null) {
      send({status: job.status, done: true});
      res.end();
    } else {
      send(entry);
    }
  };
  job.listeners.add(listener);
  req.on('close', () => job.listeners.delete(listener));
});

// ── GET /api/remotion/status ─────────────────────────────────────────────────
app.get('/api/remotion/status', async (_req, res) => {
  try {
    const r = await fetch('http://localhost:3000', {signal: AbortSignal.timeout(1500)});
    res.json({running: r.ok, port: 3000});
  } catch {
    res.json({running: false, port: 3000});
  }
});

// ── POST /api/ai/process-sources ────────────────────────────────────────────
app.post('/api/ai/process-sources', async (req, res) => {
  const {slug, attachments} = req.body ?? {};
  if (!slug || typeof slug !== 'string') {
    return res.status(400).json({error: 'slug is required'});
  }
  if (!Array.isArray(attachments) || attachments.length === 0) {
    return res.status(400).json({error: 'attachments is required'});
  }
  try {
    const prepared = await prepareUploadedSources(slug, attachments);
    res.json({
      ...prepared,
      counts: {
        files: prepared.files.length,
        images: prepared.imageAssets.length,
        documents: prepared.files.filter((file) => file.kind === 'document').length,
      },
    });
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// ── POST /api/remotion/start ─────────────────────────────────────────────────
let remotionProc = null;
app.post('/api/remotion/start', (_req, res) => {
  if (remotionProc && !remotionProc.killed) {
    return res.json({alreadyRunning: true});
  }
  remotionProc = spawn('npx', ['remotion', 'studio', 'src/index.ts'], {
    cwd,
    stdio: 'ignore',
    detached: false,
  });
  res.json({started: true});
});

// ── GET /api/env ─────────────────────────────────────────────────────────────
// Expose safe, non-secret fields from .env (voice_type, cluster_id etc.)
// so the Studio UI can pre-populate the voice selector.
{
  const parseEnvSafe = async () => {
    const envPath = path.join(cwd, '.env');
    try {
      const raw = await readFile(envPath, 'utf8');
      const env = {};
      for (const line of raw.split('\n')) {
        const m = line.match(/^\s*([^#=\s][^=]*?)\s*=\s*(.*?)\s*$/);
        if (m) env[m[1].trim()] = m[2].trim();
      }
      // Return ONLY the safe, non-secret fields the UI needs
      return {
        doubao_voice_type: env.doubao_voice_type ?? 'BV002_streaming',
        doubao_cluster_id: env.doubao_cluster_id ?? 'volcano_tts',
      };
    } catch { return {doubao_voice_type: 'BV012_streaming', doubao_cluster_id: 'volcano_tts'}; }
  };

  app.get('/api/env', async (_req, res) => {
    res.json(await parseEnvSafe());
  });
}

// ── POST /api/ai/generate-script ─────────────────────────────────────────────
// Reads .env for doubao_api_key + doubao_modle_id, loads script-prompt.md as
// system prompt, sends user input to the Doubao chat API, streams the response.
{
  // Load .env once at startup (simple key=value parser, no deps required)
  const loadEnv = async () => {
    const envPath = path.join(cwd, '.env');
    try {
      const raw = await readFile(envPath, 'utf8');
      const env = {};
      for (const line of raw.split('\n')) {
        const m = line.match(/^\s*([^#=\s][^=]*?)\s*=\s*(.*?)\s*$/);
        if (m) env[m[1].trim()] = m[2].trim();
      }
      return env;
    } catch { return {}; }
  };

  // Load system prompt from docs/script-prompt.md (the markdown content itself)
  const loadSystemPrompt = async () => {
    const promptPath = path.join(cwd, 'docs', 'script-prompt.md');
    try { return await readFile(promptPath, 'utf8'); } catch { return ''; }
  };

  // Load research prompt from docs/topic_research.md
  const loadResearchPrompt = async () => {
    const promptPath = path.join(cwd, 'docs', 'topic_research.md');
    try { return await readFile(promptPath, 'utf8'); } catch { return ''; }
  };

  // Load template-specific prompt hints from docs/template-prompts.json
  const TEMPLATE_PROMPTS_PATH = path.join(cwd, 'docs', 'template-prompts.json');
  const loadTemplatePrompts = async () => {
    try {
      return JSON.parse(await readFile(TEMPLATE_PROMPTS_PATH, 'utf8'));
    } catch { return {}; }
  };

  const ELEMENT_CATALOG_PATH = path.join(cwd, 'docs', 'scene-elements.json');
  const loadElementCatalog = async () => {
    try {
      return JSON.parse(await readFile(ELEMENT_CATALOG_PATH, 'utf8'));
    } catch { return {}; }
  };

  // Build date context string
  const buildDateContext = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `当前日期：${y}年${m}月${d}日。请确保生成内容中的时间引用准确、不过时。如引用最新事件，请基于此日期判断时效性。`;
  };

  // Shared helper: call Doubao chat API (non-streaming), return full text
  const callDoubaoSync = async ({apiKey, modelId, systemPrompt, userContent}) => {
    const API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          {role: 'system', content: systemPrompt},
          {role: 'user',   content: userContent},
        ],
        temperature: 0.6,
        max_tokens: 16384,
        stream: false,
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`API error ${res.status}: ${txt}`);
    }
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? '';
  };

  // ── POST /api/ai/research-topic ─────────────────────────────────────────────
  // Calls topic_research.md prompt with the user topic, returns full research text.
  app.post('/api/ai/research-topic', async (req, res) => {
    const {userInput} = req.body;
    if (!userInput?.trim()) {
      return res.status(400).json({error: '请输入研究主题'});
    }
    const env = await loadEnv();
    const apiKey  = env.doubao_api_key;
    const modelId = env.doubao_modle_id;
    if (!apiKey || !modelId) {
      return res.status(500).json({error: '.env 中缺少 doubao_api_key 或 doubao_modle_id'});
    }
    const systemPrompt = await loadResearchPrompt();
    try {
      const research = await callDoubaoSync({
        apiKey, modelId, systemPrompt,
        userContent: `${buildDateContext()}\n\n请对以下主题进行全面深入的研究分析：\n\n${userInput.trim()}`,
      });
      res.json({research});
    } catch (err) {
      res.status(500).json({error: err.message});
    }
  });

  app.post('/api/ai/generate-script', async (req, res) => {
    const {userInput, researchContext, sourceContext, imageAssets, template} = req.body;
    if (!userInput?.trim()) {
      return res.status(400).json({error: '请输入内容主题和要点'});
    }

    const env = await loadEnv();
    const apiKey  = env.doubao_api_key;
    const modelId = env.doubao_modle_id;
    if (!apiKey || !modelId) {
      return res.status(500).json({error: '.env 中缺少 doubao_api_key 或 doubao_modle_id'});
    }

    const systemPrompt = await loadSystemPrompt();

    // Build enhanced system prompt: base + date + template hint
    const dateCtx = buildDateContext();
    let templateHint = '';
    let elementHint = '';
    if (template) {
      const prompts = await loadTemplatePrompts();
      const preset = prompts[template];
      if (preset?.systemHint) {
        templateHint = `\n\n# 当前模板专用指引（${template}）\n${preset.systemHint}`;
      }

      const catalog = await loadElementCatalog();
      const elementSpec = catalog[template];
      if (elementSpec) {
        elementHint =
          `\n\n# 当前模板可用元素目录（${template}）\n`
          + '在生成内容前，先理解下面这份元素白名单；只能从中选择 layout、backgroundStyle、elements.type 和 region。\n'
          + `${JSON.stringify(elementSpec, null, 2)}`;
      }
    }

    const enhancedSystemPrompt = systemPrompt
      + `\n\n# 时间上下文\n${dateCtx}`
      + templateHint
      + elementHint
      + (
        sourceContext?.trim()
          ? '\n\n# 上传资料使用规则\n'
            + '- 优先依据上传文档摘录生成脚本，不要虚构资料中没有的事实。\n'
            + '- 如果有可用图片资源，只能使用提供的 URL，不能编造新的本地路径。\n'
            + '- 资料不足时可以做结构化整理，但不能凭空补充细节。'
          : ''
      )
      + '\n\n# 输出要求\n只输出合法 JSON，不要任何解释文字、markdown 代码块标记、注释。直接以 { 开头，以 } 结尾。';

    // If research context was provided (deep research mode), prepend it to userInput
    let finalUserContent = researchContext?.trim()
      ? `${userInput.trim()}\n\n---\n【深度研究参考资料】\n以下是对该主题的深入研究结果，请充分利用这些信息来生成高质量的视频脚本：\n\n${researchContext.trim()}`
      : userInput.trim();
    if (sourceContext?.trim()) {
      finalUserContent += `\n\n---\n【上传资料摘要】\n${sourceContext.trim()}`;
    }
    if (Array.isArray(imageAssets) && imageAssets.length > 0) {
      finalUserContent += `\n\n【可用图片资源】\n${imageAssets
        .slice(0, 12)
        .map((asset, index) => `${index + 1}. ${asset.relativePath || asset.name} -> ${asset.url}`)
        .join('\n')}`;
    }

    // Doubao / ARK compatible OpenAI-style chat endpoint
    const API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

    const body = JSON.stringify({
      model: modelId,
      messages: [
        {
          role: 'system',
          content: enhancedSystemPrompt,
        },
        {
          role: 'user',
          content: finalUserContent,
        },
      ],
      temperature: 0.7,
      max_tokens: 8192,
      stream: true,
    });

    // Stream the Doubao response back to the browser as SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);

    try {
      const upstream = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body,
      });

      if (!upstream.ok) {
        const errText = await upstream.text();
        send({error: `API error ${upstream.status}: ${errText}`});
        return res.end();
      }

      // Read SSE stream from Doubao, forward text deltas
      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, {stream: true});
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep incomplete last line

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed === 'data: [DONE]') continue;
          if (!trimmed.startsWith('data:')) continue;
          try {
            const chunk = JSON.parse(trimmed.slice(5).trim());
            const delta = chunk.choices?.[0]?.delta?.content ?? '';
            if (delta) send({delta});
          } catch { /* skip malformed chunk */ }
        }
      }

      send({done: true});
      res.end();
    } catch (err) {
      send({error: err.message});
      res.end();
    }
  });

  // ── GET /api/ai/template-prompts ──────────────────────────────────────────
  // Returns the full template prompts config.
  app.get('/api/ai/template-prompts', async (_req, res) => {
    try {
      const data = await loadTemplatePrompts();
      res.json(data);
    } catch (err) {
      res.status(500).json({error: err.message});
    }
  });

  // ── PUT /api/ai/template-prompts/:template ────────────────────────────────
  // Update a single template's prompt preset. Body: { systemHint, label, ... }
  app.put('/api/ai/template-prompts/:template', async (req, res) => {
    const tpl = req.params.template;
    const update = req.body;
    if (!update || typeof update !== 'object') {
      return res.status(400).json({error: '请提供要更新的字段'});
    }
    try {
      const data = await loadTemplatePrompts();
      data[tpl] = {...(data[tpl] ?? {}), ...update};
      await writeFile(TEMPLATE_PROMPTS_PATH, JSON.stringify(data, null, 2));
      res.json({ok: true, template: tpl, data: data[tpl]});
    } catch (err) {
      res.status(500).json({error: err.message});
    }
  });
}

// ─── Start ───────────────────────────────────────────────────────────────────

/**
 * On startup: scan registry.json and create any missing workspace directories /
 * narration-script.json stubs so the server never crashes on a missing folder.
 */
const bootstrapWorkspaces = async () => {
  const registryPath = path.join(WORKSPACES_DIR, 'registry.json');
  let entries = [];
  try {
    entries = JSON.parse(await readFile(registryPath, 'utf8'));
  } catch {
    // registry missing or corrupt — create an empty one
    await mkdir(WORKSPACES_DIR, {recursive: true});
    await writeFile(registryPath, JSON.stringify([], null, 2));
    console.log('⚠️  Created empty workspaces/registry.json');
    return;
  }

  let repaired = 0;
  for (const entry of entries) {
    const {slug} = entry;
    if (!slug) continue;
    const wsRoot    = path.join(WORKSPACES_DIR, slug);
    const scriptPath = path.join(wsRoot, 'narration-script.json');
    const genDir    = path.join(wsRoot, 'generated');
    const pubDir    = path.join(cwd, 'public', 'workspaces', slug, 'generated');

    if (!existsSync(wsRoot)) {
      await mkdir(genDir, {recursive: true});
      await mkdir(pubDir, {recursive: true});
      repaired++;
    } else if (!existsSync(path.join(wsRoot, 'generated'))) {
      await mkdir(genDir, {recursive: true});
      repaired++;
    }
    if (!existsSync(scriptPath)) {
      const label = entry.label ?? slug;
      await writeFile(scriptPath, JSON.stringify(makeNarrationScript(label, ''), null, 2));
      repaired++;
    }
  }
  if (repaired > 0) {
    console.log(`⚠️  Bootstrapped ${repaired} missing workspace file(s).`);
  }
};

const server = createServer(app);
server.listen(PORT, async () => {
  await bootstrapWorkspaces();
  console.log(`\n🎬  Workspace Studio  →  http://localhost:${PORT}/studio`);
  console.log(`📡  API              →  http://localhost:${PORT}/api/workspaces`);
  console.log(`\nTip: also run "npm run preview" to start Remotion Studio on :3000\n`);
});
