/**
 * SafetyTemplate.tsx
 *
 * Quality & Security awareness / training template.
 * Deep teal (#17665F) primary with amber warnings & precision engineering aesthetic.
 * Shield motifs, checkpoint lines, hexagonal grid, systematic layouts.
 *
 * Designed for: 质量与安全宣传培训引导视频
 *
 * Supported variants: hero · list · spotlight · twoUp · flow ·
 *   pipeline · matrix · insight · closing/outro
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
// Shield icon — inline SVG
// ═════════════════════════════════════════════════════════════════
const ShieldIcon: React.FC<{size?: number; color?: string; checkColor?: string}> = ({
  size = 48, color = TEAL_LIGHT, checkColor = AMBER,
}) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <path
      d="M24 4L6 12v12c0 11.1 7.7 21.5 18 24 10.3-2.5 18-12.9 18-24V12L24 4z"
      fill={`${color}22`}
      stroke={color}
      strokeWidth="2.5"
    />
    <path d="M17 24l5 5 10-10" stroke={checkColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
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

// ── Card ─────────────────────────────────────────────────────────
const SafetyCard: React.FC<{children: React.ReactNode; highlight?: boolean; style?: React.CSSProperties}> = ({
  children, highlight, style,
}) => (
  <div style={{
    background: highlight ? `${TEAL}14` : SURFACE,
    border: `1px solid ${highlight ? `${TEAL}40` : BORDER}`,
    borderRadius: 14,
    padding: '26px 30px',
    backdropFilter: 'blur(8px)',
    ...style,
  }}>
    {children}
  </div>
);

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

// ── Number badge ─────────────────────────────────────────────────
const Badge: React.FC<{n: number; size?: number}> = ({n, size = 46}) => (
  <div style={{
    width: size, height: size, borderRadius: 12,
    background: `linear-gradient(135deg, ${TEAL}, ${TEAL_DARK})`,
    color: TEXT_PRIMARY, display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: size * 0.38, fontWeight: 800, fontFamily: MONO, flexShrink: 0,
    boxShadow: `0 2px 12px ${TEAL}40`,
  }}>
    {String(n).padStart(2, '0')}
  </div>
);

// ═════════════════════════════════════════════════════════════════
// SCENES
// ═════════════════════════════════════════════════════════════════

// ── HeroScene — shield-centered opening card ─────────────────────
const HeroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {kicker, summary, cards, bullets, accent} = chapter;
  const items = cards ?? bullets.map((b, i) => ({title: `#${i + 1}`, value: b}));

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

      {/* Metric cards */}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 3)}, 1fr)`, gap: 20}}>
        {items.slice(0, 3).map((item, i) => (
          <FadeIn key={i} delay={18 + i * 6}>
            <SafetyCard highlight>
              <div style={{fontSize: 12, letterSpacing: 3, color: TEAL_LIGHT, textTransform: 'uppercase', fontFamily: MONO, marginBottom: 12}}>
                {item.title}
              </div>
              <div style={{fontSize: 38, fontWeight: 700, lineHeight: 1.2, color: TEXT_PRIMARY}}>{item.value}</div>
              {'detail' in item && item.detail ? (
                <div style={{fontSize: 16, color: TEXT_SECONDARY, marginTop: 8}}>{String(item.detail)}</div>
              ) : null}
            </SafetyCard>
          </FadeIn>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── ListScene — checklist style ──────────────────────────────────
const ListScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {title, summary, bullets, kicker} = chapter;

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 140px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
        {bullets.map((b, i) => (
          <FadeIn key={i} delay={14 + i * 7} direction="left" distance={18}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 22, padding: '18px 26px',
              background: SURFACE, borderRadius: 12,
              border: `1px solid ${BORDER}`,
              borderLeft: `4px solid ${TEAL}`,
            }}>
              <Badge n={i + 1} />
              <div style={{fontSize: 24, lineHeight: 1.5}}>{b}</div>
              {/* Trailing check icon */}
              <div style={{marginLeft: 'auto', flexShrink: 0, opacity: 0.4}}>
                <ShieldIcon size={28} color={TEAL_LIGHT} checkColor={AMBER} />
              </div>
            </div>
          </FadeIn>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── SpotlightScene — big stat with rings ─────────────────────────
const SpotlightScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {title, summary, stats, bullets, kicker} = chapter;

  const items = stats ?? bullets.map((b, i) => ({label: `指标 ${i + 1}`, value: b}));
  const main = items[0];
  const pop = spring({frame, fps, config: {damping: 16, stiffness: 70}});

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY}}>
      {/* Concentric hexagonal rings */}
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position: 'absolute', opacity: 0.08}}>
        {[320, 240, 160].map((r, i) => {
          const scale = interpolate(pop, [0, 1], [0.3, 1]);
          const rr = r * scale;
          // Regular hexagon points centered at 960,460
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

      {/* Supporting stats */}
      {items.slice(1, 4).length > 0 && (
        <div style={{position: 'absolute', bottom: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 100}}>
          {items.slice(1, 4).map((stat, i) => (
            <FadeIn key={i} delay={18 + i * 6}>
              <div style={{textAlign: 'center'}}>
                <div style={{fontSize: 44, fontWeight: 700, color: AMBER}}>{stat.value}</div>
                <div style={{fontSize: 13, color: TEXT_SECONDARY, letterSpacing: 2, textTransform: 'uppercase', fontFamily: MONO}}>
                  {stat.label}
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── TwoUpScene — two-column cards ────────────────────────────────
const TwoUpScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {title, summary, cards, bullets, kicker} = chapter;
  const items = cards ?? bullets.map((b, i) => ({title: `要点 ${i + 1}`, value: b, detail: undefined as string | undefined}));

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 120px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, flex: 1}}>
        {items.slice(0, 4).map((item, i) => (
          <FadeIn key={i} delay={14 + i * 6}>
            <SafetyCard highlight={i === 0} style={{height: '100%'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14}}>
                <Badge n={i + 1} size={36} />
                <div style={{fontSize: 12, letterSpacing: 3, color: TEAL_LIGHT, textTransform: 'uppercase', fontFamily: MONO}}>
                  {item.title}
                </div>
              </div>
              <div style={{fontSize: 30, fontWeight: 700, lineHeight: 1.2, marginBottom: 8}}>{item.value}</div>
              {item.detail ? (
                <div style={{fontSize: 17, color: TEXT_SECONDARY, lineHeight: 1.6}}>{item.detail}</div>
              ) : null}
            </SafetyCard>
          </FadeIn>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── FlowScene — vertical numbered steps ──────────────────────────
const FlowScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {title, summary, steps, bullets, kicker} = chapter;
  const items = steps ?? bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 140px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
        {items.slice(0, 5).map((step, i) => (
          <FadeIn key={i} delay={14 + i * 7}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 22, padding: '20px 26px',
              background: SURFACE, borderRadius: 14, border: `1px solid ${BORDER}`,
            }}>
              <Badge n={i + 1} size={52} />
              <div>
                <div style={{fontSize: 25, fontWeight: 700, color: TEAL_LIGHT, marginBottom: 4}}>{step.title}</div>
                <div style={{fontSize: 20, color: TEXT_SECONDARY, lineHeight: 1.55}}>{step.detail}</div>
              </div>
              {/* Connection line indicator */}
              {i < items.length - 1 && (
                <div style={{
                  position: 'absolute', left: 62, top: '100%', width: 3, height: 14,
                  background: `linear-gradient(to bottom, ${TEAL}40, transparent)`,
                }} />
              )}
            </div>
          </FadeIn>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── PipelineScene — horizontal pipeline ──────────────────────────
const PipelineScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {title, summary, steps, bullets, kicker} = chapter;
  const items = steps ?? bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));
  const n = Math.min(items.length, 5);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 100px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'flex', alignItems: 'stretch', gap: 0, flex: 1}}>
        {items.slice(0, n).map((step, i) => (
          <React.Fragment key={i}>
            <FadeIn delay={14 + i * 7}>
              <SafetyCard highlight={i === 0} style={{flex: 1, minHeight: 200, display: 'flex', flexDirection: 'column'}}>
                <div style={{
                  fontSize: 11, letterSpacing: 3, color: AMBER, fontFamily: MONO, marginBottom: 10,
                }}>
                  STEP {String(i + 1).padStart(2, '0')}
                </div>
                <div style={{width: '100%', height: 2, background: `linear-gradient(90deg, ${TEAL}, ${TEAL_LIGHT})`, borderRadius: 1, marginBottom: 14}} />
                <div style={{fontSize: 22, fontWeight: 700, marginBottom: 8}}>{step.title}</div>
                <div style={{fontSize: 16, color: TEXT_SECONDARY, lineHeight: 1.55, flex: 1}}>{step.detail}</div>
              </SafetyCard>
            </FadeIn>
            {i < n - 1 && (
              <div style={{
                display: 'flex', alignItems: 'center', padding: '0 6px',
                opacity: interpolate(frame, [18 + i * 7, 30 + i * 7], [0, 1], {
                  extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
                }),
              }}>
                <svg width="30" height="30" viewBox="0 0 30 30">
                  <path d="M7 15h14m0 0l-5-5m5 5l-5 5" stroke={TEAL_LIGHT} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── MatrixScene — panel grid ─────────────────────────────────────
const MatrixScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {title, summary, panels, bullets, kicker} = chapter;
  const items = panels ?? bullets.map((b, i) => ({title: `模块 ${i + 1}`, body: b, footer: undefined as string | undefined}));
  const cols = items.length <= 2 ? 2 : items.length <= 4 ? 2 : 3;

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 120px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 20, flex: 1}}>
        {items.slice(0, 6).map((panel, i) => (
          <FadeIn key={i} delay={14 + i * 5}>
            <SafetyCard style={{height: '100%', display: 'flex', flexDirection: 'column'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14}}>
                <ShieldIcon size={24} color={TEAL_LIGHT} checkColor={AMBER} />
                <div style={{fontSize: 12, letterSpacing: 3, color: TEAL_LIGHT, textTransform: 'uppercase', fontFamily: MONO}}>
                  {panel.title}
                </div>
              </div>
              <div style={{fontSize: 26, fontWeight: 700, lineHeight: 1.2, marginBottom: 12}}>{panel.title}</div>
              <div style={{fontSize: 18, color: TEXT_SECONDARY, lineHeight: 1.65, flex: 1}}>{panel.body}</div>
              {panel.footer ? (
                <>
                  <div style={{height: 1, background: BORDER, margin: '14px 0'}} />
                  <div style={{fontSize: 14, color: AMBER, fontFamily: MONO}}>{panel.footer}</div>
                </>
              ) : null}
            </SafetyCard>
          </FadeIn>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── InsightScene — stats left + bullets right ────────────────────
const InsightScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {title, summary, stats, bullets, kicker} = chapter;
  const statItems = stats ?? [];

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, padding: '110px 120px 170px'}}>
      <SectionHeader kicker={kicker} title={title} summary={summary} />

      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, flex: 1}}>
        {/* Stats */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
          {statItems.slice(0, 4).map((stat, i) => (
            <FadeIn key={i} delay={14 + i * 6} direction="left" distance={22}>
              <SafetyCard highlight>
                <div style={{fontSize: 12, letterSpacing: 3, color: TEXT_SECONDARY, fontFamily: MONO, marginBottom: 8}}>
                  {stat.label.toUpperCase()}
                </div>
                <div style={{fontSize: 44, fontWeight: 800, color: AMBER}}>{stat.value}</div>
                {stat.detail ? <div style={{fontSize: 15, color: TEXT_SECONDARY, marginTop: 6}}>{stat.detail}</div> : null}
              </SafetyCard>
            </FadeIn>
          ))}
        </div>
        {/* Bullets */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          {bullets.slice(0, 5).map((b, i) => (
            <FadeIn key={i} delay={16 + i * 6} direction="right" distance={22}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 18, padding: '16px 22px',
                background: SURFACE, borderRadius: 12, border: `1px solid ${BORDER}`,
              }}>
                <Badge n={i + 1} size={38} />
                <div style={{fontSize: 22, lineHeight: 1.45}}>{b}</div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── OutroScene — closing with shield & call-to-action ────────────
const OutroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const {closingLines, summary, bullets} = chapter;
  const lines = closingLines ?? [chapter.title];

  const fadeOut = interpolate(frame, [durationInFrames - 30, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  const shieldPop = spring({frame: frame - 4, fps, config: {damping: 20, stiffness: 90}});

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: TEXT_PRIMARY, opacity: fadeOut}}>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 200px',
      }}>
        {/* Animated shield */}
        <div style={{
          transform: `scale(${interpolate(shieldPop, [0, 1], [0.3, 1])})`,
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
