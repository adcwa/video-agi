import {Audio, AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Caption} from '@remotion/captions';
import {AnimatedBackground} from './components/AnimatedBackground';
import {CaptionOverlay} from './components/CaptionOverlay';
import {ChapterChrome} from './components/ChapterChrome';
import {renderSceneByVariant} from './components/Scenes';

// ---------------------------------------------------------------------------
// Types shared with Root.tsx
// ---------------------------------------------------------------------------
export type ChapterTiming = {
  id: string;
  startMs: number;
  endMs: number;
  startFrame: number;
  endFrame: number;
};

export type Chapter = {
  id: string;
  index: string;
  title: string;
  kicker: string;
  summary: string;
  bullets: string[];
  accent: string;
  variant: string;
  cards?: {title: string; value: string; detail: string}[];
  stats?: {label: string; value: string}[];
  steps?: {title: string; detail: string}[];
  panels?: {title: string; body: string; footer: string}[];
  closingLines?: string[];
};

export type VideoMeta = {
  fps: number;
  totalDurationMs: number;
  durationInFrames: number;
  chapters: ChapterTiming[];
  workspace: string | null;
};

export type VideoProps = {
  title: string;
  subtitle: string;
  /** Workspace slug (e.g. "symphony"). Null → legacy mode. */
  workspace: string | null;
  /** Pre-resolved at composition level, passed as props for Remotion player */
  captions: Caption[];
  chapterTimings: ChapterTiming[];
  chapters: Chapter[];
  narrationFile: string;
};

export const AIQualitySecurityVideo: React.FC<VideoProps> = ({
  title,
  subtitle,
  captions,
  chapterTimings,
  chapters,
  narrationFile,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;

  const chapterMap = new Map(chapters.map((ch) => [ch.id, ch]));

  const activeChapter =
    chapterTimings.find(
      (chapter) => currentTimeMs >= chapter.startMs && currentTimeMs < chapter.endMs,
    ) ?? chapterTimings.at(-1);

  return (
    <AbsoluteFill style={{backgroundColor: '#07111F', color: 'white'}}>
      <AnimatedBackground accent={chapterMap.get(activeChapter?.id ?? '')?.accent ?? '#F25F4C'} />
      <Audio src={narrationFile} />

      {chapterTimings.map((timing) => {
        const chapter = chapterMap.get(timing.id);

        if (!chapter) {
          return null;
        }

        return (
          <Sequence
            key={timing.id}
            from={timing.startFrame}
            durationInFrames={Math.max(1, timing.endFrame - timing.startFrame)}
          >
            {renderSceneByVariant({
              chapter,
              title,
              subtitle,
            })}
          </Sequence>
        );
      })}

      <ChapterChrome
        progress={frame / Math.max(1, (chapterTimings.at(-1)?.endFrame ?? 1) - 1)}
        activeChapterId={activeChapter?.id ?? ''}
        chapters={chapters}
      />
      <CaptionOverlay captions={captions} />
    </AbsoluteFill>
  );
};
