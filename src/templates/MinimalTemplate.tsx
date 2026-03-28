/**
 * MinimalTemplate.tsx
 *
 * Clean, typography-forward minimal style.
 * Light or dark, generous white space, large type, spring animations.
 *
 * Supported variants:
 *   title      — Big title card, single focus
 *   list       — Animated bullet list, one item at a time
 *   spotlight  — Single stat / number spotlighted with rings
 *   twoUp      — Two-column key/value layout
 *   outro      — Fade-out closing card
 */
import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {TemplateSceneProps} from './index';

const SERIF  = `"Georgia", "Noto Serif SC", "Source Han Serif SC", serif`;
const SANS   = `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", "PingFang SC", sans-serif`;
const MONO   = `"SF Mono", "Fira Code", "Courier New", monospace`;

// ── Theming: accent drives the whole palette ───────────────────────
const theme = (accent: string) => ({
  bg:      '#fafafa',
  text:    '#111',
  muted:   '#888',
  surface: '#fff',
  border:  '#e5e5e5',
  accent,
});

// ── Subtle enter animation wrapper ───────────────────────────────
const FadeUp: React.FC<{children: React.ReactNode; delay?: number; distance?: number}> = (
  {children, delay = 0, distance = 24}
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: frame - delay, fps, config: {damping: 28, stiffness: 140}});
  return (
    <div style={{
      opacity:   interpolate(frame - delay, [0, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
      transform: `translateY(${interpolate(sp, [0, 1], [distance, 0])}px)`,
    }}>
      {children}
    </div>
  );
};

// ── Accent line ────────────────────────────────────────────────────
const AccentLine: React.FC<{accent: string; delay?: number}> = ({accent, delay = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const width = interpolate(
    spring({frame: frame - delay, fps, config: {damping: 24, stiffness: 100}}),
    [0, 1], [0, 80],
  );
  return (
    <div style={{width, height: 4, background: accent, borderRadius: 2, marginBottom: 24}} />
  );
};

// ── TitleScene ─────────────────────────────────────────────────────
const TitleScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const {accent, summary, kicker} = chapter;
  const t = theme(accent);
  return (
    <AbsoluteFill style={{background: t.bg, fontFamily: SERIF, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 160px'}}>
      <FadeUp delay={0}>
        <div style={{fontSize: 16, letterSpacing: 6, color: t.muted, textTransform: 'uppercase', fontFamily: SANS, marginBottom: 32}}>
          {kicker}
        </div>
      </FadeUp>
      <AccentLine accent={accent} delay={4} />
      <FadeUp delay={8}>
        <div style={{fontSize: 96, fontWeight: 700, lineHeight: 1.1, color: t.text, maxWidth: 1400, marginBottom: 32}}>
          {chapter.title || title}
        </div>
      </FadeUp>
      <FadeUp delay={16}>
        <div style={{fontSize: 30, color: t.muted, maxWidth: 900, lineHeight: 1.7, fontFamily: SANS}}>
          {summary || subtitle}
        </div>
      </FadeUp>
    </AbsoluteFill>
  );
};

// ── ListScene ─────────────────────────────────────────────────────
const ListScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {accent, title, summary, bullets} = chapter;
  const t = theme(accent);
  return (
    <AbsoluteFill style={{background: t.bg, fontFamily: SANS, padding: '110px 160px 140px'}}>
      <FadeUp delay={0}>
        <div style={{fontSize: 52, fontWeight: 700, color: t.text, marginBottom: 12}}>{title}</div>
      </FadeUp>
      <FadeUp delay={6}>
        <div style={{fontSize: 22, color: t.muted, marginBottom: 40, lineHeight: 1.6, maxWidth: 1000}}>{summary}</div>
      </FadeUp>
      <AccentLine accent={accent} delay={10} />

      {bullets.map((b, i) => (
        <FadeUp key={i} delay={14 + i * 10} distance={16}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 24,
            marginBottom: 24, paddingBottom: 24,
            borderBottom: `1px solid ${t.border}`,
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: accent, color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 700, flexShrink: 0,
            }}>
              {i + 1}
            </div>
            <div style={{fontSize: 26, color: t.text, lineHeight: 1.5}}>{b}</div>
          </div>
        </FadeUp>
      ))}
    </AbsoluteFill>
  );
};

