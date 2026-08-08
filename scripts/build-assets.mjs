import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {access, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStaticPkg from 'ffprobe-static';

const execFileAsync = promisify(execFile);
const cwd = process.cwd();
const fps = 30;
const doubaoEndpoint = 'https://openspeech.bytedance.com/api/v1/tts';
const ffprobeStatic =
  typeof ffprobeStaticPkg === 'string' ? ffprobeStaticPkg : ffprobeStaticPkg?.path;
const ffmpegBinary = process.env.FFMPEG_PATH ?? process.env.FFMPEG_BIN ?? ffmpegStatic ?? 'ffmpeg';
const ffprobeBinary = process.env.FFPROBE_PATH ?? process.env.FFPROBE_BIN ?? ffprobeStatic ?? 'ffprobe';

const buildMissingBinaryError = (bin, originalError) => {
  const error = new Error(
    [
      `[setup] Missing required binary: ${bin}`,
      '[setup] This project needs ffmpeg/ffprobe to generate narration audio assets.',
      '[setup] macOS install: brew install ffmpeg',
      '[setup] Or set explicit paths via env vars: FFMPEG_PATH and FFPROBE_PATH',
    ].join('\n'),
  );
  error.cause = originalError;
  return error;
};

const runBinary = async (bin, args) => {
  try {
    return await execFileAsync(bin, args);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw buildMissingBinaryError(bin, error);
    }
    throw error;
  }
};

const runFfmpeg = async (args) => runBinary(ffmpegBinary, args);
const runFfprobe = async (args) => runBinary(ffprobeBinary, args);

// ---------------------------------------------------------------------------
// Workspace resolution
//
// Usage:
//   node scripts/build-assets.mjs [workspace-slug]
//   VIDEO_WORKSPACE=symphony node scripts/build-assets.mjs
//
// If no workspace is given the script falls back to the legacy paths so
// existing workflows are not broken.
// ---------------------------------------------------------------------------
const resolveWorkspace = () => {
  const slug = process.argv[2] ?? process.env.VIDEO_WORKSPACE ?? null;

  if (slug) {
    const wsRoot = path.join(cwd, 'workspaces', slug);
    const publicWs = path.join(cwd, 'public', 'workspaces', slug);
    return {
      slug,
      scriptPath: path.join(wsRoot, 'narration-script.json'),
      generatedData: path.join(wsRoot, 'generated'),
      // publicGenerated = where narration.m4a lands (served as static asset)
      publicGenerated: publicWs,
      // publicGeneratedData = where mirrored JSON lands for Remotion fetch
      publicGeneratedData: path.join(publicWs, 'generated'),
      segmentCache: path.join(cwd, '.cache', 'tts-segments', slug),
      outputs: path.join(cwd, 'outputs', slug),
    };
  }

  // Legacy fallback (no workspace slug)
  return {
    slug: null,
    scriptPath: path.join(cwd, 'src', 'data', 'narration-script.json'),
    generatedData: path.join(cwd, 'src', 'data', 'generated'),
    publicGenerated: path.join(cwd, 'public', 'generated'),
    publicGeneratedData: null,
    segmentCache: path.join(cwd, '.cache', 'tts-segments'),
    outputs: path.join(cwd, 'outputs'),
  };
};

const ws = resolveWorkspace();

const parseEnvFile = async (filePath) => {
  const raw = await readFile(filePath, 'utf8');
  const env = {};

  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    env[trimmed.slice(0, separatorIndex).trim()] = trimmed.slice(separatorIndex + 1).trim();
  }

  return env;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const formatSrtTimestamp = (ms) => {
  const total = Math.max(0, Math.round(ms));
  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
    .concat(',', String(millis).padStart(3, '0'));
};

const ensureDirectories = async () => {
  const dirs = [
    ws.publicGenerated,
    ws.segmentCache,
    ws.generatedData,
    ws.outputs,
  ];
  if (ws.publicGeneratedData) dirs.push(ws.publicGeneratedData);
  await Promise.all(dirs.map((dir) => mkdir(dir, {recursive: true})));
};

