import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {
  Chapter,
  ElementAlign,
  ElementRegion,
  ElementTone,
  SceneBackgroundStyle,
  SceneElement,
  SceneElementItem,
  SceneLayout,
} from '../Video';
import type {TemplateSceneProps} from './index';

const SANS = `"SF Pro Display", "Inter", "Noto Sans SC", "PingFang SC", sans-serif`;
const MONO = `"SF Mono", "JetBrains Mono", "Fira Code", monospace`;
const UNIVERSAL_CAPTION_SAFE_ZONE = 220;
const UNIVERSAL_PROGRESS_BOTTOM = 172;
const TEAL = '#17665F';
const TEAL_LIGHT = '#1E8A7E';
const TEAL_DARK = '#0F4A45';
const AMBER = '#D4A843';
const AMBER_DIM = '#B8922E';
const CRIMSON = '#C94F4F';
const NAVY = '#0B1A1E';
const NAVY2 = '#0E2228';
const SURFACE = 'rgba(23,102,95,0.08)';
const BORDER = 'rgba(23,102,95,0.18)';
const TEXT_PRIMARY = '#E8F0EF';
const TEXT_SECONDARY = 'rgba(232,240,239,0.55)';

type SpotlightState = 'future' | 'active' | 'past';

type Theme = {
  accent: string;
  accentSoft: string;
  accentDark: string;
  amber: string;
  amberDim: string;
  bg: string;
  bg2: string;
  bg3: string;
  text: string;
  muted: string;
  border: string;
  borderStrong: string;
  panel: string;
  panelStrong: string;
  shadow: string;
  success: string;
  warning: string;
  danger: string;
};

const makeTheme = (): Theme => ({
  accent: TEAL_LIGHT,
  accentSoft: TEAL,
  accentDark: TEAL_DARK,
  amber: AMBER,
  amberDim: AMBER_DIM,
  bg: NAVY,
  bg2: NAVY2,
  bg3: '#133038',
  text: TEXT_PRIMARY,
  muted: TEXT_SECONDARY,
  border: BORDER,
  borderStrong: 'rgba(30,138,126,0.38)',
  panel: SURFACE,
  panelStrong: 'rgba(14,34,40,0.92)',
  shadow: 'rgba(3,10,12,0.42)',
  success: TEAL_LIGHT,
  warning: AMBER,
  danger: CRIMSON,
});

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const parsePercent = (value?: string) => {
  if (!value) return null;
  const num = Number.parseFloat(value.replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(num)) return null;
  return clamp(num, 0, 100);
};

const toneColor = (theme: Theme, tone?: ElementTone) => {
  switch (tone) {
    case 'success':
      return theme.success;
    case 'warning':
      return theme.warning;
    case 'danger':
      return theme.danger;
    case 'neutral':
      return 'rgba(255,255,255,0.72)';
    case 'accent':
    default:
      return theme.accent;
  }
};

const alignStyle = (align?: ElementAlign): React.CSSProperties => {
  switch (align) {
    case 'center':
      return {alignItems: 'center', textAlign: 'center'};
    case 'right':
      return {alignItems: 'flex-end', textAlign: 'right'};
    case 'left':
    default:
      return {alignItems: 'flex-start', textAlign: 'left'};
  }
};

const asItems = (items?: SceneElementItem[]) => items ?? [];