// ── SpotlightScene — big number / stat ────────────────────────────
const SpotlightScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, title, summary, stats, bullets} = chapter;
  const t = theme(accent);

  const items = stats ?? bullets.map((b, i) => ({label: `指标 ${i + 1}`, value: b}));
  const main = items[0];

  const pulse1 = spring({frame, fps, config: {damping: 14, stiffness: 50}});
  const pulse2 = spring({frame: frame - 8, fps, config: {damping: 14, stiffness: 50}});

  return (
    <AbsoluteFill style={{background: t.bg, fontFamily: SANS}}>
      {/* Concentric rings */}
      <svg width='1920' height='1080' style={{position: 'absolute', opacity: 0.12}}>
        {[320, 240, 160].map((r, i) => (
          <circle key={i}
            cx={960} cy={540}
            r={r * interpolate(pulse1, [0, 1], [0.6, 1])}
            fill='none' stroke={accent} strokeWidth={2}
            opacity={interpolate(pulse1, [0, 1], [0, 1])}
          />
        ))}
      </svg>

      {/* Central stat */}
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '110px 80px 200px'}}>
        <FadeUp delay={0}>
          <div style={{fontSize: 20, letterSpacing: 6, color: accent, textTransform: 'uppercase', marginBottom: 24}}>
            {main?.label ?? chapter.kicker}
          </div>
        </FadeUp>
        <div style={{
          fontSize: 180, fontWeight: 900, color: t.text, lineHeight: 1,
          transform: `scale(${interpolate(pulse2, [0, 1], [0.7, 1])})`,
          opacity: interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'}),
        }}>
          {main?.value ?? '?'}
        </div>
        <FadeUp delay={12}>
          <div style={{fontSize: 28, color: t.muted, marginTop: 24, maxWidth: 700, textAlign: 'center', lineHeight: 1.6}}>{summary}</div>
        </FadeUp>
      </div>

      {/* Supporting stats — proper flex row, safe above caption zone */}
      {items.slice(1, 4).length > 0 && (
        <div style={{
          position: 'absolute', bottom: 140, left: 0, right: 0,
          display: 'flex', justifyContent: 'center', gap: 120,
        }}>
          {items.slice(1, 4).map((stat, i) => (
            <FadeUp key={i} delay={20 + i * 8}>
              <div style={{textAlign: 'center'}}>
                <div style={{fontSize: 48, fontWeight: 700, color: accent}}>{stat.value}</div>
                <div style={{fontSize: 16, color: t.muted, letterSpacing: 2, textTransform: 'uppercase'}}>{stat.label}</div>
              </div>
            </FadeUp>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── TwoUpScene ────────────────────────────────────────────────────
const TwoUpScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, title, summary, cards, bullets} = chapter;
  const t = theme(accent);

  const items = cards ?? bullets.map((b, i) => ({title: `要点 ${i + 1}`, value: b, detail: undefined as string|undefined}));
  const rows  = items.slice(0, 4);

  return (
    <AbsoluteFill style={{background: t.bg, fontFamily: SANS, padding: '110px 120px 140px'}}>
      <FadeUp delay={0}>
        <div style={{fontSize: 52, fontWeight: 700, color: t.text, marginBottom: 12}}>{title}</div>
      </FadeUp>
      <FadeUp delay={6}>
        <div style={{fontSize: 22, color: t.muted, marginBottom: 32, lineHeight: 1.6}}>{summary}</div>
      </FadeUp>

      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, flex: 1}}>
        {rows.map((item, i) => (
          <FadeUp key={i} delay={12 + i * 8}>
            <div style={{
              background: t.surface, border: `1px solid ${t.border}`,
              borderLeft: `4px solid ${accent}`,
              borderRadius: 8, padding: '28px 32px',
              boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
            }}>
              <div style={{fontSize: 13, letterSpacing: 3, color: accent, textTransform: 'uppercase', fontWeight: 600, marginBottom: 12}}>
                {item.title}
              </div>
              <div style={{fontSize: 32, fontWeight: 700, color: t.text, lineHeight: 1.2, marginBottom: 8}}>{item.value}</div>
              {item.detail ? <div style={{fontSize: 18, color: t.muted, lineHeight: 1.6}}>{item.detail}</div> : null}
            </div>
          </FadeUp>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── OutroScene ────────────────────────────────────────────────────
const OutroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {accent, closingLines, summary} = chapter;
  const t = theme(accent);

  const fadeOut = interpolate(frame, [durationInFrames - 30, durationInFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{background: t.bg, fontFamily: SANS, opacity: fadeOut}}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 200px'}}>
        <AccentLine accent={accent} delay={0} />
        <FadeUp delay={4}>
          <div style={{fontSize: 72, fontWeight: 700, color: t.text, lineHeight: 1.15, marginBottom: 28}}>{title}</div>
        </FadeUp>
        <FadeUp delay={12}>
          <div style={{fontSize: 28, color: t.muted, marginBottom: 48, lineHeight: 1.7}}>{subtitle}</div>
        </FadeUp>
        {(closingLines ?? [summary]).map((line, i) => (
          <FadeUp key={i} delay={20 + i * 8}>
            <div style={{fontSize: 24, color: accent, fontWeight: 600, marginBottom: 12}}>{line}</div>
          </FadeUp>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── Main export ───────────────────────────────────────────────────
export const MinimalTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  switch (variant) {
    case 'list':      return <ListScene      {...props} />;
    case 'spotlight': return <SpotlightScene {...props} />;
    case 'twoUp':     return <TwoUpScene     {...props} />;
    case 'outro':     return <OutroScene     {...props} />;
    case 'title':
    default:          return <TitleScene     {...props} />;
  }
};
