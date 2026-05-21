/**
 * SafetyTemplate.tsx
 *
 * Quality & Security awareness / training template.
 * Deep teal (#17665F) primary with amber warnings & precision engineering aesthetic.
 * Shield motifs, checkpoint lines, hexagonal grid, systematic layouts.
 *
 * ★ Dynamic item spotlight: as narration progresses through a chapter,
 *   each list/step/card item highlights in sequence — active items glow
 *   with teal/amber borders, past items show a shield-check, future items
 *   remain dimmed. A progress bar at the bottom tracks progress.
 *
 * Designed for: 质量与安全宣传培训引导视频
 *
 * Supported variants: hero · list · spotlight · twoUp · flow ·
 *   pipeline · matrix · insight · closing/outro
 */
import React, {useMemo, useRef} from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {TemplateSceneProps} from './index';

// ── Palette ──────────────────────────────────────────────────────
const TEAL       = '#17665F';
const TEAL_LIGHT = '#1E8A7E';
const TEAL_DARK  = '#0F4A45';
const AMBER      = '#D4A843';
const AMBER_DIM  = '#B8922E';
const CRIMSON    = '#C94F4F';
const NAVY       = '#0B1A1E';
const NAVY2      = '#0E2228';
const SURFACE    = 'rgba(23,102,95,0.08)';
const BORDER     = 'rgba(23,102,95,0.18)';
const TEXT_PRIMARY   = '#E8F0EF';
const TEXT_SECONDARY = 'rgba(232,240,239,0.55)';

// ── Fonts ────────────────────────────────────────────────────────
const SANS = `"Noto Sans SC", "PingFang SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
const MONO = `"SF Mono", "Fira Code", "Courier New", monospace`;

// ── Caption sync helpers ─────────────────────────────────────────
const normalizeText = (text?: string | null) =>
  (text ?? '').toLowerCase().replace(/[\s"'`~!@#$%^&*()_\-+=[\]{}|\\;:,.<>/?，。：；、！""''（）【】《》]/g, '');

const resolveActiveIndexFromKey = (keys: Array<string | undefined>, highlightKey?: string): number => {
  const target = normalizeText(highlightKey);
  if (!target) return -1;
  for (let i = 0; i < keys.length; i++) {
    if (normalizeText(keys[i]) === target) return i;
  }
  return -1;
};

const scoreTextAgainstCaption = (phrase: string, captionText: string): number => {
  const p = normalizeText(phrase);
  const c = normalizeText(captionText);
  if (!p || !c) return 0;
  if (c.includes(p)) return p.length * 8;
  // bigram overlap
  let score = 0;
  for (let i = 0; i < p.length - 1; i++) {
    if (c.includes(p.slice(i, i + 2))) score += 2;
  }
  return score;
};

/** Returns the index of the item whose text best matches captionText, or -1.
 *  Strategy:
 *  1. If matchHint is provided and matches exactly, use that (precise matching)
 *  2. Otherwise, compute scores for all items
 *  3. If multiple items have equal/similar scores (within 20%), return -1 (no highlight)
 *  4. Require minimum score threshold of 8 to avoid noise matching
 *  5. Use hysteresis: require 80% higher score to switch (prevents flickering)
 */
const resolveActiveIndexFromCaption = (
  texts: string[],
  captionText: string,
  matchHint?: string,
): {index: number; score: number} => {
  const c = normalizeText(captionText);
  if (!c) return {index: -1, score: 0};

  // ── Strategy 1: matchHint exact match (highest priority) ──────────────
  if (matchHint) {
    const hint = normalizeText(matchHint);
    for (let i = 0; i < texts.length; i++) {
      const t = normalizeText(texts[i]);
      if (t.includes(hint) || hint.includes(t)) {
        // Exact match via hint → return immediately, score = 100 (very high)
        return {index: i, score: 100};
      }
    }
  }

  // ── Strategy 2: Compute all scores ───────────────────────────────────
  const scores = texts.map(t => scoreTextAgainstCaption(t, captionText));
  const maxScore = Math.max(...scores);

  // Require minimum score threshold
  if (maxScore < 8) return {index: -1, score: 0};

  const bestIndex = scores.indexOf(maxScore);

  // ── Strategy 3: Check for multiple equal/similar matches ───────────────
  // If 2+ items have scores within 20% of max, don't highlight any (return -1)
  // This prevents flickering between similar items like "需求左移" vs "测试左移"
  const similarMatches = scores.filter(s => s >= maxScore * 0.8 && s > 0);
  if (similarMatches.length >= 2) {
    // Multiple candidates with similar scores → no highlight
    return {index: -1, score: maxScore};
  }

  // ── Strategy 4: Clear winner → return it ───────────────────────────────
  return {index: bestIndex, score: maxScore};
};

// ═════════════════════════════════════════════════════════════════
// Dynamic spotlight hook — knows which item is "active" at the
// current frame within a chapter.
// ═════════════════════════════════════════════════════════════════
type SpotlightState = 'future' | 'active' | 'past';
type ItemAnim = {
  /** 0-1 highlight strength (spring-smoothed) */
  highlight: number;
  /** Current state */
  state: SpotlightState;
  /** 0-1 entry animation progress */
  entry: number;
  /** active item's breathing pulse (0-1 sin wave) */
  pulse: number;
};

type CaptionSync = {
  focusProgress: number;
  currentCaptionText: string | null;
  activeCaptionIndex: number;
  chapterCaptionCount: number;
  /** Optional keyword hint for precise matching */
  matchHint?: string;
  /** Explicit item key from segment for deterministic matching */
  highlightKey?: string;
  /** Segment index from narration-script.json for stable sequencing */
  segmentIndex?: number;
  /** Chapter-local segment index, generated by build pipeline */
  chapterSegmentIndex?: number;
  /** Chapter-local renderable item count, generated by build pipeline */
  chapterSegmentCount?: number;
};

/**
 * Divides chapter duration into equal segments and returns per-item
 * animation state.  First ~25% of the chapter is the "intro" phase
 * where items stagger in; then each item spotlights in sequence.
 *
 * When captionSync + itemTexts are provided, the active index is driven
 * by caption text matching (bigram score) with focusProgress as fallback,
 * keeping content and subtitles in sync.
 *
 * Stable state-machine design: keeps last valid index, enforces minimum hold
 * frames, and prevents backward jumps when caption order is moving forward.
 * This avoids highlight jitter and left/right asymmetry under ambiguous captions.
 */