const splitLines = (text?: string) =>
  (text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

const shorten = (text: string, max = 48) =>
  text.length <= max ? text : `${text.slice(0, max).trimEnd()}…`;

const normalizeSearchText = (text?: string | null) =>
  (text ?? '')
    .toLowerCase()
    .replace(/[\s"'`~!@#$%^&*()_\-+=[\]{}|\\;:,.<>/?，。：；、！“”‘’（）【】《》]/g, '');

const buildBigrams = (text: string) => {
  const normalized = normalizeSearchText(text);
  const set = new Set<string>();
  for (let i = 0; i < normalized.length - 1; i += 1) {
    set.add(normalized.slice(i, i + 2));
  }
  return set;
};

const collectElementSearchTexts = (element: SceneElement) => {
  const raw = [
    element.title,
    element.text,
    element.value,
    element.footer,
    ...(element.items ?? []).flatMap((item) => [
      item.label,
      item.title,
      item.value,
      item.text,
      item.detail,
      item.footer,
    ]),
  ];

  return raw
    .map((value) => normalizeSearchText(value))
    .filter((value) => value.length >= 2);
};

const scoreElementAgainstCaption = (element: SceneElement, captionText?: string | null) => {
  const caption = normalizeSearchText(captionText);
  if (!caption) return 0;

  const captionBigrams = buildBigrams(caption);
  let score = 0;

  for (const phrase of collectElementSearchTexts(element)) {
    if (caption.includes(phrase)) {
      score += phrase.length * 8;
      continue;
    }

    const phraseBigrams = buildBigrams(phrase);
    let overlap = 0;
    for (const token of phraseBigrams) {
      if (captionBigrams.has(token)) overlap += 1;
    }
    score += overlap * 2;
  }

  return score;
};

const collectItemSearchTexts = (item: SceneElementItem) =>
  [
    item.label,
    item.title,
    item.value,
    item.text,
    item.detail,
    item.footer,
  ]
    .map((value) => normalizeSearchText(value))
    .filter((value) => value.length >= 2);

const scoreItemAgainstCaption = (item: SceneElementItem, captionText?: string | null) => {
  const caption = normalizeSearchText(captionText);
  if (!caption) return 0;

  const captionBigrams = buildBigrams(caption);
  let score = 0;

  for (const phrase of collectItemSearchTexts(item)) {
    if (caption.includes(phrase)) {
      score += phrase.length * 8;
      continue;
    }

    const phraseBigrams = buildBigrams(phrase);
    let overlap = 0;
    for (const token of phraseBigrams) {
      if (captionBigrams.has(token)) overlap += 1;
    }
    score += overlap * 2;
  }

  return score;
};

const resolveSpotlightState = (index: number, activeOrdinal: number): SpotlightState => {
  if (index < activeOrdinal) return 'past';
  if (index === activeOrdinal) return 'active';
  return 'future';
};

const resolveItemActiveIndex = (
  items: SceneElementItem[],
  captionText?: string | null,
  focusProgress = 0,
) => {
  if (!items.length) return -1;
  const matched = captionText
    ? items.reduce<{index: number; score: number}>(
        (best, item, index) => {
          const score = scoreItemAgainstCaption(item, captionText);
          return score > best.score ? {index, score} : best;
        },
        {index: -1, score: 0},
      )
    : {index: -1, score: 0};

  if (matched.score > 0) return matched.index;
  return Math.min(Math.floor(focusProgress * items.length), items.length - 1);
};

const resolveItemSpotlightState = (
  elementState: SpotlightState,
  index: number,
  activeIndex: number,
): SpotlightState => {
  if (elementState !== 'active') return elementState;
  if (index < activeIndex) return 'past';
  if (index === activeIndex) return 'active';
  return 'future';
};

const defaultRegion = (type: SceneElement['type']): ElementRegion => {
  switch (type) {
    case 'badge':
    case 'headline':
    case 'paragraph':
    case 'quote':
    case 'callout':
      return 'hero';
    case 'bullet-list':
    case 'steps':
    case 'checklist':
    case 'code-window':
      return 'left';
    case 'timeline':
    case 'progress-bars':
      return 'bottom';
    case 'chips':
    case 'stat-grid':
    case 'cards':
    case 'comparison':
    default:
      return 'right';
  }
};

const variantToLayout = (variant: string): SceneLayout | null => {
  switch (variant) {
    case 'hero':
      return 'hero';
    case 'twoUp':
    case 'split':
      return 'split';
    case 'dashboard':
    case 'insight':
      return 'dashboard';
    case 'spotlight':
    case 'reveal':
    case 'title':
      return 'focus';
    case 'matrix':
    case 'compare':
      return 'compare';
    case 'pipeline':
    case 'flow':
    case 'timeline':
      return 'timeline';
    case 'closing':
    case 'outro':
    case 'ending':
    case 'credits':
      return 'closing';
    case 'list':
    case 'chapter':
    default:
      return null;
  }
};

const inferLayout = (chapter: Chapter): SceneLayout => {
  if (chapter.layout) return chapter.layout;
  const fromVariant = variantToLayout(chapter.variant);
  if (fromVariant) return fromVariant;
  if (chapter.panels?.length) return 'compare';
  if (chapter.steps?.length) return 'timeline';
  if (chapter.stats?.length || chapter.cards?.length) return 'dashboard';
  if (chapter.closingLines?.length) return 'closing';
  return 'hero';
};

const inferBackgroundStyle = (chapter: Chapter, layout: SceneLayout): SceneBackgroundStyle => {
  if (chapter.backgroundStyle) return chapter.backgroundStyle;
  switch (layout) {
    case 'dashboard':
    case 'compare':
      return 'grid';
    case 'focus':
    case 'closing':
      return 'spotlight';
    case 'timeline':
      return 'wave';
    case 'stack':
      return 'aurora';
    case 'hero':
    case 'split':
    default:
      return 'mesh';
  }
};

const fallbackElements = (chapter: Chapter): SceneElement[] => {
  const elements: SceneElement[] = [
    {
      type: 'badge',
      text: chapter.kicker,
      tone: 'accent',
      region: 'hero',
    },
    {
      type: 'headline',
      title: chapter.title,
      text: chapter.summary,
      region: 'hero',
      align: chapter.variant === 'spotlight' ? 'center' : 'left',
    },
  ];

  if (chapter.bullets?.length) {
    elements.push({
      type: chapter.variant === 'closing' ? 'chips' : 'bullet-list',
      items: chapter.bullets.map((label) => ({label})),
      region: chapter.variant === 'closing' ? 'bottom' : 'left',
    });
  }

  if (chapter.cards?.length) {
    elements.push({
      type: 'cards',
      region: 'right',
      items: chapter.cards.map((card) => ({
        title: card.title,
        value: card.value,
        detail: card.detail,
      })),
    });
  }

  if (chapter.stats?.length) {
    elements.push({
      type: 'stat-grid',
      region: 'right',
      items: chapter.stats.map((stat) => ({
        label: stat.label,
        value: stat.value,
        detail: stat.detail,
      })),
    });
  }

  if (chapter.steps?.length) {
    elements.push({
      type: chapter.variant === 'pipeline' ? 'timeline' : 'steps',
      region: chapter.variant === 'pipeline' ? 'bottom' : 'left',
      items: chapter.steps.map((step) => ({
        title: step.title,
        detail: step.detail,
      })),
    });
  }

  if (chapter.panels?.length) {
    elements.push({
      type: chapter.panels.length <= 4 ? 'comparison' : 'cards',
      region: 'right',
      items: chapter.panels.map((panel) => ({
        title: panel.title,
        text: panel.body,
        footer: panel.footer,
      })),
    });
  }

  if (chapter.closingLines?.length) {
    elements.push({
      type: 'callout',
      title: '收尾信息',
      text: chapter.closingLines.join('\n'),
      tone: 'accent',
      region: 'bottom',
      align: 'center',
    });
  }

  return elements;
};

const normalizeScene = (chapter: Chapter) => {
  const layout = inferLayout(chapter);
  const backgroundStyle = inferBackgroundStyle(chapter, layout);
  const elements = (chapter.elements?.length ? chapter.elements : fallbackElements(chapter)).map((element) => ({
    ...element,
    region: element.region ?? defaultRegion(element.type),
  }));

  return {layout, backgroundStyle, elements};
};

const ShineSweep: React.FC<{
  active: boolean;
  accent: string;
  opacity?: number;
}> = ({active, accent, opacity = 1}) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame % 90, [0, 89], [-180, 520], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (!active) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        borderRadius: 'inherit',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -40,
          bottom: -40,
          left: x,
          width: 120,
          transform: 'skewX(-18deg)',
          background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.05) 20%, ${accent}33 50%, rgba(255,255,255,0.08) 80%, transparent 100%)`,
          filter: 'blur(10px)',
          opacity,
        }}
      />
    </div>
  );
};

const stateBorderColor = (theme: Theme, state: SpotlightState) => {
  switch (state) {
    case 'active':
      return `${theme.amber}CC`;
    case 'past':
      return `${theme.accent}88`;
    case 'future':
    default:
      return theme.border;
  }
};

const stateGlowColor = (theme: Theme, state: SpotlightState) => {
  switch (state) {
    case 'active':
      return `${theme.amber}30`;
    case 'past':
      return `${theme.accent}20`;
    case 'future':
    default:
      return 'transparent';
  }
};

const stateBackground = (theme: Theme, state: SpotlightState) => {
  switch (state) {
    case 'active':
      return `linear-gradient(180deg, rgba(212,168,67,0.16) 0%, rgba(23,102,95,0.22) 34%, ${theme.panelStrong} 100%)`;
    case 'past':
      return `linear-gradient(180deg, rgba(23,102,95,0.14) 0%, ${theme.panel} 100%)`;
    case 'future':
    default:
      return theme.panel;
  }
};

const Surface: React.FC<{
  theme: Theme;
  children: React.ReactNode;
  style?: React.CSSProperties;
  state?: SpotlightState;
}> = ({theme, children, style, state = 'future'}) => {
  const active = state === 'active';
  const past = state === 'past';
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        overflow: 'hidden',
        borderRadius: 24,
        background: stateBackground(theme, state),
        border: `1px solid ${stateBorderColor(theme, state)}`,
        boxShadow: active
          ? `0 24px 80px ${theme.shadow}, 0 0 0 1px rgba(212,168,67,0.18) inset, 0 0 34px ${theme.amber}24, 0 0 20px ${theme.accent}18`
          : past
            ? `0 20px 60px ${theme.shadow}, 0 0 0 1px rgba(30,138,126,0.14) inset`
            : `0 20px 60px ${theme.shadow}`,
        backdropFilter: 'blur(18px)',
        padding: '24px 26px',
        transition: 'none',
        opacity: active ? 1 : past ? 0.9 : 0.58,
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at top left, ${state === 'future' ? `${theme.accent}10` : state === 'past' ? `${theme.accent}18` : `${theme.amber}24`} 0%, transparent 40%)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          boxShadow: `inset 0 0 0 1px ${stateGlowColor(theme, state)}`,
          pointerEvents: 'none',
        }}
      />
      <ShineSweep active={active} accent={theme.amber} />
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          filter: active ? 'brightness(1.08)' : past ? 'brightness(0.98)' : 'brightness(0.84)',
        }}
      >
        {children}
      </div>
    </div>
  );
};

const MotionIn: React.FC<{
  index: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  state?: SpotlightState;
}> = ({index, children, style, state = 'future'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const entrance = spring({
    fps,
    frame: frame - index * 5,
    config: {damping: 24, stiffness: 130},
  });
  const opacity = interpolate(frame - index * 5, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const baseScale = interpolate(entrance, [0, 1], [0.98, 1]);
  const y = interpolate(entrance, [0, 1], [28, 0]) + (state === 'active' ? -8 : state === 'past' ? -2 : 0);
  const scale = baseScale * (state === 'active' ? 1.04 : state === 'past' ? 0.992 : 1);
  return (
    <div
      style={{
        opacity: opacity * (state === 'active' ? 1 : state === 'past' ? 0.94 : 0.74),
        transform: `translateY(${y}px) scale(${scale})`,
        filter:
          state === 'active'
            ? 'drop-shadow(0 18px 40px rgba(212,168,67,0.24))'
            : state === 'past'
              ? 'drop-shadow(0 12px 28px rgba(30,138,126,0.16))'
              : 'none',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Background: React.FC<{
  theme: Theme;
  chapter: Chapter;
  backgroundStyle: SceneBackgroundStyle;
}> = ({theme, chapter, backgroundStyle}) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame / 100) * 80;
  const driftY = Math.cos(frame / 130) * 50;
  const scale = interpolate(frame, [0, 300], [1.04, 1], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{background: theme.bg, overflow: 'hidden'}}>
      {chapter.imageUrl ? (
        <Img
          src={chapter.imageUrl}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale})`,
            opacity: 0.24,
          }}
        />
      ) : null}

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            backgroundStyle === 'grid'
              ? `linear-gradient(135deg, ${theme.bg} 0%, ${theme.bg2} 46%, ${theme.bg3} 100%)`
              : backgroundStyle === 'spotlight'
                ? `radial-gradient(circle at 50% 22%, rgba(23,102,95,0.34) 0%, ${theme.bg2} 35%, ${theme.bg} 75%)`
                : backgroundStyle === 'aurora'
                  ? `linear-gradient(160deg, ${theme.bg} 0%, ${theme.bg2} 45%, ${theme.bg3} 100%)`
                  : backgroundStyle === 'wave'
                    ? `linear-gradient(180deg, ${theme.bg2} 0%, ${theme.bg} 100%)`
                    : `radial-gradient(circle at 18% 18%, rgba(23,102,95,0.22) 0%, transparent 38%), radial-gradient(circle at 82% 12%, rgba(212,168,67,0.12) 0%, transparent 26%), linear-gradient(150deg, ${theme.bg} 0%, ${theme.bg2} 48%, ${theme.bg3} 100%)`,
        }}
      />

      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity: backgroundStyle === 'grid' ? 0.12 : 0.05}}>
        <defs>
          <pattern id="universal-hex" width="56" height="48.5" patternUnits="userSpaceOnUse" patternTransform="scale(2)">
            <path d="M28 0L56 14v20L28 48.5 0 34V14z" fill="none" stroke={theme.accentSoft} strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#universal-hex)" />
      </svg>

      {backgroundStyle === 'grid' ? (
        <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity: 0.12}}>
          <defs>
            <pattern id="universal-grid" width="72" height="72" patternUnits="userSpaceOnUse">
              <path d="M 72 0 L 0 0 0 72" fill="none" stroke={theme.border} strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#universal-grid)" />
        </svg>
      ) : null}

      {backgroundStyle === 'wave' ? (
        <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity: 0.18}}>
          <path
            d={`M 0 ${760 + driftY * 0.3} C 260 ${660 + driftY}, 460 ${860 + driftY}, 760 ${740 + driftY} S 1380 ${620 + driftY}, 1920 ${780 + driftY * 0.4} L 1920 1080 L 0 1080 Z`}
            fill="rgba(23,102,95,0.24)"
          />
          <path
            d={`M 0 ${840 + driftY * 0.4} C 320 ${760 + driftY}, 620 ${960 + driftY}, 980 ${820 + driftY} S 1560 ${720 + driftY}, 1920 ${900 + driftY * 0.5} L 1920 1080 L 0 1080 Z`}
            fill="rgba(212,168,67,0.07)"
          />
        </svg>
      ) : null}

      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.024,
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, transparent 1px, transparent 3px)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          width: 760,
          height: 760,
          top: -220 + driftY * 0.4,
          left: -120 + driftX * 0.18,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(23,102,95,0.28) 0%, transparent 65%)',
          filter: 'blur(72px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 580,
          height: 580,
          right: -120 - driftX * 0.14,
          bottom: -120 + driftY * 0.2,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(212,168,67,0.16) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 180 + Math.sin(frame / 36) * 18,
          right: 180 + Math.cos(frame / 55) * 24,
          width: 260,
          height: 260,
          borderRadius: '50%',
          border: `1px solid ${theme.borderStrong}`,
          background: 'radial-gradient(circle, rgba(23,102,95,0.08) 0%, transparent 72%)',
          opacity: 0.34,
          transform: `scale(${1 + Math.sin(frame / 48) * 0.04})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          background: `linear-gradient(90deg, transparent, ${theme.accentSoft}, ${theme.accent}, ${theme.accentSoft}, transparent)`,
          opacity: 0.45 + Math.sin(frame / 90) * 0.06,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 0,
          bottom: 60,
          width: 3,
          background: `linear-gradient(to bottom, transparent, ${theme.accentSoft}60, ${theme.accentSoft}60, transparent)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(4,9,18,0.18) 0%, rgba(11,26,30,0.92) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

