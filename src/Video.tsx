import {Audio, AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Caption} from '@remotion/captions';
import {CaptionOverlay} from './components/CaptionOverlay';
import {renderTemplate} from './templates';

// ---------------------------------------------------------------------------
// Types shared across all templates
// ---------------------------------------------------------------------------
export type ChapterTiming = {
  id: string;
  startMs: number;
  endMs: number;
  startFrame: number;
  endFrame: number;
};

// A single data card / stat / step / panel — templates pick what they need
export type Card   = {title: string; value: string; detail?: string};
export type Stat   = {label: string; value: string; detail?: string};
export type Step   = {title: string; detail: string};
export type Panel  = {title: string; body: string; footer?: string};

export type Chapter = {
  id: string;
  index: string;
  title: string;
  kicker: string;
  summary: string;
  bullets: string[];
  accent: string;
  /** Scene variant — meaning depends on the active template */
  variant: string;
  // optional richdata fields (templates use what they need)
  cards?:        Card[];
  stats?:        Stat[];
  steps?:        Step[];
  panels?:       Panel[];
  closingLines?: string[];
  /** URL of a background image for 'story' / 'minimal' templates */
  imageUrl?:     string;
};

export type VideoMeta = {
  fps: number;
  totalDurationMs: number;
  durationInFrames: number;
  chapters: ChapterTiming[];
  workspace: string | null;
};

/**
 * Top-level template selector.
 *
 * | value     | style                                                      |
 * |-----------|-----------------------------------------------------------|
 * | pixel     | Dark hacker pixel-art grid (existing default)             |
 * | story     | Cinematic full-bleed image + overlay text                 |
 * | shapes    | Pure geometric motion graphics (@remotion/shapes + SVG)   |
 * | minimal   | Clean light typography, large text, spring transitions    |
 * | data      | Data-driven: animated bar/pie/line charts via SVG         |
 * | biography | Editorial documentary — warm sepia, serif, portrait layout|
 * | history   | Archival historical narrative — parchment, newspaper grid |
 * | anime     | 二次元动漫 — speed lines, manga panels, halftone, pop-in  |
 * | safety    | 质量安全培训 — teal shield motifs, hex grid, amber accents |
 * | drama     | 情景剧情 — SVG角色, 多动作, 对话气泡, 多场景背景        |

 */
export type VideoTemplate = 'default' | 'pixel' | 'story' | 'shapes' | 'minimal' | 'data' | 'biography' | 'history' | 'anime' | 'safety' | 'drama';

export type VideoProps = {
  title: string;
  subtitle: string;
  /** Workspace slug (e.g. "symphony"). Null → legacy mode. */
  workspace: string | null;
  /** Visual template — controls the entire look & feel of the video */
  template: VideoTemplate;
  /** Pre-resolved at composition level, passed as props for Remotion player */
  captions: Caption[];
  chapterTimings: ChapterTiming[];
  chapters: Chapter[];
  narrationFile: string;
};

export const AIQualitySecurityVideo: React.FC<VideoProps> = ({
  title,
  subtitle,
  template,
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
      (c) => currentTimeMs >= c.startMs && currentTimeMs < c.endMs,
    ) ?? chapterTimings.at(-1);

  return (
    <AbsoluteFill>
      <Audio src={narrationFile} />

      {chapterTimings.map((timing, i) => {
        const chapter = chapterMap.get(timing.id);
        if (!chapter) return null;
        // Extend each chapter's sequence to the next chapter's start frame
        // so there are no blank frames during the gap between chapters.
        const nextStart = chapterTimings[i + 1]?.startFrame;
        const effectiveEnd = nextStart ?? timing.endFrame;
        return (
          <Sequence
            key={timing.id}
            from={timing.startFrame}
            durationInFrames={Math.max(1, effectiveEnd - timing.startFrame)}
          >
            {renderTemplate({template, chapter, title, subtitle, chapters, activeChapterId: activeChapter?.id ?? ''})}
          </Sequence>
        );
      })}

      <CaptionOverlay
        captions={captions}
        // story template has 113px letterbox bars — captions sit above them
        bottomOffset={template === 'story' ? 128 : 30}
      />
    </AbsoluteFill>
  );
};