const useItemSpotlight = (
  count: number,
  introFrames = 60,  // ← Increased from 30 to 60 (2 seconds)
  captionSync?: CaptionSync,
  itemTexts?: string[],
  itemKeys?: Array<string | undefined>,
): {
  activeIndex: number;
  progress: number;
  items: ItemAnim[];
} => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  // Stateful stabilizer to avoid jitter and asymmetrical jumps.
  const stableIndexRef = useRef(0);
  const lastSwitchFrameRef = useRef(-9999);
  const lastCaptionOrdinalRef = useRef(-1);

  if (count <= 0) return {activeIndex: 0, progress: 0, items: []};

  const spotlightStart = Math.min(introFrames, durationInFrames * 0.25);

  // ── Active index & progress ──────────────────────────────────────
  let activeIndex: number;
  let progress: number;
  let segmentLen: number;

  if (captionSync) {
    const captionText = captionSync.currentCaptionText;
    const hasCaption = captionText && captionText.trim().length > 0;

    // ── Caption-driven mode: match by text first, then fallback by caption index ──
    // This keeps highlight stable and avoids jumping when text match is ambiguous.

    let matchIndex = -1;

    // Strategy A: explicit key routing (deterministic, no ambiguity)
    if (itemKeys?.length && captionSync.highlightKey) {
      matchIndex = resolveActiveIndexFromKey(itemKeys, captionSync.highlightKey);
    }

    // Strategy B: text/hint matching (legacy fallback)
    if (matchIndex < 0 && hasCaption && itemTexts?.length) {
      const result = resolveActiveIndexFromCaption(
        itemTexts,
        captionText,
        captionSync.matchHint,
      );
      matchIndex = result.index;
    }

    let candidateIndex = -1;
    if (matchIndex >= 0) {
      // Matched by caption content (best quality)
      candidateIndex = matchIndex;
    } else if (
      typeof captionSync.chapterSegmentIndex === 'number'
      && captionSync.chapterSegmentIndex >= 0
      && typeof captionSync.chapterSegmentCount === 'number'
      && captionSync.chapterSegmentCount > 0
    ) {
      // Strong fallback: chapter-local time sequence marker generated at build-time.
      const ratio = captionSync.chapterSegmentIndex / Math.max(1, captionSync.chapterSegmentCount - 1);
      candidateIndex = Math.min(Math.floor(ratio * count), count - 1);
    } else if (captionSync.chapterCaptionCount > 1 && captionSync.activeCaptionIndex >= 0) {
      // Fallback: map current caption ordinal into item range (stable, monotonic)
      const ratio = captionSync.activeCaptionIndex / (captionSync.chapterCaptionCount - 1);
      candidateIndex = Math.min(Math.floor(ratio * count), count - 1);
    } else {
      // Last fallback: chapter progress
      candidateIndex = Math.min(Math.floor(captionSync.focusProgress * count), count - 1);
    }

    // Stabilizer: keep previous index when uncertain, prevent backtracking and rapid toggling
    const previous = Math.max(0, Math.min(stableIndexRef.current, count - 1));
    const fallback = candidateIndex >= 0 ? candidateIndex : previous;
    let stable = Math.max(0, Math.min(fallback, count - 1));

    // Prevent backwards jump for forward-moving caption order
    const currentOrdinal = captionSync.segmentIndex ?? captionSync.activeCaptionIndex;
    const isForward = currentOrdinal >= lastCaptionOrdinalRef.current;
    if (isForward && stable < previous) {
      stable = previous;
    }

    // Hold at least N frames before switching to a new target
    const minHoldFrames = 12;
    if (stable !== previous && frame - lastSwitchFrameRef.current < minHoldFrames) {
      stable = previous;
    }

    if (stable !== previous) {
      lastSwitchFrameRef.current = frame;
      stableIndexRef.current = stable;
    }

    lastCaptionOrdinalRef.current = currentOrdinal;
    activeIndex = stableIndexRef.current;

    progress = captionSync.focusProgress;
    segmentLen = (durationInFrames - spotlightStart) / count;
  } else {
    // Original frame-based logic
    const spotlightDuration = durationInFrames - spotlightStart;
    segmentLen = spotlightDuration / count;
    const spotFrame = Math.max(0, frame - spotlightStart);
    const rawIndex = spotFrame / segmentLen;
    activeIndex = Math.min(Math.floor(rawIndex), count - 1);
    progress = Math.min(rawIndex / count, 1);
  }

  const items: ItemAnim[] = Array.from({length: count}, (_, i) => {
    // Entry stagger — always frame-based
    const entryDelay = (spotlightStart / count) * i;
    const entrySp = spring({frame: frame - entryDelay, fps, config: {damping: 22, stiffness: 100}});

    // Spotlight activates only when:
    // 1. Caption exists (hasCaption) AND
    // 2. Frame is past initial intro phase
    const spotlightLive = captionSync
      ? (captionSync.currentCaptionText && frame >= Math.min(introFrames / 3, 20))
      : frame >= spotlightStart;
    const isActive = i === activeIndex && spotlightLive;
    const isPast   = i < activeIndex  && spotlightLive;
    const state: SpotlightState = isPast ? 'past' : isActive ? 'active' : 'future';

    // Highlight: spring-based for smooth transitions (both modes)
    let highlight: number;
    const activateFrame = captionSync ? frame - 8 : spotlightStart + segmentLen * i;
    highlight = isActive
      ? spring({frame: frame - activateFrame, fps, config: {damping: 18, stiffness: 110}})
      : 0;

    const pulse = isActive ? 0.5 + 0.5 * Math.sin(frame / 8) : 0;

    return {highlight, state, entry: entrySp, pulse};
  });

  return {activeIndex, progress, items};
};