const SceneChrome: React.FC<TemplateSceneProps & {theme: Theme}> = ({
  theme,
  chapter,
  chapters,
  activeChapterId,
}) => (
  <>
    <div
      style={{
        position: 'absolute',
        top: 46,
        left: 64,
        right: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontFamily: MONO,
        fontSize: 14,
        color: 'rgba(255,255,255,0.68)',
        letterSpacing: 1.5,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: theme.accent,
            boxShadow: `0 0 12px ${theme.accent}`,
          }}
        />
        <span>UNIVERSAL SCENE DSL</span>
      </div>
      <span>
        {chapter.index} / {String(chapters.length).padStart(2, '0')}
      </span>
    </div>

    <div
      style={{
        position: 'absolute',
        left: 64,
        right: 64,
        bottom: UNIVERSAL_PROGRESS_BOTTOM,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      {chapters.map((item) => (
        <div
          key={item.id}
          style={{
            height: 4,
            flex: 1,
            borderRadius: 999,
            background: item.id === activeChapterId ? theme.amber : 'rgba(23,102,95,0.18)',
            boxShadow: item.id === activeChapterId ? `0 0 16px ${theme.amber}` : 'none',
          }}
        />
      ))}
    </div>
  </>
);

const SectionStack: React.FC<{
  theme: Theme;
  elements: SceneElement[];
  startIndex: number;
  align?: ElementAlign;
  activeOrdinal: number;
  motionBias?: 'left' | 'right' | 'center' | 'bottom';
  captionText?: string | null;
  focusProgress?: number;
}> = ({theme, elements, startIndex, align = 'left', activeOrdinal, motionBias = 'center', captionText, focusProgress = 0}) => {
  const frame = useCurrentFrame();
  const driftX =
    motionBias === 'left'
      ? Math.sin(frame / 54 + startIndex) * -6
      : motionBias === 'right'
        ? Math.sin(frame / 54 + startIndex) * 6
        : motionBias === 'bottom'
          ? Math.sin(frame / 64 + startIndex) * 2
          : Math.sin(frame / 72 + startIndex) * 1.5;
  const driftY =
    motionBias === 'bottom'
      ? Math.cos(frame / 66 + startIndex) * 3
      : Math.cos(frame / 82 + startIndex) * 2;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        minWidth: 0,
        transform: `translate3d(${driftX}px, ${driftY}px, 0)`,
        ...alignStyle(align),
      }}
    >
      {elements.map((element, index) => {
        const state = resolveSpotlightState(startIndex + index, activeOrdinal);
        return (
        <MotionIn
          key={`${element.id ?? element.type}-${index}`}
          index={startIndex + index}
          state={state}
        >
          <ElementRenderer
            theme={theme}
            element={element}
            state={state}
            captionText={captionText}
            focusProgress={focusProgress}
          />
        </MotionIn>
        );
      })}
    </div>
  );
};

