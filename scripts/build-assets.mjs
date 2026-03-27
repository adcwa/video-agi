import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const execFileAsync = promisify(execFile);
const cwd = process.cwd();
const fps = 30;
const doubaoEndpoint = 'https://openspeech.bytedance.com/api/v1/tts';

const outputDirs = {
  publicGenerated: path.join(cwd, 'public', 'generated'),
  segmentCache: path.join(cwd, '.cache', 'tts-segments'),
  generatedData: path.join(cwd, 'src', 'data', 'generated'),
  outputs: path.join(cwd, 'outputs'),
};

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
  await Promise.all(Object.values(outputDirs).map((dir) => mkdir(dir, {recursive: true})));
};

const getAudioDurationMs = async (filePath) => {
  const {stdout} = await execFileAsync('ffprobe', [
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
  const silencePath = path.join(outputDirs.segmentCache, `silence-${durationMs}.mp3`);
  await execFileAsync('ffmpeg', [
    '-y',
    '-f',
    'lavfi',
    '-i',
    'anullsrc=r=24000:cl=mono',
    '-t',
    `${durationMs / 1000}`,
    '-q:a',
    '9',
    '-acodec',
    'libmp3lame',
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
            voice_type: env.doubao_voice_type,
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
            silence_duration: ttsConfig.silenceDuration,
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

        return {
          filePath,
          durationMs: Number(result.addition?.duration ?? (await getAudioDurationMs(filePath))),
          frontend: result.addition?.frontend ?? null,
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

const concatAudio = async (concatPath, narrationPath) => {
  await execFileAsync('ffmpeg', [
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

const main = async () => {
  const raw = await readFile(path.join(cwd, 'src', 'data', 'narration-script.json'), 'utf8');
  const script = JSON.parse(raw);
  const env = await parseEnvFile(path.join(cwd, '.env'));
  const gapMs = script.say?.gapMs ?? 180;
  const endPadMs = script.say?.endPadMs ?? 900;

  await ensureDirectories();
  await rm(outputDirs.segmentCache, {recursive: true, force: true});
  await mkdir(outputDirs.segmentCache, {recursive: true});

  const silencePath = await createSilenceFile(gapMs);
  const endPadPath = await createSilenceFile(endPadMs);
  const captions = [];
  const concatEntries = [];
  let cursorMs = 0;

  for (const [index, segment] of script.segments.entries()) {
    const synthesis =
      script.voiceProvider === 'doubao'
        ? await synthesizeWithDoubao({
            env,
            ttsConfig: script.tts,
            text: segment.text,
            index,
            outputDir: outputDirs.segmentCache,
          })
        : await synthesizeWithSay({
            sayConfig: script.say,
            text: segment.text,
            index,
            outputDir: outputDirs.segmentCache,
          });

    const startMs = cursorMs;
    const endMs = startMs + synthesis.durationMs;

    captions.push({
      text: segment.text,
      startMs,
      endMs,
      timestampMs: startMs,
      confidence: 1,
      chapterId: segment.chapterId,
    });

    concatEntries.push(`file '${synthesis.filePath.replace(/'/g, "'\\''")}'`);
    cursorMs = endMs;

    const isLast = index === script.segments.length - 1;
    if (!isLast) {
      concatEntries.push(`file '${silencePath.replace(/'/g, "'\\''")}'`);
      cursorMs += gapMs;
    }
  }

  concatEntries.push(`file '${endPadPath.replace(/'/g, "'\\''")}'`);
  cursorMs += endPadMs;

  const concatPath = path.join(outputDirs.segmentCache, 'concat.txt');
  const narrationPath = path.join(outputDirs.publicGenerated, 'narration.m4a');
  await writeFile(concatPath, concatEntries.join('\n'));
  await concatAudio(concatPath, narrationPath);

  const chapterTimings = chapterTimingsFromCaptions(script.chapters, captions);
  const videoMeta = {
    fps,
    totalDurationMs: cursorMs,
    durationInFrames: Math.ceil((cursorMs / 1000) * fps),
    chapters: chapterTimings,
  };

  await Promise.all([
    writeFile(
      path.join(outputDirs.generatedData, 'captions.json'),
      JSON.stringify(
        captions.map(({chapterId, ...caption}) => caption),
        null,
        2,
      ),
    ),
    writeFile(
      path.join(outputDirs.generatedData, 'video-meta.json'),
      JSON.stringify(videoMeta, null, 2),
    ),
    writeFile(path.join(outputDirs.outputs, 'subtitles.srt'), buildSrt(captions)),
    writeFile(
      path.join(outputDirs.outputs, 'transcript.md'),
      buildTranscriptMarkdown(script.chapters, captions, script.title),
    ),
  ]);

  console.log(
    JSON.stringify(
      {
        narrationPath,
        totalDurationMs: cursorMs,
        durationInFrames: videoMeta.durationInFrames,
        captions: captions.length,
        provider: script.voiceProvider,
        doubaoVoiceType: env.doubao_voice_type,
        doubaoClusterId: env.doubao_cluster_id,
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