// ═════════════════════════════════════════════════════════════════
// Progress bar — bottom of screen, shows spotlight progress
// ═════════════════════════════════════════════════════════════════
const ProgressBar: React.FC<{progress: number; count: number; activeIndex: number}> = ({
  progress, count, activeIndex,
}) => {
  const frame = useCurrentFrame();
  const pulse = 0.85 + 0.15 * Math.sin(frame / 10);
  return (
    <div style={{
      position: 'absolute', bottom: 52, left: 140, right: 140, height: 4,
      background: `${TEAL}20`, borderRadius: 2, overflow: 'hidden',
    }}>
      {/* Filled portion */}
      <div style={{
        height: '100%', borderRadius: 2,
        width: `${Math.min(progress * 100, 100)}%`,
        background: `linear-gradient(90deg, ${TEAL}, ${TEAL_LIGHT}, ${AMBER})`,
        opacity: pulse,
        transition: 'width 0.15s linear',
      }} />
      {/* Step dots */}
      <div style={{
        position: 'absolute', top: -6, left: 0, right: 0, height: 16,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        {Array.from({length: count}, (_, i) => {
          const isPast = i < activeIndex;
          const isActive = i === activeIndex;
          return (
            <div key={i} style={{
              width: isActive ? 14 : 8,
              height: isActive ? 14 : 8,
              borderRadius: '50%',
              background: isPast ? TEAL_LIGHT : isActive ? AMBER : `${TEAL}40`,
              boxShadow: isActive ? `0 0 12px ${AMBER}80` : 'none',
              transition: 'all 0.2s',
            }} />
          );
        })}
      </div>
    </div>
  );
};

// ═════════════════════════════════════════════════════════════════
// Background — hexagonal grid + scanlines + teal glow
// ═════════════════════════════════════════════════════════════════
const SafetyBG: React.FC<{accent?: string}> = ({accent = TEAL}) => {
  const frame = useCurrentFrame();
  const pulse = 0.15 + Math.sin(frame / 90) * 0.05;
  const drift = Math.sin(frame / 150) * 20;

  return (
    <AbsoluteFill style={{background: NAVY, overflow: 'hidden'}}>
      {/* Hex grid pattern */}
      <svg width="100%" height="100%" style={{position: 'absolute', opacity: 0.04}}>
        <defs>
          <pattern id="hex" width="56" height="48.5" patternUnits="userSpaceOnUse" patternTransform="scale(2)">
            <path d="M28 0L56 14v20L28 48.5 0 34V14z" fill="none" stroke={accent} strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hex)" />
      </svg>

      {/* Fine horizontal scanlines */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.025,
        backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, transparent 1px, transparent 3px)',
      }} />

      {/* Top-left teal glow */}
      <div style={{
        position: 'absolute', width: 1000, height: 1000,
        top: -350 + drift * 0.4, left: -250,
        background: `radial-gradient(circle, ${TEAL}28 0%, transparent 65%)`,
        filter: 'blur(80px)',
      }} />

      {/* Bottom-right amber glow (subtle) */}
      <div style={{
        position: 'absolute', width: 600, height: 600,
        bottom: -200 - drift * 0.3, right: -100,
        background: `radial-gradient(circle, ${AMBER}14 0%, transparent 65%)`,
        filter: 'blur(60px)',
      }} />

      {/* Top accent stripe */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 4,
        background: `linear-gradient(90deg, transparent, ${TEAL}, ${TEAL_LIGHT}, ${TEAL}, transparent)`,
        opacity: pulse + 0.3,
      }} />

      {/* Bottom vignette */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to bottom, transparent 65%, rgba(11,26,30,0.95) 100%)',
      }} />

      {/* Left edge accent line */}
      <div style={{
        position: 'absolute', top: 60, left: 0, bottom: 60, width: 3,
        background: `linear-gradient(to bottom, transparent, ${TEAL}60, ${TEAL}60, transparent)`,
      }} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════════
// Shield icon — inline SVG, with animated check for "past" items
// ═════════════════════════════════════════════════════════════════
const ShieldIcon: React.FC<{size?: number; color?: string; checkColor?: string; checked?: boolean}> = ({
  size = 48, color = TEAL_LIGHT, checkColor = AMBER, checked = true,
}) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <path
      d="M24 4L6 12v12c0 11.1 7.7 21.5 18 24 10.3-2.5 18-12.9 18-24V12L24 4z"
      fill={`${color}22`}
      stroke={color}
      strokeWidth="2.5"
    />
    {checked && (
      <path d="M17 24l5 5 10-10" stroke={checkColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    )}
  </svg>
);

// ═════════════════════════════════════════════════════════════════
// Shared animation helpers
// ═════════════════════════════════════════════════════════════════
const FadeIn: React.FC<{
  children: React.ReactNode;
  delay?: number;
  direction?: 'up' | 'left' | 'right' | 'none';
  distance?: number;
}> = ({children, delay = 0, direction = 'up', distance = 26}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: frame - delay, fps, config: {damping: 24, stiffness: 110}});
  const opacity = interpolate(frame - delay, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const transforms: Record<string, string> = {
    up:    `translateY(${interpolate(sp, [0, 1], [distance, 0])}px)`,
    left:  `translateX(${interpolate(sp, [0, 1], [-distance, 0])}px)`,
    right: `translateX(${interpolate(sp, [0, 1], [distance, 0])}px)`,
    none:  'none',
  };
  return <div style={{opacity, transform: transforms[direction]}}>{children}</div>;
};

const TealBar: React.FC<{delay?: number; width?: number}> = ({delay = 0, width = 64}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const w = interpolate(
    spring({frame: frame - delay, fps, config: {damping: 20, stiffness: 100}}),
    [0, 1], [0, width],
  );
  return <div style={{width: w, height: 3, background: `linear-gradient(90deg, ${TEAL}, ${TEAL_LIGHT})`, borderRadius: 2, marginBottom: 24}} />;
};

// ── Kicker label ─────────────────────────────────────────────────
const Kicker: React.FC<{text: string; delay?: number}> = ({text, delay = 0}) => (
  <FadeIn delay={delay}>
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 10,
      fontSize: 13, letterSpacing: 4, color: TEAL_LIGHT,
      textTransform: 'uppercase', fontFamily: MONO, marginBottom: 18,
    }}>
      <ShieldIcon size={22} />
      {text}
    </div>
  </FadeIn>
);

