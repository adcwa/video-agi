/**
 * DefaultTemplate.tsx
 *
 * A clean, modern, professional dark-gradient template suitable for
 * any content type. Smooth spring animations, generous spacing,
 * rounded-corner card layouts, and a subtle accent-glow background.
 *
 * Supported variants: hero · list · spotlight · twoUp · outro
 *   (falls back gracefully for any unknown variant)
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

// ── Fonts ────────────────────────────────────────────────────────
const SANS = `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", "PingFang SC", "Helvetica Neue", sans-serif`;
const MONO = `"SF Mono", "Fira Code", "Courier New", monospace`;

// ── Theming ──────────────────────────────────────────────────────
const theme = (accent: string) => ({
  bg1: '#0f1117',
  bg2: '#181b24',
  text: '#f0f0f5',
  muted: 'rgba(240,240,245,0.55)',
  surface: 'rgba(255,255,255,0.06)',
  border: 'rgba(255,255,255,0.08)',
  accent,
});

// ── Background ───────────────────────────────────────────────────
const DefaultBG: React.FC<{accent: string}> = ({accent}) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 120) * 40;
  return (
    <AbsoluteFill style={{background: '#0f1117', overflow: 'hidden'}}>
      {/* Top-left accent blob */}
      <div style={{
        position: 'absolute', width: 900, height: 900, top: -300 + drift * 0.3, left: -200,
        background: `radial-gradient(circle, ${accent}20 0%, transparent 70%)`,
        filter: 'blur(60px)',
      }} />
      {/* Bottom-right accent blob */}
      <div style={{
        position: 'absolute', width: 700, height: 700, bottom: -200 - drift * 0.2, right: -100,
        background: `radial-gradient(circle, ${accent}18 0%, transparent 70%)`,
        filter: 'blur(50px)',
      }} />
      {/* Subtle noise overlay */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.03,
        backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
        backgroundSize: '256px 256px',
      }} />
      {/* Bottom vignette for caption area */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to bottom, transparent 70%, rgba(15,17,23,0.9) 100%)',
      }} />
    </AbsoluteFill>
  );
};