const TinyLabel: React.FC<{theme: Theme; children: React.ReactNode; tone?: ElementTone}> = ({
  theme,
  children,
  tone,
}) => (
  <div
    style={{
      fontSize: 12,
      lineHeight: 1.2,
      letterSpacing: 2.4,
      textTransform: 'uppercase',
      fontFamily: MONO,
      color: toneColor(theme, tone),
      marginBottom: 8,
    }}
  >
    {children}
  </div>
);

const ElementRenderer: React.FC<{
  theme: Theme;
  element: SceneElement;
  state?: SpotlightState;
  captionText?: string | null;
  focusProgress?: number;
}> = ({theme, element, state = 'future', captionText, focusProgress = 0}) => {
  const color = toneColor(theme, element.tone);
  const items = asItems(element.items);
  const active = state === 'active';
  const past = state === 'past';
  const itemActiveIndex = resolveItemActiveIndex(items, captionText, focusProgress);
  const itemStateFor = (index: number) => resolveItemSpotlightState(state, index, itemActiveIndex);
  const itemToneColor = (itemState: SpotlightState, fallback = color) =>
    itemState === 'active'
      ? theme.amber
      : itemState === 'past'
        ? theme.accent
        : fallback;

  switch (element.type) {
    case 'badge':
      return (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 16px',
            borderRadius: 999,
            border: `1px solid ${active ? `${theme.amber}88` : past ? `${theme.accent}55` : `${color}44`}`,
            background: active ? 'rgba(212,168,67,0.16)' : past ? 'rgba(23,102,95,0.14)' : `${color}14`,
            color: active ? theme.amber : color,
            fontSize: 14,
            fontFamily: MONO,
            letterSpacing: 1.6,
            textTransform: 'uppercase',
            maxWidth: '100%',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: active ? theme.amber : color,
              boxShadow: active ? `0 0 12px ${theme.amber}` : 'none',
            }}
          />
          <span>{element.text ?? element.title ?? element.value}</span>
        </div>
      );

    case 'headline':
      return (
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            maxWidth: 980,
            padding: active ? '10px 14px 14px' : '0',
            borderRadius: 22,
            background: active ? 'rgba(212,168,67,0.06)' : past ? 'rgba(23,102,95,0.05)' : 'transparent',
            boxShadow: active ? `0 0 0 1px ${theme.amber}28 inset` : past ? `0 0 0 1px ${theme.accent}18 inset` : 'none',
            overflow: 'hidden',
            opacity: active ? 1 : past ? 0.9 : 0.7,
            ...alignStyle(element.align),
          }}
        >
          <ShineSweep active={active} accent={theme.amber} opacity={0.72} />
          {element.value ? <TinyLabel theme={theme}>{element.value}</TinyLabel> : null}
          <div style={{position: 'relative', zIndex: 1}}>
            <div
              style={{
                fontSize: element.align === 'center' ? 86 : 78,
                fontWeight: 800,
                lineHeight: 1.04,
                letterSpacing: -2.2,
                color: active ? '#FFFFFF' : theme.text,
                opacity: active ? 1 : past ? 0.94 : 0.78,
                filter: active ? 'brightness(1.08)' : past ? 'brightness(1)' : 'brightness(0.84)',
                textShadow: active ? `0 0 28px ${theme.amber}26` : past ? `0 0 18px ${theme.accent}18` : 'none',
              }}
            >
              {element.title}
            </div>
            <div
              style={{
                width: active ? 168 : 92,
                height: active ? 6 : 5,
                marginTop: 12,
                borderRadius: 999,
                background: active
                  ? `linear-gradient(90deg, ${theme.accentSoft}, ${theme.amber}, rgba(255,255,255,0.92))`
                  : `linear-gradient(90deg, ${past ? theme.accent : `${theme.accentSoft}66`}, transparent)`,
                boxShadow: active ? `0 0 22px ${theme.amber}66` : 'none',
              }}
            />
          </div>
          {element.text ? (
            <div
              style={{
                fontSize: 26,
                lineHeight: 1.65,
                color: active ? theme.text : theme.muted,
                opacity: active ? 0.96 : past ? 0.86 : 0.72,
                maxWidth: 900,
                position: 'relative',
                zIndex: 1,
              }}
            >
              {element.text}
            </div>
          ) : null}
        </div>
      );

    case 'paragraph':
      return (
        <Surface theme={theme} state={state}>
          {element.title ? <TinyLabel theme={theme} tone={element.tone}>{element.title}</TinyLabel> : null}
          <div style={{fontSize: 22, lineHeight: 1.75, color: theme.text}}>{element.text}</div>
        </Surface>
      );

    case 'bullet-list':
      return (
        <Surface theme={theme} state={state}>
          {element.title ? <TinyLabel theme={theme} tone={element.tone}>{element.title}</TinyLabel> : null}
          <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
            {items.map((item, index) => {
              const itemState = itemStateFor(index);
              const itemColor = itemToneColor(itemState);
              return (
              <div key={index} style={{display: 'flex', gap: 16, alignItems: 'flex-start', opacity: itemState === 'future' ? 0.56 : 1}}>
                <div
                  style={{
                    marginTop: 10,
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: itemColor,
                    boxShadow: itemState === 'active' ? `0 0 14px ${theme.amber}` : 'none',
                    flexShrink: 0,
                  }}
                />
                <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                  <div style={{fontSize: 24, fontWeight: 700, color: theme.text}}>
                    {item.label ?? item.title}
                  </div>
                  {item.detail ? <div style={{fontSize: 18, lineHeight: 1.6, color: theme.muted}}>{item.detail}</div> : null}
                </div>
              </div>
              );
            })}
          </div>
        </Surface>
      );

    case 'chips':
      return (
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 12}}>
          {items.map((item, index) => {
            const itemState = itemStateFor(index);
            return (
            <div
              key={index}
              style={{
                padding: '10px 16px',
                borderRadius: 999,
                background: itemState === 'active' ? 'rgba(212,168,67,0.14)' : itemState === 'past' ? 'rgba(23,102,95,0.16)' : `${color}12`,
                border: `1px solid ${itemState === 'active' ? `${theme.amber}88` : itemState === 'past' ? `${theme.accent}55` : `${color}32`}`,
                fontSize: 18,
                color: theme.text,
                opacity: itemState === 'future' ? 0.58 : 1,
              }}
            >
              {item.label ?? item.title ?? item.text}
            </div>
            );
          })}
        </div>
      );

    case 'stat-grid':
      return (
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16, width: '100%'}}>
          {items.map((item, index) => (
            <Surface key={index} theme={theme} state={itemStateFor(index)}>
              <TinyLabel theme={theme} tone={item.tone ?? element.tone}>{item.label ?? item.title ?? `指标 ${index + 1}`}</TinyLabel>
              <div style={{fontSize: 44, fontWeight: 800, color: theme.text, lineHeight: 1.1}}>{item.value ?? item.text ?? '--'}</div>
              {item.detail ? <div style={{fontSize: 16, color: theme.muted, marginTop: 10, lineHeight: 1.55}}>{item.detail}</div> : null}
            </Surface>
          ))}
        </div>
      );

    case 'cards':
      return (
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16, width: '100%'}}>
          {items.map((item, index) => (
            <Surface key={index} theme={theme} state={itemStateFor(index)}>
              <TinyLabel theme={theme} tone={item.tone ?? element.tone}>{item.title ?? item.label ?? `卡片 ${index + 1}`}</TinyLabel>
              {item.value ? <div style={{fontSize: 30, color: theme.text, fontWeight: 700, marginBottom: 10}}>{item.value}</div> : null}
              {item.text ? <div style={{fontSize: 18, color: theme.text, lineHeight: 1.65}}>{item.text}</div> : null}
              {item.detail ? <div style={{fontSize: 16, color: theme.muted, marginTop: 10, lineHeight: 1.55}}>{item.detail}</div> : null}
              {item.footer ? <div style={{fontSize: 15, color: color, marginTop: 14}}>{item.footer}</div> : null}
            </Surface>
          ))}
        </div>
      );

    case 'steps':
      return (
        <Surface theme={theme} state={state}>
          {element.title ? <TinyLabel theme={theme} tone={element.tone}>{element.title}</TinyLabel> : null}
          <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
            {items.map((item, index) => {
              const itemState = itemStateFor(index);
              const badgeColor = itemState === 'active' ? theme.amber : itemState === 'past' ? theme.accent : `${theme.accent}66`;
              return (
              <div key={index} style={{display: 'grid', gridTemplateColumns: '56px 1fr', gap: 16, opacity: itemState === 'future' ? 0.56 : 1}}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    background: itemState === 'active' ? 'rgba(212,168,67,0.16)' : itemState === 'past' ? 'rgba(23,102,95,0.18)' : 'rgba(23,102,95,0.08)',
                    border: `1px solid ${badgeColor}`,
                    color: badgeColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 24,
                    fontWeight: 800,
                    fontFamily: MONO,
                    boxShadow: itemState === 'active' ? `0 0 18px ${theme.amber}24` : 'none',
                  }}
                >
                  {itemState === 'past' ? '✓' : String(index + 1).padStart(2, '0')}
                </div>
                <div>
                  <div style={{fontSize: 24, color: theme.text, fontWeight: 700, marginBottom: 6}}>
                    {item.title ?? item.label}
                  </div>
                  {item.detail ? <div style={{fontSize: 18, color: theme.muted, lineHeight: 1.6}}>{item.detail}</div> : null}
                </div>
              </div>
              );
            })}
          </div>
        </Surface>
      );

    case 'checklist':
      return (
        <Surface theme={theme} state={state}>
          {element.title ? <TinyLabel theme={theme} tone={element.tone}>{element.title}</TinyLabel> : null}
          <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
            {items.map((item, index) => {
              const itemState = itemStateFor(index);
              const stateTone = item.state === 'warning'
                ? theme.warning
                : item.state === 'pending'
                  ? 'rgba(255,255,255,0.45)'
                  : item.state === 'active'
                    ? theme.amber
                    : itemState === 'active'
                      ? theme.amber
                      : itemState === 'past'
                        ? theme.success
                        : 'rgba(255,255,255,0.45)';
              const icon = item.state === 'pending' ? '○' : item.state === 'warning' ? '!' : '✓';
              return (
                <div key={index} style={{display: 'flex', gap: 14, alignItems: 'flex-start', opacity: itemState === 'future' ? 0.56 : 1}}>
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      background: `${stateTone}18`,
                      border: `1px solid ${stateTone}55`,
                      color: stateTone,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 18,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {icon}
                  </div>
                  <div>
                    <div style={{fontSize: 22, color: theme.text, fontWeight: 700}}>{item.label ?? item.title}</div>
                    {item.detail ? <div style={{fontSize: 16, color: theme.muted, marginTop: 4, lineHeight: 1.55}}>{item.detail}</div> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </Surface>
      );

    case 'comparison':
      return (
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16, width: '100%'}}>
          {items.map((item, index) => (
            <Surface key={index} theme={theme} state={itemStateFor(index)}>
              <TinyLabel theme={theme} tone={item.tone ?? element.tone}>{item.title ?? item.label ?? `维度 ${index + 1}`}</TinyLabel>
              <div style={{fontSize: 20, color: theme.text, lineHeight: 1.65}}>{item.text ?? item.detail}</div>
              {item.footer ? <div style={{fontSize: 15, color: color, marginTop: 14}}>{item.footer}</div> : null}
            </Surface>
          ))}
        </div>
      );

    case 'timeline':
      return (
        <Surface theme={theme} state={state}>
          {element.title ? <TinyLabel theme={theme} tone={element.tone}>{element.title}</TinyLabel> : null}
          <div style={{display: 'grid', gridTemplateColumns: `repeat(${Math.max(items.length, 1)}, minmax(0, 1fr))`, gap: 16}}>
            {items.map((item, index) => {
              const itemState = itemStateFor(index);
              const stepColor = itemState === 'active' ? theme.amber : itemState === 'past' ? theme.accent : `${theme.accent}55`;
              return (
              <div key={index} style={{display: 'flex', flexDirection: 'column', gap: 10, opacity: itemState === 'future' ? 0.52 : 1}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                  <div
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: stepColor,
                      boxShadow: itemState === 'active' ? `0 0 14px ${theme.amber}` : 'none',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{flex: 1, height: 2, background: `${stepColor}66`}} />
                </div>
                <div style={{fontSize: 22, color: theme.text, fontWeight: 700}}>{item.title ?? item.label}</div>
                {item.detail ? <div style={{fontSize: 16, color: theme.muted, lineHeight: 1.55}}>{item.detail}</div> : null}
              </div>
              );
            })}
          </div>
        </Surface>
      );

    case 'quote':
      return (
        <Surface theme={theme} state={state} style={{padding: '28px 32px'}}>
          <div style={{fontSize: 46, lineHeight: 1.45, color: theme.text, fontWeight: 700}}>
            “{element.text ?? element.title}”
          </div>
          {element.footer ? <div style={{fontSize: 18, color: color, marginTop: 18}}>— {element.footer}</div> : null}
        </Surface>
      );

    case 'callout':
      return (
        <Surface
          theme={theme}
          state={state}
          style={{
            background: active ? 'rgba(212,168,67,0.16)' : past ? 'rgba(23,102,95,0.16)' : `${color}12`,
          }}
        >
          {element.title ? <TinyLabel theme={theme} tone={element.tone}>{element.title}</TinyLabel> : null}
          <div style={{fontSize: 24, color: theme.text, lineHeight: 1.7, whiteSpace: 'pre-line'}}>{element.text}</div>
        </Surface>
      );

    case 'code-window':
      return (
        <Surface theme={theme} state={state} style={{padding: 0, overflow: 'hidden'}}>
          <div
            style={{
              height: 42,
              padding: '0 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255,255,255,0.06)',
              borderBottom: `1px solid ${theme.border}`,
            }}
          >
            {['#F87171', '#FBBF24', '#34D399'].map((dot) => (
              <div key={dot} style={{width: 10, height: 10, borderRadius: '50%', background: dot}} />
            ))}
            <span style={{marginLeft: 8, fontSize: 12, color: theme.muted, fontFamily: MONO}}>
              {element.title ?? 'scene.dsl'}
            </span>
          </div>
          <div style={{padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 10}}>
            {(items.length ? items.map((item) => item.text ?? item.label ?? item.title ?? '') : splitLines(element.text)).map((line, index) => (
              <div key={index} style={{display: 'grid', gridTemplateColumns: '34px 1fr', gap: 14, fontSize: 18, fontFamily: MONO}}>
                <span style={{color: 'rgba(255,255,255,0.38)'}}>{String(index + 1).padStart(2, '0')}</span>
                <span style={{color: theme.text}}>{line}</span>
              </div>
            ))}
          </div>
        </Surface>
      );

    case 'progress-bars':
      return (
        <Surface theme={theme} state={state}>
          {element.title ? <TinyLabel theme={theme} tone={element.tone}>{element.title}</TinyLabel> : null}
          <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
            {items.map((item, index) => {
              const percent = parsePercent(item.value) ?? (70 - index * 10);
              const itemState = itemStateFor(index);
              const barColor = itemState === 'active' ? theme.amber : itemState === 'past' ? theme.accent : `${color}80`;
              return (
                <div key={index} style={{display: 'flex', flexDirection: 'column', gap: 8, opacity: itemState === 'future' ? 0.56 : 1}}>
                  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16}}>
                    <span style={{fontSize: 18, color: theme.text}}>{item.label ?? item.title}</span>
                    <span style={{fontSize: 16, color: barColor, fontFamily: MONO}}>{item.value ?? `${percent}%`}</span>
                  </div>
                  <div style={{height: 10, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden'}}>
                    <div
                      style={{
                        height: '100%',
                        width: `${percent}%`,
                        borderRadius: 999,
                        background: `linear-gradient(90deg, ${barColor}, ${itemState === 'active' ? 'rgba(255,255,255,0.92)' : `${theme.accent}AA`})`,
                        boxShadow: itemState === 'active' ? `0 0 18px ${theme.amber}22` : 'none',
                      }}
                    />
                  </div>
                  {item.detail ? <div style={{fontSize: 14, color: theme.muted}}>{item.detail}</div> : null}
                </div>
              );
            })}
          </div>
        </Surface>
      );

    default:
      return null;
  }
};

const UniversalTemplateInner: React.FC<TemplateSceneProps> = (props) => {
  const {chapter, captionSync} = props;
  const theme = makeTheme();
  const scene = normalizeScene(chapter);

  const hero = scene.elements.filter((element) => element.region === 'hero');
  const left = scene.elements.filter((element) => element.region === 'left');
  const right = scene.elements.filter((element) => element.region === 'right');
  const bottom = scene.elements.filter((element) => element.region === 'bottom');
  const floating = scene.elements.filter((element) => element.region === 'floating');
  const orderedElements = [...hero, ...left, ...right, ...bottom, ...floating];
  const captionMatchedOrdinal = captionSync.currentCaptionText
    ? orderedElements.reduce<{index: number; score: number}>(
        (best, element, index) => {
          const score = scoreElementAgainstCaption(element, captionSync.currentCaptionText);
          return score > best.score ? {index, score} : best;
        },
        {index: -1, score: 0},
      )
    : {index: -1, score: 0};
  const activeOrdinal = orderedElements.length
    ? captionMatchedOrdinal.score > 0
      ? captionMatchedOrdinal.index
      : Math.min(Math.floor(captionSync.focusProgress * orderedElements.length), orderedElements.length - 1)
    : 0;

  const heroAlign = hero.find((element) => element.align)?.align ?? (scene.layout === 'focus' || scene.layout === 'closing' ? 'center' : 'left');

  const viewportStyle: React.CSSProperties = {
    position: 'absolute',
    inset: `96px 72px ${UNIVERSAL_CAPTION_SAFE_ZONE}px`,
    display: 'flex',
    flexDirection: 'column',
    gap: 22,
    minHeight: 0,
  };

  const renderBottom = bottom.length ? (
    <SectionStack
      theme={theme}
      elements={bottom}
      startIndex={hero.length + left.length + right.length}
      activeOrdinal={activeOrdinal}
      motionBias='bottom'
      captionText={captionSync.currentCaptionText}
      focusProgress={captionSync.focusProgress}
    />
  ) : null;

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: theme.text}}>
      <Background theme={theme} chapter={chapter} backgroundStyle={scene.backgroundStyle} />
      <SceneChrome {...props} theme={theme} />

      <div style={viewportStyle}>
        {scene.layout === 'hero' ? (
          <>
            <div style={{display: 'grid', gridTemplateColumns: '1.3fr 0.9fr', gap: 22, flex: 1, minHeight: 0}}>
              <SectionStack theme={theme} elements={[...hero, ...left]} startIndex={0} align={heroAlign} activeOrdinal={activeOrdinal} motionBias='left' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
              <SectionStack theme={theme} elements={right} startIndex={hero.length + left.length} activeOrdinal={activeOrdinal} motionBias='right' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
            </div>
            {renderBottom}
          </>
        ) : scene.layout === 'split' || scene.layout === 'compare' ? (
          <>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, flex: 1, minHeight: 0}}>
              <SectionStack theme={theme} elements={[...hero, ...left]} startIndex={0} activeOrdinal={activeOrdinal} motionBias='left' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
              <SectionStack theme={theme} elements={right} startIndex={hero.length + left.length} activeOrdinal={activeOrdinal} motionBias='right' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
            </div>
            {renderBottom}
          </>
        ) : scene.layout === 'dashboard' ? (
          <>
            <SectionStack theme={theme} elements={hero} startIndex={0} activeOrdinal={activeOrdinal} motionBias='center' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
            <div style={{display: 'grid', gridTemplateColumns: '1.05fr 0.95fr', gap: 22, flex: 1, minHeight: 0}}>
              <SectionStack theme={theme} elements={left} startIndex={hero.length} activeOrdinal={activeOrdinal} motionBias='left' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
              <SectionStack theme={theme} elements={right} startIndex={hero.length + left.length} activeOrdinal={activeOrdinal} motionBias='right' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
            </div>
            {renderBottom}
          </>
        ) : scene.layout === 'focus' ? (
          <>
            <div style={{display: 'flex', justifyContent: 'center', flex: 1, minHeight: 0}}>
              <div style={{width: 'min(1180px, 100%)'}}>
                <SectionStack theme={theme} elements={[...hero, ...left, ...right]} startIndex={0} align='center' activeOrdinal={activeOrdinal} motionBias='center' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
              </div>
            </div>
            {renderBottom}
          </>
        ) : scene.layout === 'timeline' ? (
          <>
            <SectionStack theme={theme} elements={hero} startIndex={0} activeOrdinal={activeOrdinal} motionBias='center' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
            <div style={{display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 22, flex: 1, minHeight: 0}}>
              <SectionStack theme={theme} elements={left} startIndex={hero.length} activeOrdinal={activeOrdinal} motionBias='left' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
              <SectionStack theme={theme} elements={right} startIndex={hero.length + left.length} activeOrdinal={activeOrdinal} motionBias='right' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
            </div>
            {renderBottom}
          </>
        ) : scene.layout === 'closing' ? (
          <>
            <div style={{display: 'flex', justifyContent: 'center', flex: 1, minHeight: 0}}>
              <div style={{width: 'min(1100px, 100%)'}}>
                <SectionStack theme={theme} elements={[...hero, ...left, ...right]} startIndex={0} align='center' activeOrdinal={activeOrdinal} motionBias='center' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
              </div>
            </div>
            {renderBottom}
          </>
        ) : (
          <>
            <SectionStack theme={theme} elements={[...hero, ...left, ...right]} startIndex={0} activeOrdinal={activeOrdinal} motionBias='center' captionText={captionSync.currentCaptionText} focusProgress={captionSync.focusProgress} />
            {renderBottom}
          </>
        )}
      </div>

      {floating.length ? (
        <div style={{position: 'absolute', top: 110, right: 84, width: 420}}>
          <SectionStack
            theme={theme}
            elements={floating}
            startIndex={scene.elements.length - floating.length}
            activeOrdinal={activeOrdinal}
            motionBias='right'
            captionText={captionSync.currentCaptionText}
            focusProgress={captionSync.focusProgress}
          />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const UniversalTemplate: React.FC<TemplateSceneProps> = (props) => {
  return <UniversalTemplateInner {...props} />;
};