// ── Section header ───────────────────────────────────────────────
const SectionHeader: React.FC<{kicker: string; title: string; summary: string}> = ({kicker, title, summary}) => (
  <div style={{marginBottom: 36}}>
    <Kicker text={kicker} delay={0} />
    <TealBar delay={3} />
    <FadeIn delay={5}>
      <div style={{fontSize: 52, fontWeight: 700, lineHeight: 1.12, letterSpacing: -0.5, color: TEXT_PRIMARY, marginBottom: 12}}>
        {title}
      </div>
    </FadeIn>
    <FadeIn delay={9}>
      <div style={{fontSize: 22, color: TEXT_SECONDARY, lineHeight: 1.65, maxWidth: 1100}}>
        {summary}
      </div>
    </FadeIn>
  </div>
);

// ── Number badge (now with active/past states) ───────────────────
const Badge: React.FC<{n: number; size?: number; state?: SpotlightState; highlight?: number}> = ({
  n, size = 46, state = 'future', highlight = 0,
}) => {
  const glow = state === 'active' ? `0 0 18px ${AMBER}60, 0 2px 12px ${TEAL}40` : `0 2px 12px ${TEAL}40`;
  const bg = state === 'active'
    ? `linear-gradient(135deg, ${TEAL_LIGHT}, ${AMBER_DIM})`
    : state === 'past'
      ? `linear-gradient(135deg, ${TEAL}, ${TEAL_DARK})`
      : `linear-gradient(135deg, ${TEAL}, ${TEAL_DARK})`;
  const scale = 1 + highlight * 0.12;

  return (
    <div style={{
      width: size, height: size, borderRadius: 12,
      background: bg,
      color: TEXT_PRIMARY, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, fontWeight: 800, fontFamily: MONO, flexShrink: 0,
      boxShadow: glow,
      transform: `scale(${scale})`,
    }}>
      {state === 'past' ? '✓' : String(n).padStart(2, '0')}
    </div>
  );
};

// ── SafetyCard with dynamic highlight state ──────────────────────
const SafetyCard: React.FC<{
  children: React.ReactNode;
  state?: SpotlightState;
  highlight?: number;
  style?: React.CSSProperties;
}> = ({children, state = 'future', highlight = 0, style}) => {
  const isActive = state === 'active';
  const isPast = state === 'past';

  const borderColor = isActive
    ? `${AMBER}${Math.round(0x40 + highlight * 0x60).toString(16)}`
    : isPast ? `${TEAL}50` : BORDER;
  const bg = isActive
    ? `${TEAL}${Math.round(0x14 + highlight * 0x1a).toString(16)}`
    : isPast ? `${TEAL}10` : SURFACE;
  const scale = 1 + highlight * 0.02;
  const glowShadow = isActive
    ? `0 0 24px ${TEAL}30, 0 0 48px ${AMBER}15, inset 0 0 20px ${TEAL}08`
    : 'none';

  return (
    <div style={{
      background: bg,
      border: `${isActive ? 2 : 1}px solid ${borderColor}`,
      borderRadius: 14,
      padding: '26px 30px',
      backdropFilter: 'blur(8px)',
      transform: `scale(${scale})`,
      boxShadow: glowShadow,
      opacity: state === 'future' ? 0.45 : 1,
      ...style,
    }}>
      {children}
    </div>
  );
};

// ═════════════════════════════════════════════════════════════════
// SCENES
// ═════════════════════════════════════════════════════════════════

// ── HeroScene — shield-centered opening card ─────────────────────
const HeroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, captionSync}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {kicker, summary, cards, bullets} = chapter;
  const items = cards ?? bullets.map((b, i) => ({title: `#${i + 1}`, value: b}));
  const itemTexts = items.slice(0, 3).map((item) => [item.title, item.value].filter(Boolean).join(' '));
  const itemKeys = items.slice(0, 3).map((item, i) => ('highlightKey' in item ? item.highlightKey : undefined) ?? `hero-${i}`);
  const spotlight = useItemSpotlight(items.length, 24, captionSync, itemTexts, itemKeys);

  const shieldScale = spring({frame, fps, config: {damping: 18, stiffness: 80}});
  const shieldRotate = interpolate(shieldScale, [0, 1], [-8, 0]);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '100px 140px 170px'}}>
      {/* Floating shield watermark */}
      <div style={{
        position: 'absolute', top: 80, right: 120, opacity: 0.06,
        transform: `scale(${interpolate(shieldScale, [0, 1], [0.5, 1])}) rotate(${shieldRotate}deg)`,
      }}>
        <ShieldIcon size={400} color={TEAL_LIGHT} checkColor={AMBER} />
      </div>

      <Kicker text={kicker} delay={0} />
      <TealBar delay={4} width={80} />

      <FadeIn delay={6}>
        <div style={{
          fontSize: 82, fontWeight: 800, lineHeight: 1.06, letterSpacing: -1,
          maxWidth: 1400, marginBottom: 18,
        }}>
          {chapter.title || title}
        </div>
      </FadeIn>

      <FadeIn delay={12}>
        <div style={{fontSize: 26, color: TEXT_SECONDARY, maxWidth: 1000, lineHeight: 1.7, marginBottom: 48}}>
          {summary || subtitle}
        </div>
      </FadeIn>

      {/* Metric cards — with spotlight */}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 3)}, 1fr)`, gap: 20}}>
        {items.slice(0, 3).map((item, i) => {
          const anim = spotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
          return (
            <div key={i} style={{
              opacity: interpolate(anim.entry, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(anim.entry, [0, 1], [30, 0])}px)`,
            }}>
              <SafetyCard state={anim.state} highlight={anim.highlight}>
                <div style={{fontSize: 12, letterSpacing: 3, color: anim.state === 'active' ? AMBER : TEAL_LIGHT, textTransform: 'uppercase', fontFamily: MONO, marginBottom: 12}}>
                  {item.title}
                </div>
                <div style={{fontSize: 38, fontWeight: 700, lineHeight: 1.2, color: anim.state === 'active' ? TEXT_PRIMARY : TEXT_SECONDARY}}>{item.value}</div>
                {'detail' in item && item.detail ? (
                  <div style={{fontSize: 16, color: TEXT_SECONDARY, marginTop: 8}}>{String(item.detail)}</div>
                ) : null}
              </SafetyCard>
            </div>
          );
        })}
      </div>

      {items.length > 1 && <ProgressBar progress={spotlight.progress} count={Math.min(items.length, 3)} activeIndex={spotlight.activeIndex} />}
    </AbsoluteFill>
  );
};