const getAudioDurationMs = async (filePath) => {
  const {stdout} = await runFfprobe([
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);

  return Math.round(parseFloat(stdout.trim()) * 1000);
};

const createSilenceFile = async (durationMs) => {
  // Use WAV (PCM) for all intermediate files to avoid MP3/AAC encoder delay
  // accumulation across segments. Each MP3 carries ~576 samples of gapless
  // padding that shifts the timeline when ffmpeg concats them.
  const silencePath = path.join(ws.segmentCache, `silence-${durationMs}.wav`);
  await runFfmpeg([
    '-y',
    '-f',
    'lavfi',
    '-i',
    'anullsrc=r=24000:cl=mono',
    '-t',
    `${durationMs / 1000}`,
    '-acodec',
    'pcm_s16le',
    silencePath,
  ]);
  return silencePath;
};

const buildSayVariants = (text) => {
  const variants = [text];
  const normalized = text
    .replaceAll('，', '、')
    .replaceAll('；', '，')
    .replaceAll('AI', 'A I');

  if (normalized !== text) {
    variants.push(normalized);
  }

  return variants;
};

const synthesizeWithSay = async ({sayConfig, text, index, outputDir}) => {
  const filename = `${String(index + 1).padStart(3, '0')}.caf`;
  const filePath = path.join(outputDir, filename);
  let lastError = null;

  for (const variant of buildSayVariants(text)) {
    try {
      await execFileAsync('say', [
        '-v',
        sayConfig.voice,
        '-r',
        String(sayConfig.rate),
        variant,
        '-o',
        filePath,
      ]);

      return {
        filePath,
        durationMs: await getAudioDurationMs(filePath),
      };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
};

/**
 * Parse Doubao `frontend` word-level timestamps into an array of
 * {word, startMs, endMs} objects, relative to the segment start.
 *
 * The `frontend` field is a JSON string containing:
 *   { duration: number, words: Array<{ text, start_time, end_time }> }
 * where start_time / end_time are in milliseconds, relative to segment start.
 *
 * Punctuation-only tokens (no CJK/Latin characters) are merged into the
 * preceding word so they never appear as isolated subtitle fragments.
 */
const parseFrontendTimestamps = (frontend) => {
  if (!frontend) return null;

  let parsed;
  try {
    parsed = typeof frontend === 'string' ? JSON.parse(frontend) : frontend;
  } catch {
    return null;
  }

  const raw = parsed?.words ?? parsed?.syllables ?? null;
  if (!Array.isArray(raw) || raw.length === 0) return null;

  // Filter out pure-punctuation / whitespace tokens by merging them
  // into the nearest real word. This prevents subtitle flickering on
  // tokens like "。", "，", "——" that the TTS engine timestamps separately.
  const isPunctuation = (t) => /^[\s\p{P}\p{S}]+$/u.test(t);

  const merged = [];
  for (const token of raw) {
    const word = (token.text ?? token.word ?? '').trim();
    const startMs = Number(token.start_time ?? token.startMs ?? 0);
    const endMs = Number(token.end_time ?? token.endMs ?? startMs);

    if (!word) continue;

    if (isPunctuation(word) && merged.length > 0) {
      // Extend the previous word's endMs to absorb this punctuation window
      merged.at(-1).endMs = Math.max(merged.at(-1).endMs, endMs);
    } else {
      merged.push({word, startMs, endMs});
    }
  }

  return merged.length > 0 ? merged : null;
};

/**
 * Given a segment's text and its word-level timestamps, produce the
 * display text with accurate startMs / endMs for the whole segment.
 *
 * The segment-level startMs and endMs are derived from the ACTUAL audio
 * file duration (measured with ffprobe), NOT from the API's `duration`
 * field, which excludes leading/trailing TTS-internal silence padding.
 */
const buildSegmentTiming = (text, wordTimestamps, actualDurationMs) => {
  if (!wordTimestamps || wordTimestamps.length === 0) {
    // Fallback: no word timestamps — use the full audio duration
    return {startMs: 0, endMs: actualDurationMs};
  }

  // The first spoken word marks when speech actually starts
  const speechStartMs = wordTimestamps[0].startMs;
  // The last spoken word marks when speech actually ends
  const speechEndMs = wordTimestamps.at(-1).endMs;

  // Clamp to actual file duration (some TTS engines report slightly over)
  return {
    startMs: Math.max(0, speechStartMs),
    endMs: Math.min(actualDurationMs, Math.max(speechEndMs, actualDurationMs)),
  };
};

const synthesizeWithDoubao = async ({env, ttsConfig, text, index, outputDir}) => {
  const filename = `${String(index + 1).padStart(3, '0')}.mp3`;
  const filePath = path.join(outputDir, filename);
  const authCandidates = [
    {headerToken: env.doubao_access_token, appToken: env.doubao_access_token},
    {headerToken: env.doubao_access_token, appToken: env.doubao_secret_key},
    {headerToken: env.doubao_secret_key, appToken: env.doubao_access_token},
    {headerToken: env.doubao_secret_key, appToken: env.doubao_secret_key},
  ];

  let lastError = null;

  for (const candidate of authCandidates) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const payload = {
          app: {
            appid: env.doubao_api_id,
            token: candidate.appToken,
            cluster: env.doubao_cluster_id,
          },
          user: {
            uid: `qa-ws-${index + 1}`,
          },
          audio: {
            // Per-script voiceType overrides .env doubao_voice_type
            voice_type: ttsConfig.voiceType ?? env.doubao_voice_type,
            encoding: ttsConfig.encoding,
            rate: ttsConfig.rate,
            speed_ratio: ttsConfig.speedRatio,
            volume_ratio: ttsConfig.volumeRatio,
            pitch_ratio: ttsConfig.pitchRatio,
            emotion: ttsConfig.emotion,
            language: ttsConfig.language,
          },
          request: {
            reqid: crypto.randomUUID(),
            text,
            text_type: 'plain',
            operation: 'query',
            // Set silence_duration to 0 — inter-segment gaps are controlled
            // exclusively by the explicit silence files inserted in the concat
            // list. Having the TTS engine *also* add silence creates a
            // double-silence that causes cumulative drift.
            silence_duration: 0,
            with_timestamp: 1,
            pure_english_opt: 1,
          },
        };

        const response = await fetch(doubaoEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer;${candidate.headerToken}`,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(60000),
        });
        const responseText = await response.text();

        if (!response.ok) {
          throw new Error(`Doubao HTTP ${response.status}: ${responseText}`);
        }

        const result = JSON.parse(responseText);

        if (result.code !== 3000 || !result.data) {
          throw new Error(
            `Doubao code ${result.code}: ${result.message || 'Unknown error'} | ${responseText}`,
          );
        }

        await writeFile(filePath, Buffer.from(result.data, 'base64'));

        // Always measure the ACTUAL file duration with ffprobe.
        // result.addition.duration is the engine's estimate and can differ
        // from the real file by tens to hundreds of milliseconds — that
        // discrepancy accumulates across all segments and causes drift.
        const actualDurationMs = await getAudioDurationMs(filePath);

        const wordTimestamps = parseFrontendTimestamps(result.addition?.frontend ?? null);
        const timing = buildSegmentTiming(text, wordTimestamps, actualDurationMs);

        return {
          filePath,
          actualDurationMs,
          speechStartMs: timing.startMs,
          speechEndMs: timing.endMs,
          wordTimestamps,
        };
      } catch (error) {
        lastError = error;
        if (attempt === 0) {
          await sleep(600);
        }
      }
    }
  }

  throw lastError;
};

/**
 * Decode a compressed audio file (mp3 / caf / …) to a 24 kHz mono PCM WAV.
 * This eliminates encoder-delay padding that accumulates across segments when
 * using MP3 concat, which causes captions to drift by ~60 ms per segment.
 *
 * Returns the path to the decoded WAV file and its exact duration in ms.
 */
const decodeToPcmWav = async (srcPath, destPath) => {
  await runFfmpeg([
    '-y',
    '-i', srcPath,
    '-acodec', 'pcm_s16le',
    '-ar', '24000',
    '-ac', '1',
    destPath,
  ]);
  return getAudioDurationMs(destPath);
};

const chapterTimingsFromCaptions = (chapters, captions) => {
  return chapters
    .map((chapter) => {
      const related = captions.filter((caption) => caption.chapterId === chapter.id);

      if (related.length === 0) {
        return null;
      }

      const startMs = related[0].startMs;
      const endMs = related.at(-1).endMs;

      return {
        id: chapter.id,
        startMs,
        endMs,
        startFrame: Math.floor((startMs / 1000) * fps),
        endFrame: Math.ceil((endMs / 1000) * fps),
      };
    })
    .filter(Boolean);
};

const buildTranscriptMarkdown = (chapters, captions, title) => {
  const captionMap = new Map();

  captions.forEach((caption) => {
    const list = captionMap.get(caption.chapterId) ?? [];
    list.push(caption);
    captionMap.set(caption.chapterId, list);
  });

  const lines = [`# ${title} - 逐字稿字幕`, ''];

  chapters.forEach((chapter) => {
    lines.push(`## ${chapter.index} ${chapter.title}`);
    lines.push('');
    const related = captionMap.get(chapter.id) ?? [];
    related.forEach((caption) => {
      lines.push(`- ${formatSrtTimestamp(caption.startMs).replace(',', '.')} ${caption.text}`);
    });
    lines.push('');
  });

  return lines.join('\n');
};

const buildSrt = (captions) => {
  return captions
    .map((caption, index) => {
      return `${index + 1}\n${formatSrtTimestamp(caption.startMs)} --> ${formatSrtTimestamp(caption.endMs)}\n${caption.text}\n`;
    })
    .join('\n');
};

const buildFallbackItem = (prefix, index, title, text, ref, prop = 'highlightKey') => ({
  key: ref?.[prop] || `${prefix}-${index}`,
  text,
  ref,
  prop,
  index,
  title,
});

const collectRenderableItems = (chapter) => {
  const variant = chapter.variant || 'list';

  const cardsFromBullets = (chapter.bullets || []).map((value, i) => ({title: `要点 ${i + 1}`, value}));
  const stepsFromBullets = (chapter.bullets || []).map((detail, i) => ({title: `步骤 ${i + 1}`, detail}));
  const panelsFromBullets = (chapter.bullets || []).map((body, i) => ({title: `模块 ${i + 1}`, body}));
  const statsFromBullets = (chapter.bullets || []).map((value, i) => ({label: `指标 ${i + 1}`, value}));

  switch (variant) {
    case 'hero': {
      const items = (chapter.cards || cardsFromBullets).slice(0, 3);
      return items.map((item, i) => buildFallbackItem('hero', i, item.title, `${item.title} ${item.value}`, item));
    }
    case 'list': {
      return (chapter.bullets || []).map((text, i) => ({
        key: `bullet-${i}`,
        text,
        index: i,
        title: `要点 ${i + 1}`,
      }));
    }
    case 'spotlight': {
      const stats = (chapter.stats || statsFromBullets).slice(1, 4);
      return stats.map((item, i) => buildFallbackItem('stat', i + 1, item.label, `${item.label} ${item.value}`, item));
    }
    case 'twoUp': {
      const items = (chapter.cards || cardsFromBullets).slice(0, 4);
      return items.map((item, i) => buildFallbackItem('card', i, item.title, `${item.title} ${item.value}`, item));
    }
    case 'flow':
    case 'pipeline': {
      const items = (chapter.steps || stepsFromBullets).slice(0, 6);
      return items.map((item, i) => buildFallbackItem('step', i, item.title, `${item.title} ${item.detail}`, item));
    }
    case 'matrix': {
      const items = (chapter.panels || panelsFromBullets).slice(0, 6);
      return items.map((item, i) => buildFallbackItem('panel', i, item.title, `${item.title} ${item.body}`, item));
    }
    case 'insight': {
      const stats = (chapter.stats || []).slice(0, 4).map((item, i) => buildFallbackItem('stat', i, item.label, `${item.label} ${item.value}`, item));
      const bullets = (chapter.bullets || []).slice(0, 5).map((text, i) => ({
        key: `bullet-${i}`,
        text,
        index: i,
        title: `要点 ${i + 1}`,
      }));
      return [...stats, ...bullets];
    }
    default: {
      return (chapter.bullets || []).map((text, i) => ({
        key: `bullet-${i}`,
        text,
        index: i,
        title: `要点 ${i + 1}`,
      }));
    }
  }
};

const buildChapterSequenceMeta = (script) => {
  const chapterItemsMap = new Map();
  (script.chapters || []).forEach((chapter) => {
    chapterItemsMap.set(chapter.id, collectRenderableItems(chapter));
  });

  const perChapterCursor = new Map();

  return (script.segments || []).map((segment, index) => {
    const chapterId = segment.chapterId;
    if (!chapterId) {
      return {
        ...segment,
        segmentIndex: index,
      };
    }

    const localIndex = perChapterCursor.get(chapterId) || 0;
    perChapterCursor.set(chapterId, localIndex + 1);

    const items = chapterItemsMap.get(chapterId) || [];
    const expectedKey = items[localIndex]?.key;

    return {
      ...segment,
      segmentIndex: index,
      chapterSegmentIndex: localIndex,
      chapterSegmentCount: items.length,
      // Auto-align key by chapter time sequence to avoid drift.
      highlightKey: expectedKey || segment.highlightKey,
    };
  });
};

const concatAudio = async (concatPath, narrationPath) => {
  await runFfmpeg([
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatPath,
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    narrationPath,
  ]);
};

const createClassicalBackground = async (durationMs, musicPath) => {
  const seconds = Math.max(1, durationMs / 1000);
  await runFfmpeg([
    '-y',
    '-f', 'lavfi',
    '-i', 'anoisesrc=color=pink:amplitude=0.08:sample_rate=44100',
    '-f', 'lavfi',
    '-i', 'sine=frequency=196:sample_rate=44100',
    '-f', 'lavfi',
    '-i', 'sine=frequency=293.66:sample_rate=44100',
    '-f', 'lavfi',
    '-i', 'sine=frequency=392:sample_rate=44100',
    '-filter_complex',
    [
      '[1:a]volume=0.95,tremolo=f=2.2:d=0.16,aecho=0.40:0.30:1350:0.16,lowpass=f=1800[guqin]',
      '[2:a]volume=0.68,tremolo=f=1.4:d=0.12,aecho=0.36:0.24:1800:0.12,lowpass=f=2200[xiao]',
      '[3:a]volume=0.18,tremolo=f=2.8:d=0.08,aecho=0.28:0.18:2200:0.08,lowpass=f=2600[bell]',
      '[0:a]volume=0.07,lowpass=f=900[room]',
      '[guqin][xiao][bell][room]amix=inputs=4:duration=longest:normalize=0',
      'volume=5.5',
      'afade=t=in:st=0:d=6',
      `afade=t=out:st=${Math.max(0, seconds - 7)}:d=7`,
      'alimiter=limit=0.65',
      'loudnorm=I=-25:TP=-3:LRA=8',
      'aformat=sample_rates=44100:channel_layouts=stereo',
    ].join(','),
    '-t', String(seconds),
    '-c:a', 'aac',
    '-b:a', '128k',
    musicPath,
  ]);
};

const resolveProjectPath = (filePath) => {
  if (!filePath) return null;
  return path.isAbsolute(filePath) ? filePath : path.join(cwd, filePath);
};

const fileExists = async (filePath) => {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
};

const createBackgroundTrack = async ({durationMs, script, musicPath}) => {
  const sourcePath = resolveProjectPath(script.backgroundMusicFile);
  if (sourcePath) {
    if (!(await fileExists(sourcePath))) {
      throw new Error(`[music] backgroundMusicFile not found: ${sourcePath}`);
    }
    await runFfmpeg([
      '-y',
      '-stream_loop', '-1',
      '-i', sourcePath,
      '-t', String(Math.max(1, durationMs / 1000)),
      '-af',
      [
        'aformat=sample_rates=44100:channel_layouts=stereo',
        'afade=t=in:st=0:d=2.5',
        `afade=t=out:st=${Math.max(0, durationMs / 1000 - 3)}:d=3`,
      ].join(','),
      '-c:a', 'aac',
      '-b:a', '160k',
      musicPath,
    ]);
    return;
  }

  await createClassicalBackground(durationMs, musicPath);
};

const main = async () => {
  const raw = await readFile(ws.scriptPath, 'utf8');
  const script = JSON.parse(raw);
  const enrichedSegments = buildChapterSequenceMeta(script);
  const env = await parseEnvFile(path.join(cwd, '.env'));
  // gapMs: silence inserted BETWEEN segments by the concat list (single source of truth)
  const gapMs = script.tts?.gapMs ?? script.say?.gapMs ?? 180;
  const endPadMs = script.tts?.endPadMs ?? script.say?.endPadMs ?? 900;

  if (ws.slug) {
    console.log(`[workspace] ${ws.slug}`);
    console.log(`  script  : ${ws.scriptPath}`);
    console.log(`  output  : ${ws.publicGenerated}`);
    console.log(`  data    : ${ws.generatedData}`);
  }

  await ensureDirectories();
  await rm(ws.segmentCache, {recursive: true, force: true});
  await mkdir(ws.segmentCache, {recursive: true});

  const silencePath = await createSilenceFile(gapMs);
  const endPadPath = await createSilenceFile(endPadMs);
  const captions = [];
  const concatEntries = [];
  let cursorMs = 0;

  for (const [index, segment] of enrichedSegments.entries()) {
    const synthesis =
      script.voiceProvider === 'doubao'
        ? await synthesizeWithDoubao({
            env,
            ttsConfig: script.tts,
            text: segment.text,
            index,
            outputDir: ws.segmentCache,
          })
        : await synthesizeWithSay({
            sayConfig: script.say,
            text: segment.text,
            index,
            outputDir: ws.segmentCache,
          });

    // --- Decode compressed audio to PCM WAV for drift-free concat ---
    // MP3 files contain encoder-delay gapless padding (~576 samples @ 24 kHz
    // ≈ 24 ms per file). Across 42 segments this accumulates to ~1 second of
    // drift. Decoding to PCM WAV gives us sample-accurate duration and concat.
    const wavFilename = `${String(index + 1).padStart(3, '0')}.wav`;
    const wavPath = path.join(ws.segmentCache, wavFilename);
    const wavDurationMs = await decodeToPcmWav(synthesis.filePath, wavPath);

    // --- Accurate timing: anchor caption to ACTUAL audio file boundaries ---
    //
    // cursorMs is the timeline position of the FIRST SAMPLE of this audio file.
    //
    // For doubao: speechStartMs / speechEndMs come from word-level timestamps
    // (relative to the file start), so we offset them by cursorMs to get
    // absolute timeline positions.
    //
    // For say: no word-timestamps — use the full file duration.
    const fileStartMs = cursorMs;
    const fileEndMs = cursorMs + wavDurationMs;

    const captionStartMs = synthesis.speechStartMs != null
      ? fileStartMs + synthesis.speechStartMs
      : fileStartMs;
    const captionEndMs = synthesis.speechEndMs != null
      ? fileStartMs + synthesis.speechEndMs
      : fileEndMs;

    captions.push({
      text: segment.text,
      startMs: captionStartMs,
      endMs: captionEndMs,
      timestampMs: captionStartMs,
      confidence: 1,
      chapterId: segment.chapterId,
      segmentIndex: segment.segmentIndex ?? index,
      chapterSegmentIndex: segment.chapterSegmentIndex,
      chapterSegmentCount: segment.chapterSegmentCount,
      // Preserve matchHint from segment for precise content item matching
      ...(segment.matchHint ? {matchHint: segment.matchHint} : {}),
      // Preserve explicit highlight key for deterministic item routing
      ...(segment.highlightKey ? {highlightKey: segment.highlightKey} : {}),
    });

    concatEntries.push(`file '${wavPath.replace(/'/g, "'\\''")}'`);
    // Advance cursor by the WAV duration (sample-accurate, no encoder padding)
    cursorMs = fileEndMs;

    const isLast = index === script.segments.length - 1;
    if (!isLast) {
      // Insert explicit silence gap — this is the ONLY source of inter-segment
      // silence (TTS silence_duration is set to 0 to prevent double-silence drift)
      concatEntries.push(`file '${silencePath.replace(/'/g, "'\\''")}'`);
      cursorMs += gapMs;
    }
  }

  concatEntries.push(`file '${endPadPath.replace(/'/g, "'\\''")}'`);
  cursorMs += endPadMs;

  const concatPath = path.join(ws.segmentCache, 'concat.txt');
  const narrationPath = path.join(ws.publicGenerated, 'narration.m4a');
  await writeFile(concatPath, concatEntries.join('\n'));
  await concatAudio(concatPath, narrationPath);

  // -----------------------------------------------------------------------
  // Final ground-truth: measure the RENDERED narration.m4a with ffprobe.
  // The concat + AAC encode can shift total duration by a few ms due to
  // encoder priming frames. Use this as the canonical durationInFrames.
  // -----------------------------------------------------------------------
  const renderedDurationMs = await getAudioDurationMs(narrationPath);
  const musicPath = path.join(ws.publicGenerated, 'background.m4a');
  if (script.backgroundMusic) {
    await createBackgroundTrack({durationMs: renderedDurationMs, script, musicPath});
  } else {
    await rm(musicPath, {force: true});
  }
  // Allow up to 1 second of encoder padding; warn if larger
  if (Math.abs(renderedDurationMs - cursorMs) > 1000) {
    console.warn(
      `[warn] Rendered audio (${renderedDurationMs} ms) differs from computed ` +
      `timeline (${cursorMs} ms) by more than 1 s. Captions may drift.`,
    );
  }

  // Safety guard: if rendered narration is suspiciously shorter than the
  // computed timeline, keep composition duration from timeline to avoid
  // truncating chapters to a few seconds in preview/render.
  const minReasonableRenderedMs = Math.floor(cursorMs * 0.6);
  const totalDurationMs = renderedDurationMs < minReasonableRenderedMs
    ? cursorMs
    : renderedDurationMs;
  if (totalDurationMs !== renderedDurationMs) {
    console.warn(
      `[warn] Rendered audio appears truncated (${renderedDurationMs} ms). ` +
      `Fallback to computed timeline (${cursorMs} ms) for composition duration.`,
    );
  }

  const chapterTimings = chapterTimingsFromCaptions(script.chapters, captions);
  const videoMeta = {
    fps,
    totalDurationMs,
    durationInFrames: Math.ceil((totalDurationMs / 1000) * fps),
    chapters: chapterTimings,
    // Store workspace slug in video-meta so the Remotion root can read it
    workspace: ws.slug,
  };

  await Promise.all([
    writeFile(
      path.join(ws.generatedData, 'captions.json'),
      JSON.stringify(
        captions.map(({chapterId, ...caption}) => caption),
        null,
        2,
      ),
    ),
    writeFile(
      path.join(ws.generatedData, 'video-meta.json'),
      JSON.stringify(videoMeta, null, 2),
    ),
    writeFile(path.join(ws.outputs, 'subtitles.srt'), buildSrt(captions)),
    writeFile(
      path.join(ws.outputs, 'transcript.md'),
      buildTranscriptMarkdown(script.chapters, captions, script.title),
    ),
    // -----------------------------------------------------------------------
    // Mirror generated JSON + narration-script into public/workspaces/<slug>/
    // so Remotion Studio / renderer can fetch them as static assets.
    // Only written when running in workspace mode (slug is set).
    // -----------------------------------------------------------------------
    ...(ws.slug && ws.publicGeneratedData
      ? [
          writeFile(
            path.join(ws.publicGenerated, 'narration-script.json'),
            JSON.stringify(script, null, 2),
          ),
          writeFile(
            path.join(ws.publicGeneratedData, 'captions.json'),
            JSON.stringify(
              captions.map(({chapterId, ...caption}) => caption),
              null,
              2,
            ),
          ),
          writeFile(
            path.join(ws.publicGeneratedData, 'video-meta.json'),
            JSON.stringify(videoMeta, null, 2),
          ),
        ]
      : []),
  ]);

  console.log(
    JSON.stringify(
      {
        workspace: ws.slug ?? '(legacy)',
        narrationPath,
        computedTimelineMs: cursorMs,
        renderedDurationMs,
        durationInFrames: videoMeta.durationInFrames,
        captions: captions.length,
        provider: script.voiceProvider,
        doubaoVoiceType: script.tts?.voiceType ?? env.doubao_voice_type,
        speedRatio: script.tts?.speedRatio,
        doubaoClusterId: env.doubao_cluster_id,
        backgroundMusicPath: script.backgroundMusic ? musicPath : null,
        backgroundMusicSource: script.backgroundMusicFile ?? '(generated)',
      },
      null,
      2,
    ),
  );
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
