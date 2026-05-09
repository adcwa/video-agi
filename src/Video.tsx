import {Audio, AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Caption as RemotionCaption} from '@remotion/captions';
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

// Extended Caption type with matchHint field for precise content matching
export type Caption = RemotionCaption & {
  /** Optional keyword hint from segment for precise matching */
  matchHint?: string;
};

// A single data card / stat / step / panel — templates pick what they need
export type Card   = {title: string; value: string; detail?: string};
export type Stat   = {label: string; value: string; detail?: string};
export type Step   = {title: string; detail: string};
export type Panel  = {title: string; body: string; footer?: string};

export type ElementTone = 'accent' | 'neutral' | 'success' | 'warning' | 'danger';
export type ElementAlign = 'left' | 'center' | 'right';
export type ElementRegion = 'hero' | 'left' | 'right' | 'bottom' | 'floating';
export type SceneLayout = 'hero' | 'split' | 'dashboard' | 'focus' | 'compare' | 'timeline' | 'stack' | 'closing';
export type SceneBackgroundStyle = 'mesh' | 'grid' | 'spotlight' | 'aurora' | 'wave';

export type SceneElementItem = {
  label?: string;
  title?: string;
  value?: string;
  text?: string;
  detail?: string;
  footer?: string;
  state?: 'done' | 'active' | 'pending' | 'warning';
  tone?: ElementTone;
};

export type SceneElement = {
  id?: string;
  type:
    | 'badge'
    | 'headline'
    | 'paragraph'
    | 'bullet-list'
    | 'chips'
    | 'stat-grid'
    | 'cards'
    | 'steps'
    | 'checklist'
    | 'comparison'
    | 'timeline'
    | 'quote'
    | 'callout'
    | 'code-window'
    | 'progress-bars';
  region?: ElementRegion;
  align?: ElementAlign;
  tone?: ElementTone;
  title?: string;
  text?: string;
  value?: string;
  footer?: string;
  items?: SceneElementItem[];
};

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
  /** Optional image intrinsic size for layout decisions */
  imageWidth?:   number;
  imageHeight?:  number;
  /** Universal template scene layout */
  layout?:       SceneLayout;
  /** Universal template background style */
  backgroundStyle?: SceneBackgroundStyle;
  /** Universal scene DSL - AI can compose scenes from these elements */
  elements?:     SceneElement[];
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
 * | coderisk  | AI代码风险审计台 — IDE panes, CI gates, license ledger      |
 * | boundary  | AI Coding 边界雷达 — ability zones, handoff lanes          |
 * | briefing  | 资料解读模板 — 上传文档/图片驱动，证据面板 + 同步高亮     |
 * | drama     | 情景剧情 — SVG角色, 多动作, 对话气泡, 多场景背景        |
 * | universal | 通用元素模板 — AI 按元素 DSL 自动编排场景               |

 */
export type VideoTemplate = 'default' | 'pixel' | 'story' | 'shapes' | 'minimal' | 'data' | 'biography' | 'history' | 'anime' | 'safety' | 'coderisk' | 'boundary' | 'briefing' | 'drama' | 'universal';

export type VideoProps = {
  title: string;
  subtitle: string;
  captionSignature?: string;
  /** Workspace slug (e.g. "symphony"). Null → legacy mode. */
  workspace: string | null;
  /** Visual template — controls the entire look & feel of the video */
  template: VideoTemplate;
  /** Pre-resolved at composition level, passed as props for Remotion player */
  captions: RemotionCaption[];
  chapterTimings: ChapterTiming[];
  chapters: Chapter[];
  narrationFile: string;
};

export const AIQualitySecurityVideo: React.FC<VideoProps> = ({
  title,
  subtitle,
  captionSignature,
  template,
  captions,
  chapterTimings,
  chapters,
  narrationFile,
}) => {
  // Cast captions to extended Caption type (includes matchHint)
  const extendedCaptions = captions as Caption[];
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;

  const chapterMap = new Map(chapters.map((ch) => [ch.id, ch]));

  const activeChapter =
    chapterTimings.find(
      (c) => currentTimeMs >= c.startMs && currentTimeMs < c.endMs,
    ) ?? chapterTimings.at(-1);

  const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

  const captionBottomOffset =
    template === 'story'
      ? 128
      : template === 'universal'
        ? 36
        : 30;

  return (
    <AbsoluteFill>
      <Audio src={narrationFile} />

      {chapterTimings.map((timing, i) => {
        const chapter = chapterMap.get(timing.id);
        if (!chapter) return null;
        const durationMs = Math.max(1, timing.endMs - timing.startMs);
        const chapterProgress = clamp01((currentTimeMs - timing.startMs) / durationMs);
        const chapterCaptions = extendedCaptions.filter(
          (caption) => caption.endMs > timing.startMs && caption.startMs < timing.endMs,
        );
        const activeCaptionIndex = chapterCaptions.findIndex(
          (caption) => currentTimeMs >= caption.startMs && currentTimeMs < caption.endMs,
        );
        const activeCaption =
          activeCaptionIndex >= 0 ? chapterCaptions[activeCaptionIndex] : null;
        const activeCaptionProgress = activeCaption
          ? clamp01(
              (currentTimeMs - activeCaption.startMs)
              / Math.max(1, activeCaption.endMs - activeCaption.startMs),
            )
          : 0;
        const focusProgress = chapterCaptions.length
          ? clamp01(
              (
                (activeCaptionIndex >= 0
                  ? activeCaptionIndex + activeCaptionProgress
                  : chapterProgress * chapterCaptions.length)
              ) / chapterCaptions.length,
            )
          : chapterProgress;
        // Extend each chapter's sequence to the next chapter's start frame
        // so there are no blank frames during the gap between chapters, and
        // keep the final chapter alive until the composition actually ends.
        const nextStart = chapterTimings[i + 1]?.startFrame;
        const effectiveEnd = nextStart ?? durationInFrames;
        return (
          <Sequence
            key={timing.id}
            from={timing.startFrame}
            durationInFrames={Math.max(1, effectiveEnd - timing.startFrame)}
          >
            {renderTemplate({
              template,
              chapter,
              title,
              subtitle,
              chapters,
              activeChapterId: activeChapter?.id ?? '',
              captionSync: {
                chapterProgress,
                chapterCaptionCount: chapterCaptions.length,
                activeCaptionIndex,
                activeCaptionProgress,
                focusProgress,
                currentCaptionText: activeCaption?.text ?? null,
                matchHint: activeCaption?.matchHint,
              },
            })}
          </Sequence>
        );
      })}

      <CaptionOverlay
        captions={captions}
        signature={captionSignature}
        // story template has 113px letterbox bars — captions sit above them
        // universal template reserves a dedicated bottom safe zone for subtitles
        bottomOffset={captionBottomOffset}
      />
    </AbsoluteFill>
  );
};