// ── ListScene — checklist with dynamic spotlight ─────────────────
const ListScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const {title, summary, bullets, kicker} = chapter;
  const itemKeys = bullets.map((_, i) => `bullet-${i}`);
  const spotlight = useItemSpotlight(bullets.length, 30, captionSync, bullets, itemKeys);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 140px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
        {bullets.map((b, i) => {
          const anim = spotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
          const isActive = anim.state === 'active';
          const isPast = anim.state === 'past';

          return (
            <div key={i} style={{
              opacity: interpolate(anim.entry, [0, 1], [0, 1]),
              transform: `translateX(${interpolate(anim.entry, [0, 1], [-20, 0])}px)`,
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 22, padding: '18px 26px',
                background: isActive ? `${TEAL}18` : SURFACE,
                borderRadius: 12,
                border: `${isActive ? 2 : 1}px solid ${isActive ? `${AMBER}60` : isPast ? `${TEAL}50` : BORDER}`,
                borderLeft: `4px solid ${isActive ? AMBER : isPast ? TEAL_LIGHT : TEAL}`,
                boxShadow: isActive ? `0 0 20px ${TEAL}25, 0 0 40px ${AMBER}10` : 'none',
                transform: `scale(${1 + anim.highlight * 0.015})`,
                opacity: anim.state === 'future' ? 0.45 : 1,
              }}>
                <Badge n={i + 1} state={anim.state} highlight={anim.highlight} />
                <div style={{
                  fontSize: 24, lineHeight: 1.5,
                  color: isActive ? TEXT_PRIMARY : isPast ? TEXT_SECONDARY : `rgba(232,240,239,0.35)`,
                  fontWeight: isActive ? 600 : 400,
                }}>{b}</div>
                {/* Trailing shield: checked for past, pulsing for active */}
                <div style={{
                  marginLeft: 'auto', flexShrink: 0,
                  opacity: isPast ? 0.9 : isActive ? 0.4 + anim.pulse * 0.4 : 0.15,
                  transform: `scale(${isPast ? 1.1 : 1 + anim.pulse * 0.15})`,
                }}>
                  <ShieldIcon size={28} color={isPast ? TEAL_LIGHT : isActive ? AMBER : TEAL_LIGHT} checkColor={isPast ? AMBER : `${AMBER}60`} checked={isPast} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {bullets.length > 1 && <ProgressBar progress={spotlight.progress} count={bullets.length} activeIndex={spotlight.activeIndex} />}
    </AbsoluteFill>
  );
};

// ── SpotlightScene — big stat with rings ─────────────────────────
const SpotlightScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {title, summary, stats, bullets, kicker} = chapter;

  const items = stats ?? bullets.map((b, i) => ({label: `指标 ${i + 1}`, value: b}));
  const main = items[0];
  const pop = spring({frame, fps, config: {damping: 16, stiffness: 70}});

  const subItems = items.slice(1, 4);
  const subTexts = subItems.map((s) => [s.label, s.value].filter(Boolean).join(' '));
  const subKeys = subItems.map((s, i) => s.highlightKey ?? `stat-${i + 1}`);
  const subSpotlight = useItemSpotlight(subItems.length, 20, captionSync, subTexts, subKeys);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY}}>
      {/* Concentric hexagonal rings */}
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position: 'absolute', opacity: 0.08}}>
        {[320, 240, 160].map((r, i) => {
          const scale = interpolate(pop, [0, 1], [0.3, 1]);
          const rr = r * scale;
          const pts = Array.from({length: 6}, (_, k) => {
            const a = (Math.PI / 3) * k - Math.PI / 2;
            return `${960 + rr * Math.cos(a)},${460 + rr * Math.sin(a)}`;
          }).join(' ');
          return <polygon key={i} points={pts} fill="none" stroke={TEAL_LIGHT} strokeWidth={1.5} />;
        })}
      </svg>

      {/* Central shield */}
      <div style={{
        position: 'absolute', left: 960 - 36, top: 250,
        transform: `scale(${interpolate(pop, [0, 1], [0, 1])})`,
        opacity: interpolate(frame, [0, 20], [0, 0.35], {extrapolateRight: 'clamp'}),
      }}>
        <ShieldIcon size={72} color={TEAL_LIGHT} checkColor={AMBER} />
      </div>

      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '80px 80px 200px',
      }}>
        <FadeIn delay={0}>
          <div style={{fontSize: 15, letterSpacing: 6, color: TEAL_LIGHT, textTransform: 'uppercase', fontFamily: MONO, marginBottom: 20}}>
            {main?.label ?? kicker}
          </div>
        </FadeIn>

        <div style={{
          fontSize: 160, fontWeight: 900, lineHeight: 1, color: TEXT_PRIMARY,
          transform: `scale(${interpolate(pop, [0, 1], [0.5, 1])})`,
          opacity: interpolate(frame, [0, 18], [0, 1], {extrapolateRight: 'clamp'}),
          textShadow: `0 0 60px ${TEAL}60`,
        }}>
          {main?.value ?? '—'}
        </div>

        <FadeIn delay={10}>
          <div style={{fontSize: 24, color: TEXT_SECONDARY, marginTop: 24, maxWidth: 700, textAlign: 'center', lineHeight: 1.6}}>
            {summary}
          </div>
        </FadeIn>
      </div>

      {/* Supporting stats — with spotlight */}
      {subItems.length > 0 && (
        <div style={{position: 'absolute', bottom: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 100}}>
          {subItems.map((stat, i) => {
            const anim = subSpotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
            const isActive = anim.state === 'active';
            return (
              <div key={i} style={{
                textAlign: 'center',
                opacity: interpolate(anim.entry, [0, 1], [0, 1]),
                transform: `scale(${1 + anim.highlight * 0.08})`,
              }}>
                <div style={{
                  fontSize: 44, fontWeight: 700,
                  color: isActive ? AMBER : anim.state === 'past' ? AMBER_DIM : `${AMBER}60`,
                  textShadow: isActive ? `0 0 20px ${AMBER}40` : 'none',
                }}>{stat.value}</div>
                <div style={{fontSize: 13, color: isActive ? TEXT_PRIMARY : TEXT_SECONDARY, letterSpacing: 2, textTransform: 'uppercase', fontFamily: MONO}}>
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── TwoUpScene — two-column cards with spotlight ─────────────────
const TwoUpScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const {title, summary, cards, bullets, kicker} = chapter;
  const items = cards ?? bullets.map((b, i) => ({title: `要点 ${i + 1}`, value: b, detail: undefined as string | undefined}));
  const itemTexts = items.slice(0, 4).map((item) => [item.title, item.value, item.detail].filter(Boolean).join(' '));
  const itemKeys = items.slice(0, 4).map((item, i) => ('highlightKey' in item ? item.highlightKey : undefined) ?? `card-${i}`);
  const spotlight = useItemSpotlight(Math.min(items.length, 4), 30, captionSync, itemTexts, itemKeys);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 120px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, flex: 1}}>
        {items.slice(0, 4).map((item, i) => {
          const anim = spotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
          const isActive = anim.state === 'active';

          return (
            <div key={i} style={{
              opacity: interpolate(anim.entry, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(anim.entry, [0, 1], [24, 0])}px)`,
            }}>
              <SafetyCard state={anim.state} highlight={anim.highlight} style={{height: '100%'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14}}>
                  <Badge n={i + 1} size={36} state={anim.state} highlight={anim.highlight} />
                  <div style={{fontSize: 12, letterSpacing: 3, color: isActive ? AMBER : TEAL_LIGHT, textTransform: 'uppercase', fontFamily: MONO}}>
                    {item.title}
                  </div>
                </div>
                <div style={{
                  fontSize: 30, fontWeight: 700, lineHeight: 1.2, marginBottom: 8,
                  color: isActive ? TEXT_PRIMARY : anim.state === 'past' ? TEXT_SECONDARY : `rgba(232,240,239,0.4)`,
                }}>{item.value}</div>
                {item.detail ? (
                  <div style={{fontSize: 17, color: TEXT_SECONDARY, lineHeight: 1.6}}>{item.detail}</div>
                ) : null}
              </SafetyCard>
            </div>
          );
        })}
      </div>

      {items.length > 1 && <ProgressBar progress={spotlight.progress} count={Math.min(items.length, 4)} activeIndex={spotlight.activeIndex} />}
    </AbsoluteFill>
  );
};

// ── FlowScene — vertical numbered steps with spotlight ───────────
const FlowScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const {title, summary, steps, bullets, kicker} = chapter;
  const items = steps ?? bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));
  const n = Math.min(items.length, 6);
  const itemTexts = items.slice(0, n).map((s) => [s.title, s.detail].filter(Boolean).join(' '));
  const itemKeys = items.slice(0, n).map((item, i) => ('highlightKey' in item ? item.highlightKey : undefined) ?? `step-${i}`);
  const spotlight = useItemSpotlight(n, 30, captionSync, itemTexts, itemKeys);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 140px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'flex', flexDirection: 'column', gap: 14, position: 'relative'}}>
        {/* Vertical connection line behind items */}
        <div style={{
          position: 'absolute', left: 25, top: 0, bottom: 0, width: 3,
          background: `linear-gradient(to bottom, ${TEAL}50, ${TEAL}20)`,
          borderRadius: 2,
        }} />

        {items.slice(0, n).map((step, i) => {
          const anim = spotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
          const isActive = anim.state === 'active';
          const isPast = anim.state === 'past';

          return (
            <div key={i} style={{
              opacity: interpolate(anim.entry, [0, 1], [0, 1]),
              transform: `translateX(${interpolate(anim.entry, [0, 1], [-18, 0])}px) scale(${1 + anim.highlight * 0.01})`,
              position: 'relative',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px',
                background: isActive ? `${TEAL}18` : SURFACE,
                borderRadius: 14,
                border: `${isActive ? 2 : 1}px solid ${isActive ? `${AMBER}55` : isPast ? `${TEAL}50` : BORDER}`,
                boxShadow: isActive ? `0 0 24px ${TEAL}20, 0 0 48px ${AMBER}08` : 'none',
                opacity: anim.state === 'future' ? 0.4 : 1,
              }}>
                <Badge n={i + 1} size={52} state={anim.state} highlight={anim.highlight} />
                <div>
                  <div style={{
                    fontSize: 25, fontWeight: 700, marginBottom: 4,
                    color: isActive ? AMBER : isPast ? TEAL_LIGHT : `${TEAL_LIGHT}80`,
                  }}>{step.title}</div>
                  <div style={{
                    fontSize: 20, lineHeight: 1.55,
                    color: isActive ? TEXT_PRIMARY : TEXT_SECONDARY,
                  }}>{step.detail}</div>
                </div>
                {/* Active pulse indicator */}
                {isActive && (
                  <div style={{
                    marginLeft: 'auto', width: 12, height: 12, borderRadius: '50%',
                    background: AMBER,
                    boxShadow: `0 0 ${8 + anim.pulse * 12}px ${AMBER}${Math.round(0x40 + anim.pulse * 0x40).toString(16)}`,
                  }} />
                )}
                {isPast && (
                  <div style={{marginLeft: 'auto', opacity: 0.8}}>
                    <ShieldIcon size={24} color={TEAL_LIGHT} checkColor={AMBER} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {n > 1 && <ProgressBar progress={spotlight.progress} count={n} activeIndex={spotlight.activeIndex} />}
    </AbsoluteFill>
  );
};

// ── PipelineScene — horizontal pipeline with spotlight ───────────
const PipelineScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {title, summary, steps, bullets, kicker} = chapter;
  const items = steps ?? bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));
  const n = Math.min(items.length, 6);
  const itemTexts = items.slice(0, n).map((s) => [s.title, s.detail].filter(Boolean).join(' '));
  const itemKeys = items.slice(0, n).map((item, i) => ('highlightKey' in item ? item.highlightKey : undefined) ?? `step-${i}`);
  const spotlight = useItemSpotlight(n, 30, captionSync, itemTexts, itemKeys);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 100px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'flex', alignItems: 'stretch', gap: 0, flex: 1}}>
        {items.slice(0, n).map((step, i) => {
          const anim = spotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
          const isActive = anim.state === 'active';
          const isPast = anim.state === 'past';

          return (
            <React.Fragment key={i}>
              <div style={{
                flex: 1,
                opacity: interpolate(anim.entry, [0, 1], [0, 1]),
                transform: `translateY(${interpolate(anim.entry, [0, 1], [20, 0])}px)`,
              }}>
                <SafetyCard state={anim.state} highlight={anim.highlight} style={{
                  minHeight: 200, display: 'flex', flexDirection: 'column', height: '100%',
                }}>
                  <div style={{
                    fontSize: 11, letterSpacing: 3, fontFamily: MONO, marginBottom: 10,
                    color: isActive ? AMBER : isPast ? AMBER_DIM : `${AMBER}60`,
                  }}>
                    STEP {String(i + 1).padStart(2, '0')}
                    {isPast && ' ✓'}
                  </div>
                  <div style={{
                    width: '100%', height: 2, borderRadius: 1, marginBottom: 14,
                    background: isActive
                      ? `linear-gradient(90deg, ${AMBER}, ${TEAL_LIGHT})`
                      : `linear-gradient(90deg, ${TEAL}, ${TEAL_LIGHT})`,
                    opacity: anim.state === 'future' ? 0.4 : 1,
                  }} />
                  <div style={{
                    fontSize: 22, fontWeight: 700, marginBottom: 8,
                    color: isActive ? TEXT_PRIMARY : isPast ? TEXT_SECONDARY : `rgba(232,240,239,0.4)`,
                  }}>{step.title}</div>
                  <div style={{
                    fontSize: 16, lineHeight: 1.55, flex: 1,
                    color: isActive ? TEXT_PRIMARY : TEXT_SECONDARY,
                  }}>{step.detail}</div>
                </SafetyCard>
              </div>
              {i < n - 1 && (
                <div style={{
                  display: 'flex', alignItems: 'center', padding: '0 6px',
                  opacity: interpolate(
                    spring({frame: frame - 18 - i * 7, fps, config: {damping: 20, stiffness: 100}}),
                    [0, 1], [0, 1],
                  ),
                }}>
                  <svg width="30" height="30" viewBox="0 0 30 30">
                    <path d="M7 15h14m0 0l-5-5m5 5l-5 5"
                      stroke={isPast || isActive ? TEAL_LIGHT : `${TEAL_LIGHT}50`}
                      strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {n > 1 && <ProgressBar progress={spotlight.progress} count={n} activeIndex={spotlight.activeIndex} />}
    </AbsoluteFill>
  );
};

// ── MatrixScene — panel grid with spotlight ──────────────────────
const MatrixScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const {title, summary, panels, bullets, kicker} = chapter;
  const items = panels ?? bullets.map((b, i) => ({title: `模块 ${i + 1}`, body: b, footer: undefined as string | undefined}));
  const n = Math.min(items.length, 6);
  const cols = n <= 2 ? 2 : n <= 4 ? 2 : 3;
  const itemTexts = items.slice(0, n).map((p) => [p.title, p.body].filter(Boolean).join(' '));
  const itemKeys = items.slice(0, n).map((item, i) => ('highlightKey' in item ? item.highlightKey : undefined) ?? `panel-${i}`);
  const spotlight = useItemSpotlight(n, 30, captionSync, itemTexts, itemKeys);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 120px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 20, flex: 1}}>
        {items.slice(0, n).map((panel, i) => {
          const anim = spotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
          const isActive = anim.state === 'active';

          return (
            <div key={i} style={{
              opacity: interpolate(anim.entry, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(anim.entry, [0, 1], [20, 0])}px)`,
            }}>
              <SafetyCard state={anim.state} highlight={anim.highlight} style={{height: '100%', display: 'flex', flexDirection: 'column'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14}}>
                  <ShieldIcon size={24}
                    color={isActive ? AMBER : TEAL_LIGHT}
                    checkColor={anim.state === 'past' ? AMBER : `${AMBER}60`}
                    checked={anim.state === 'past'}
                  />
                  <div style={{fontSize: 12, letterSpacing: 3, color: isActive ? AMBER : TEAL_LIGHT, textTransform: 'uppercase', fontFamily: MONO}}>
                    {panel.title}
                  </div>
                </div>
                <div style={{
                  fontSize: 26, fontWeight: 700, lineHeight: 1.2, marginBottom: 12,
                  color: isActive ? TEXT_PRIMARY : anim.state === 'past' ? TEXT_SECONDARY : `rgba(232,240,239,0.4)`,
                }}>{panel.title}</div>
                <div style={{
                  fontSize: 18, lineHeight: 1.65, flex: 1,
                  color: isActive ? TEXT_PRIMARY : TEXT_SECONDARY,
                }}>{panel.body}</div>
                {panel.footer ? (
                  <>
                    <div style={{height: 1, background: BORDER, margin: '14px 0'}} />
                    <div style={{fontSize: 14, color: isActive ? AMBER : `${AMBER}80`, fontFamily: MONO}}>{panel.footer}</div>
                  </>
                ) : null}
              </SafetyCard>
            </div>
          );
        })}
      </div>

      {n > 1 && <ProgressBar progress={spotlight.progress} count={n} activeIndex={spotlight.activeIndex} />}
    </AbsoluteFill>
  );
};

// ── InsightScene — stats left + bullets right, with spotlight ────
const InsightScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const {title, summary, stats, bullets, kicker} = chapter;
  const statItems = stats ?? [];
  const visibleStats = statItems.slice(0, 4);
  const visibleBullets = bullets.slice(0, 5);
  const statTexts = visibleStats.map((s) => [s.label, s.value].filter(Boolean).join(' '));
  const statKeys = visibleStats.map((s, i) => s.highlightKey ?? `stat-${i}`);
  const bulletKeys = visibleBullets.map((_, i) => `bullet-${i}`);

  // Split spotlight channels by semantic lane to avoid left/right asymmetry.
  const statSpotlight = useItemSpotlight(visibleStats.length, 30, captionSync, statTexts, statKeys);
  const bulletSpotlight = useItemSpotlight(visibleBullets.length, 30, captionSync, visibleBullets, bulletKeys);
  const mergedProgress = Math.max(statSpotlight.progress, bulletSpotlight.progress);
  const totalItems = visibleStats.length + visibleBullets.length;
  const mergedActiveIndex = Math.max(statSpotlight.activeIndex, bulletSpotlight.activeIndex);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 120px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, flex: 1}}>
        {/* Stats */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
          {visibleStats.map((stat, i) => {
            const anim = statSpotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
            const isActive = anim.state === 'active';

            return (
              <div key={i} style={{
                opacity: interpolate(anim.entry, [0, 1], [0, 1]),
                transform: `translateX(${interpolate(anim.entry, [0, 1], [-22, 0])}px)`,
              }}>
                <SafetyCard state={anim.state} highlight={anim.highlight}>
                  <div style={{fontSize: 12, letterSpacing: 3, color: TEXT_SECONDARY, fontFamily: MONO, marginBottom: 8}}>
                    {stat.label.toUpperCase()}
                  </div>
                  <div style={{
                    fontSize: 44, fontWeight: 800,
                    color: isActive ? AMBER : anim.state === 'past' ? AMBER_DIM : `${AMBER}50`,
                    textShadow: isActive ? `0 0 16px ${AMBER}30` : 'none',
                  }}>{stat.value}</div>
                  {stat.detail ? <div style={{fontSize: 15, color: TEXT_SECONDARY, marginTop: 6}}>{stat.detail}</div> : null}
                </SafetyCard>
              </div>
            );
          })}
        </div>
        {/* Bullets */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          {visibleBullets.map((b, i) => {
            const anim = bulletSpotlight.items[i] ?? {highlight: 0, state: 'future' as SpotlightState, entry: 0, pulse: 0};
            const isActive = anim.state === 'active';
            const isPast = anim.state === 'past';

            return (
              <div key={i} style={{
                opacity: interpolate(anim.entry, [0, 1], [0, 1]),
                transform: `translateX(${interpolate(anim.entry, [0, 1], [22, 0])}px)`,
              }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 18, padding: '16px 22px',
                  background: isActive ? `${TEAL}18` : SURFACE,
                  borderRadius: 12,
                  border: `${isActive ? 2 : 1}px solid ${isActive ? `${AMBER}55` : isPast ? `${TEAL}50` : BORDER}`,
                  boxShadow: isActive ? `0 0 16px ${TEAL}20` : 'none',
                  opacity: anim.state === 'future' ? 0.45 : 1,
                }}>
                  <Badge n={i + 1} size={38} state={anim.state} highlight={anim.highlight} />
                  <div style={{
                    fontSize: 22, lineHeight: 1.45,
                    color: isActive ? TEXT_PRIMARY : isPast ? TEXT_SECONDARY : `rgba(232,240,239,0.35)`,
                    fontWeight: isActive ? 600 : 400,
                  }}>{b}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {totalItems > 1 && <ProgressBar progress={mergedProgress} count={totalItems} activeIndex={mergedActiveIndex} />}
    </AbsoluteFill>
  );
};

// ── OutroScene — closing with shield & call-to-action ────────────
const OutroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, captionSync}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const {closingLines, summary, bullets = []} = chapter;  // ← Default to empty array
  const lines = closingLines ?? [chapter.title];

  const fadeOut = interpolate(frame, [durationInFrames - 30, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  const shieldPop = spring({frame: frame - 4, fps, config: {damping: 20, stiffness: 90}});
  const shieldPulse = 1 + 0.03 * Math.sin(frame / 15);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, opacity: fadeOut}}>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 200px',
      }}>
        {/* Animated shield with breathing */}
        <div style={{
          transform: `scale(${interpolate(shieldPop, [0, 1], [0.3, 1]) * shieldPulse})`,
          marginBottom: 32,
        }}>
          <ShieldIcon size={80} color={TEAL_LIGHT} checkColor={AMBER} />
        </div>

        <TealBar delay={6} width={80} />

        <FadeIn delay={8}>
          <div style={{fontSize: 72, fontWeight: 800, lineHeight: 1.1, marginBottom: 20, letterSpacing: -1}}>
            {title}
          </div>
        </FadeIn>

        <FadeIn delay={14}>
          <div style={{fontSize: 26, color: TEXT_SECONDARY, marginBottom: 40, lineHeight: 1.7}}>
            {subtitle}
          </div>
        </FadeIn>

        {lines.map((line, i) => (
          <FadeIn key={i} delay={20 + i * 8}>
            <div style={{fontSize: 28, color: AMBER, fontWeight: 700, marginBottom: 14}}>
              {line}
            </div>
          </FadeIn>
        ))}

        {/* Bottom bullet chips */}
        {bullets.length > 0 && (
          <div style={{display: 'flex', gap: 16, marginTop: 36, flexWrap: 'wrap', justifyContent: 'center'}}>
            {bullets.slice(0, 3).map((b, i) => (
              <FadeIn key={i} delay={28 + i * 5}>
                <div style={{
                  background: `${TEAL}18`, border: `1px solid ${TEAL}44`,
                  borderRadius: 40, padding: '10px 28px', fontSize: 18, color: TEXT_SECONDARY,
                }}>
                  {b}
                </div>
              </FadeIn>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════════
// Main export — variant router
// ═════════════════════════════════════════════════════════════════
export const SafetyTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;

  const scene = (() => {
    switch (variant) {
      case 'hero':      return <HeroScene      {...props} />;
      case 'list':      return <ListScene      {...props} />;
      case 'spotlight': return <SpotlightScene {...props} />;
      case 'twoUp':     return <TwoUpScene     {...props} />;
      case 'flow':      return <FlowScene      {...props} />;
      case 'pipeline':  return <PipelineScene  {...props} />;
      case 'matrix':    return <MatrixScene    {...props} />;
      case 'insight':   return <InsightScene   {...props} />;
      case 'closing':
      case 'outro':     return <OutroScene     {...props} />;
      default:          return <ListScene      {...props} />;
    }
  })();

  return (
    <AbsoluteFill>
      <SafetyBG />
      {scene}
    </AbsoluteFill>
  );
};