// ── Animate helper ───────────────────────────────────────────────
const FadeSlide: React.FC<{
  children: React.ReactNode;
  delay?: number;
  direction?: 'up' | 'left' | 'right';
  distance?: number;
}> = ({children, delay = 0, direction = 'up', distance = 28}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: frame - delay, fps, config: {damping: 26, stiffness: 120}});
  const opacity = interpolate(frame - delay, [0, 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const translate =
    direction === 'up'
      ? `translateY(${interpolate(sp, [0, 1], [distance, 0])}px)`
      : direction === 'left'
        ? `translateX(${interpolate(sp, [0, 1], [-distance, 0])}px)`
        : `translateX(${interpolate(sp, [0, 1], [distance, 0])}px)`;
  return <div style={{opacity, transform: translate}}>{children}</div>;
};

// ── Accent bar ───────────────────────────────────────────────────
const AccentBar: React.FC<{accent: string; delay?: number}> = ({accent, delay = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const w = interpolate(
    spring({frame: frame - delay, fps, config: {damping: 22, stiffness: 100}}),
    [0, 1],
    [0, 72],
  );
  return (
    <div
      style={{
        width: w,
        height: 4,
        borderRadius: 2,
        background: accent,
        marginBottom: 28,
      }}
    />
  );
};

// ── Card wrapper ─────────────────────────────────────────────────
const Card: React.FC<{
  accent: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({accent, children, style}) => {
  const t = theme(accent);
  return (
    <div
      style={{
        background: t.surface,
        border: `1px solid ${t.border}`,
        borderRadius: 16,
        padding: '28px 32px',
        backdropFilter: 'blur(12px)',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// ═════════════════════════════════════════════════════════════════
// SCENES
// ═════════════════════════════════════════════════════════════════

// ── HeroScene ────────────────────────────────────────────────────
const HeroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const {accent, kicker, summary, cards, bullets} = chapter;
  const t = theme(accent);
  const items = cards ?? bullets.map((b, i) => ({title: `#${i + 1}`, value: b}));

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text, padding: '110px 140px 170px'}}>
      <FadeSlide delay={0}>
        <div
          style={{
            fontSize: 14,
            letterSpacing: 5,
            color: accent,
            textTransform: 'uppercase',
            fontFamily: MONO,
            marginBottom: 20,
          }}
        >
          {kicker}
        </div>
      </FadeSlide>

      <AccentBar accent={accent} delay={4} />

      <FadeSlide delay={6}>
        <div
          style={{
            fontSize: 84,
            fontWeight: 800,
            lineHeight: 1.08,
            maxWidth: 1400,
            marginBottom: 20,
            letterSpacing: -1,
          }}
        >
          {chapter.title || title}
        </div>
      </FadeSlide>

      <FadeSlide delay={12}>
        <div
          style={{
            fontSize: 26,
            color: t.muted,
            maxWidth: 1000,
            lineHeight: 1.7,
            marginBottom: 48,
          }}
        >
          {summary || subtitle}
        </div>
      </FadeSlide>

      {/* Metric cards row */}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 3)}, 1fr)`, gap: 20}}>
        {items.slice(0, 3).map((item, i) => (
          <FadeSlide key={i} delay={18 + i * 6}>
            <Card accent={accent}>
              <div
                style={{
                  fontSize: 12,
                  letterSpacing: 3,
                  color: accent,
                  textTransform: 'uppercase',
                  fontFamily: MONO,
                  marginBottom: 12,
                }}
              >
                {item.title}
              </div>
              <div style={{fontSize: 40, fontWeight: 700, lineHeight: 1.2}}>{item.value}</div>
              {'detail' in item && item.detail ? (
                <div style={{fontSize: 16, color: t.muted, marginTop: 8, lineHeight: 1.5}}>
                  {String(item.detail)}
                </div>
              ) : null}
            </Card>
          </FadeSlide>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── ListScene ────────────────────────────────────────────────────
const ListScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {accent, title, summary, bullets} = chapter;
  const t = theme(accent);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text, padding: '110px 140px 170px'}}>
      <FadeSlide delay={0}>
        <div style={{fontSize: 52, fontWeight: 700, marginBottom: 10, letterSpacing: -0.5}}>
          {title}
        </div>
      </FadeSlide>
      <FadeSlide delay={5}>
        <div style={{fontSize: 22, color: t.muted, marginBottom: 36, lineHeight: 1.6, maxWidth: 1100}}>
          {summary}
        </div>
      </FadeSlide>
      <AccentBar accent={accent} delay={8} />

      <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
        {bullets.map((b, i) => (
          <FadeSlide key={i} delay={12 + i * 8} direction="left" distance={20}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                padding: '20px 28px',
                background: t.surface,
                borderRadius: 12,
                border: `1px solid ${t.border}`,
                borderLeft: `4px solid ${accent}`,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${accent}22`,
                  color: accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: MONO,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div style={{fontSize: 24, lineHeight: 1.5}}>{b}</div>
            </div>
          </FadeSlide>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── SpotlightScene — big number / stat ───────────────────────────
const SpotlightScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, title, summary, stats, bullets} = chapter;
  const t = theme(accent);

  const items = stats ?? bullets.map((b, i) => ({label: `指标 ${i + 1}`, value: b}));
  const main = items[0];

  const pop = spring({frame, fps, config: {damping: 16, stiffness: 80}});

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text}}>
      {/* Concentric rings */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{position: 'absolute', opacity: 0.12}}
      >
        {[340, 260, 180].map((r, i) => {
          const scale = interpolate(pop, [0, 1], [0.4, 1]);
          return (
            <circle
              key={i}
              cx={960}
              cy={480}
              r={r * scale}
              fill="none"
              stroke={accent}
              strokeWidth={1.5}
              strokeDasharray="6 10"
            />
          );
        })}
      </svg>

      {/* Central stat */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 80px 200px',
        }}
      >
        <FadeSlide delay={0}>
          <div
            style={{
              fontSize: 16,
              letterSpacing: 6,
              color: accent,
              textTransform: 'uppercase',
              fontFamily: MONO,
              marginBottom: 20,
            }}
          >
            {main?.label ?? title}
          </div>
        </FadeSlide>

        <div
          style={{
            fontSize: 160,
            fontWeight: 900,
            lineHeight: 1,
            transform: `scale(${interpolate(pop, [0, 1], [0.6, 1])})`,
            opacity: interpolate(frame, [0, 18], [0, 1], {extrapolateRight: 'clamp'}),
          }}
        >
          {main?.value ?? '—'}
        </div>

        <FadeSlide delay={10}>
          <div
            style={{
              fontSize: 24,
              color: t.muted,
              marginTop: 24,
              maxWidth: 700,
              textAlign: 'center',
              lineHeight: 1.6,
            }}
          >
            {summary}
          </div>
        </FadeSlide>
      </div>

      {/* Supporting stats row */}
      {items.slice(1, 4).length > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: 150,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 100,
          }}
        >
          {items.slice(1, 4).map((stat, i) => (
            <FadeSlide key={i} delay={18 + i * 6}>
              <div style={{textAlign: 'center'}}>
                <div style={{fontSize: 44, fontWeight: 700, color: accent}}>{stat.value}</div>
                <div
                  style={{
                    fontSize: 14,
                    color: t.muted,
                    letterSpacing: 2,
                    textTransform: 'uppercase',
                    fontFamily: MONO,
                  }}
                >
                  {stat.label}
                </div>
              </div>
            </FadeSlide>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── TwoUpScene — two-column cards ────────────────────────────────
const TwoUpScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {accent, title, summary, cards, bullets} = chapter;
  const t = theme(accent);

  const items = cards ?? bullets.map((b, i) => ({title: `要点 ${i + 1}`, value: b, detail: undefined as string | undefined}));

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text, padding: '110px 120px 170px'}}>
      <FadeSlide delay={0}>
        <div style={{fontSize: 52, fontWeight: 700, marginBottom: 10, letterSpacing: -0.5}}>{title}</div>
      </FadeSlide>
      <FadeSlide delay={5}>
        <div style={{fontSize: 22, color: t.muted, marginBottom: 36, lineHeight: 1.6}}>{summary}</div>
      </FadeSlide>

      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, flex: 1}}>
        {items.slice(0, 4).map((item, i) => (
          <FadeSlide key={i} delay={10 + i * 7}>
            <Card accent={accent} style={{height: '100%'}}>
              <div
                style={{
                  fontSize: 12,
                  letterSpacing: 3,
                  color: accent,
                  textTransform: 'uppercase',
                  fontFamily: MONO,
                  marginBottom: 14,
                }}
              >
                {item.title}
              </div>
              <div style={{fontSize: 30, fontWeight: 700, lineHeight: 1.2, marginBottom: 8}}>
                {item.value}
              </div>
              {item.detail ? (
                <div style={{fontSize: 17, color: t.muted, lineHeight: 1.6}}>
                  {item.detail}
                </div>
              ) : null}
            </Card>
          </FadeSlide>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── FlowScene — numbered vertical steps ──────────────────────────
const FlowScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {accent, title, summary, steps, bullets} = chapter;
  const t = theme(accent);
  const items = steps ?? bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text, padding: '110px 140px 170px'}}>
      <FadeSlide delay={0}>
        <div style={{fontSize: 52, fontWeight: 700, marginBottom: 10, letterSpacing: -0.5}}>{title}</div>
      </FadeSlide>
      <FadeSlide delay={5}>
        <div style={{fontSize: 22, color: t.muted, marginBottom: 36, lineHeight: 1.6, maxWidth: 1100}}>{summary}</div>
      </FadeSlide>

      <div style={{display: 'flex', flexDirection: 'column', gap: 16, flex: 1}}>
        {items.slice(0, 5).map((step, i) => (
          <FadeSlide key={i} delay={10 + i * 7}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                padding: '22px 28px',
                background: t.surface,
                borderRadius: 14,
                border: `1px solid ${t.border}`,
              }}
            >
              {/* Step number */}
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: accent,
                  color: '#000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  fontWeight: 800,
                  fontFamily: MONO,
                  flexShrink: 0,
                }}
              >
                {String(i + 1).padStart(2, '0')}
              </div>
              <div>
                <div style={{fontSize: 26, fontWeight: 700, color: accent, marginBottom: 4}}>
                  {step.title}
                </div>
                <div style={{fontSize: 20, color: t.muted, lineHeight: 1.55}}>{step.detail}</div>
              </div>
            </div>
          </FadeSlide>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── PipelineScene — horizontal pipeline ──────────────────────────
const PipelineScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, title, summary, steps, bullets} = chapter;
  const t = theme(accent);
  const items = steps ?? bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));
  const n = Math.min(items.length, 5);

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text, padding: '110px 100px 170px'}}>
      <FadeSlide delay={0}>
        <div style={{fontSize: 48, fontWeight: 700, marginBottom: 10}}>{title}</div>
      </FadeSlide>
      <FadeSlide delay={5}>
        <div style={{fontSize: 22, color: t.muted, marginBottom: 44, lineHeight: 1.6}}>{summary}</div>
      </FadeSlide>

      <div style={{display: 'flex', alignItems: 'stretch', gap: 0, flex: 1}}>
        {items.slice(0, n).map((step, i) => (
          <React.Fragment key={i}>
            <FadeSlide delay={10 + i * 7} direction="up">
              <Card accent={accent} style={{flex: 1, minHeight: 200, display: 'flex', flexDirection: 'column'}}>
                <div
                  style={{
                    fontSize: 11,
                    letterSpacing: 3,
                    color: accent,
                    fontFamily: MONO,
                    marginBottom: 12,
                  }}
                >
                  STEP {String(i + 1).padStart(2, '0')}
                </div>
                <div style={{width: '100%', height: 3, background: accent, borderRadius: 2, marginBottom: 14}} />
                <div style={{fontSize: 22, fontWeight: 700, marginBottom: 8}}>{step.title}</div>
                <div style={{fontSize: 16, color: t.muted, lineHeight: 1.55, flex: 1}}>{step.detail}</div>
              </Card>
            </FadeSlide>
            {i < n - 1 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 8px',
                  opacity: interpolate(frame, [16 + i * 7, 28 + i * 7], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                }}
              >
                <svg width="28" height="28" viewBox="0 0 28 28">
                  <path d="M6 14h12m0 0l-5-5m5 5l-5 5" stroke={accent} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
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
  const {accent, title, summary, panels, bullets} = chapter;
  const t = theme(accent);
  const items = panels ?? bullets.map((b, i) => ({title: `模块 ${i + 1}`, body: b, footer: undefined as string | undefined}));
  const cols = items.length <= 2 ? 2 : items.length <= 4 ? 2 : 3;

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text, padding: '110px 120px 170px'}}>
      <FadeSlide delay={0}>
        <div style={{fontSize: 52, fontWeight: 700, marginBottom: 10}}>{title}</div>
      </FadeSlide>
      <FadeSlide delay={5}>
        <div style={{fontSize: 22, color: t.muted, marginBottom: 36, lineHeight: 1.6}}>{summary}</div>
      </FadeSlide>

      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 20, flex: 1}}>
        {items.slice(0, 6).map((panel, i) => (
          <FadeSlide key={i} delay={10 + i * 6}>
            <Card accent={accent} style={{height: '100%', display: 'flex', flexDirection: 'column'}}>
              <div
                style={{
                  fontSize: 12,
                  letterSpacing: 3,
                  color: accent,
                  textTransform: 'uppercase',
                  fontFamily: MONO,
                  marginBottom: 10,
                }}
              >
                {panel.title}
              </div>
              <div style={{fontSize: 28, fontWeight: 700, lineHeight: 1.2, marginBottom: 12}}>
                {panel.title}
              </div>
              <div style={{fontSize: 18, color: t.muted, lineHeight: 1.65, flex: 1}}>{panel.body}</div>
              {panel.footer ? (
                <>
                  <div style={{height: 1, background: t.border, margin: '14px 0'}} />
                  <div style={{fontSize: 14, color: accent, fontFamily: MONO}}>{panel.footer}</div>
                </>
              ) : null}
            </Card>
          </FadeSlide>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── InsightScene — stats + bullets ───────────────────────────────
const InsightScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {accent, title, summary, stats, bullets} = chapter;
  const t = theme(accent);
  const statItems = stats ?? [];

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text, padding: '110px 120px 170px'}}>
      <FadeSlide delay={0}>
        <div style={{fontSize: 52, fontWeight: 700, marginBottom: 10}}>{title}</div>
      </FadeSlide>
      <FadeSlide delay={5}>
        <div style={{fontSize: 22, color: t.muted, marginBottom: 36, lineHeight: 1.6}}>{summary}</div>
      </FadeSlide>

      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, flex: 1}}>
        {/* Stats column */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
          {statItems.slice(0, 4).map((stat, i) => (
            <FadeSlide key={i} delay={10 + i * 6} direction="left" distance={24}>
              <Card accent={accent}>
                <div style={{fontSize: 12, letterSpacing: 3, color: t.muted, fontFamily: MONO, marginBottom: 8}}>
                  {stat.label.toUpperCase()}
                </div>
                <div style={{fontSize: 44, fontWeight: 800, color: accent}}>{stat.value}</div>
                {stat.detail ? (
                  <div style={{fontSize: 15, color: t.muted, marginTop: 6}}>{stat.detail}</div>
                ) : null}
              </Card>
            </FadeSlide>
          ))}
        </div>
        {/* Bullets column */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
          {bullets.slice(0, 5).map((b, i) => (
            <FadeSlide key={i} delay={12 + i * 6} direction="right" distance={24}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  padding: '18px 24px',
                  background: t.surface,
                  borderRadius: 12,
                  border: `1px solid ${t.border}`,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: `${accent}22`,
                    color: accent,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 16,
                    fontWeight: 700,
                    fontFamily: MONO,
                    flexShrink: 0,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{fontSize: 22, lineHeight: 1.45}}>{b}</div>
              </div>
            </FadeSlide>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── OutroScene ───────────────────────────────────────────────────
const OutroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {accent, closingLines, summary, bullets} = chapter;
  const t = theme(accent);

  const fadeOut = interpolate(frame, [durationInFrames - 30, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const lines = closingLines ?? [chapter.title];

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: t.text, opacity: fadeOut}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '0 200px',
        }}
      >
        <AccentBar accent={accent} delay={0} />

        <FadeSlide delay={4}>
          <div style={{fontSize: 76, fontWeight: 800, lineHeight: 1.1, marginBottom: 24, letterSpacing: -1}}>
            {title}
          </div>
        </FadeSlide>

        <FadeSlide delay={10}>
          <div style={{fontSize: 26, color: t.muted, marginBottom: 44, lineHeight: 1.7}}>
            {subtitle}
          </div>
        </FadeSlide>

        {lines.map((line, i) => (
          <FadeSlide key={i} delay={16 + i * 8}>
            <div style={{fontSize: 28, color: accent, fontWeight: 700, marginBottom: 14}}>
              {line}
            </div>
          </FadeSlide>
        ))}

        {/* Bottom bullet chips */}
        {bullets.length > 0 && (
          <div style={{display: 'flex', gap: 16, marginTop: 40, flexWrap: 'wrap', justifyContent: 'center'}}>
            {bullets.slice(0, 3).map((b, i) => (
              <FadeSlide key={i} delay={24 + i * 6}>
                <div
                  style={{
                    background: `${accent}18`,
                    border: `1px solid ${accent}44`,
                    borderRadius: 40,
                    padding: '10px 28px',
                    fontSize: 18,
                    color: t.muted,
                  }}
                >
                  {b}
                </div>
              </FadeSlide>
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
export const DefaultTemplate: React.FC<TemplateSceneProps> = (props) => {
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
      <DefaultBG accent={props.chapter.accent} />
      {scene}
    </AbsoluteFill>
  );
};
