import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_PIXEL_CJK, FONT_PIXEL_EN} from '../fonts';

type Stat = {
  label: string;
  value: string;
  detail?: string;
};

type Card = {
  title: string;
  value: string;
  detail?: string;
};

type Step = {
  title: string;
  detail: string;
};

type Panel = {
  title: string;
  body: string;
  footer?: string;
};

type Chapter = {
  id: string;
  index: string;
  title: string;
  kicker: string;
  summary: string;
  bullets: string[];
  accent: string;
  variant: string;
  cards?: Card[];
  stats?: Stat[];
  steps?: Step[];
  panels?: Panel[];
  closingLines?: string[];
};

type SceneProps = {
  chapter: Chapter;
  title: string;
  subtitle: string;
};

// ── Pixel typography ──────────────────────────────────────────────
const CJK = `"${FONT_PIXEL_CJK}", "Courier New", monospace`;
const EN  = `"${FONT_PIXEL_EN}", "Courier New", monospace`;

// ── Pixel panel: hard edges, no radius, no blur ───────────────────
const px = (accent: string, bg = 'rgba(0,0,0,0.65)') => ({
  background: bg,
  border: `2px solid ${accent}`,
  boxShadow: `3px 3px 0px ${accent}`,
  outline: `1px solid rgba(0,0,0,0.8)`,      // extra pixel depth
} as React.CSSProperties);

// ── Pixel divider (dashed) ────────────────────────────────────────
const Divider: React.FC<{color: string}> = ({color}) => (
  <div
    style={{
      height: 2,
      width: '100%',
      backgroundImage: `repeating-linear-gradient(90deg, ${color} 0px, ${color} 8px, transparent 8px, transparent 16px)`,
      marginBottom: 8,
    }}
  />
);

// ── Pixel step badge ──────────────────────────────────────────────
const Badge: React.FC<{n: number; accent: string}> = ({n, accent}) => (
  <div
    style={{
      width: 56,
      height: 56,
      flexShrink: 0,
      background: accent,
      display: 'grid',
      placeItems: 'center',
      fontFamily: EN,
      fontSize: 18,
      fontWeight: 700,
      color: '#000',
      boxShadow: `2px 2px 0px rgba(0,0,0,0.7)`,
    }}
  >
    {String(n).padStart(2, '0')}
  </div>
);

// ── SceneShell ────────────────────────────────────────────────────
const SceneShell: React.FC<{chapter: Chapter; children: React.ReactNode}> = ({chapter, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const entrance = spring({frame, fps, config: {damping: 18, mass: 0.9}});
  const opacity = interpolate(frame, [0, 10], [0, 1], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{padding: '130px 100px 180px', opacity, transform: `translateY(${interpolate(entrance, [0, 1], [28, 0])}px)`}}>
      {/* Header */}
      <div style={{marginBottom: 28}}>
        {/* kicker row */}
        <div style={{display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10}}>
          <div style={{fontFamily: EN, fontSize: 13, color: chapter.accent, letterSpacing: 2}}>
            {`// ${chapter.kicker.toUpperCase()}`}
          </div>
          <div style={{fontFamily: EN, fontSize: 13, color: chapter.accent, opacity: 0.5}}>
            [{chapter.index}]
          </div>
        </div>
        {/* title */}
        <div style={{fontFamily: CJK, fontSize: 64, fontWeight: 400, lineHeight: 1.15, letterSpacing: 2, maxWidth: 1300,
          textShadow: `3px 3px 0px ${chapter.accent}55`}}>
          {chapter.title}
        </div>
        {/* summary */}
        <div style={{fontFamily: CJK, fontSize: 24, lineHeight: 1.6, color: 'rgba(255,255,255,0.65)',
          maxWidth: 1200, marginTop: 10}}>
          {chapter.summary}
        </div>
        <Divider color={chapter.accent} />
      </div>

      {children}
    </AbsoluteFill>
  );
};

// ── HeroScene ─────────────────────────────────────────────────────
const HeroScene: React.FC<SceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const reveal = spring({frame, fps, config: {damping: 20}});
  const cards: Card[] = chapter.cards ?? chapter.bullets.map((b) => ({title: '要点', value: b}));

  return (
    <AbsoluteFill style={{padding: '120px 100px 160px'}}>
      {/* Big title */}
      <div style={{fontFamily: CJK, fontSize: 90, lineHeight: 1.05, letterSpacing: 2,
        transform: `translateY(${interpolate(reveal, [0, 1], [48, 0])}px)`,
        textShadow: `4px 4px 0px ${chapter.accent}66`, maxWidth: 1400}}>
        {title}
      </div>
      <div style={{fontFamily: CJK, fontSize: 28, color: 'rgba(255,255,255,0.65)', maxWidth: 1150,
        lineHeight: 1.55, marginTop: 18}}>
        {subtitle}
      </div>
      {/* accent summary */}
      <div style={{fontFamily: CJK, fontSize: 26, color: chapter.accent, maxWidth: 1100,
        marginTop: 14, letterSpacing: 1}}>
        {'> '}{chapter.summary}
      </div>
      <Divider color={chapter.accent} />

      {/* Cards */}
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginTop: 18}}>
        {cards.slice(0, 3).map((card, i) => (
          <div
            key={`${card.title}-${i}`}
            style={{
              ...px(chapter.accent),
              padding: '24px 28px',
              transform: `translateY(${interpolate(frame, [i * 7, 22 + i * 7], [32, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
              opacity: interpolate(frame, [i * 7, 16 + i * 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
            }}
          >
            <div style={{fontFamily: EN, fontSize: 11, letterSpacing: 2, color: 'rgba(255,255,255,0.45)', marginBottom: 10}}>
              {card.title.toUpperCase()}
            </div>
            <div style={{fontFamily: CJK, fontSize: 42, lineHeight: 1.15, color: chapter.accent,
              textShadow: `2px 2px 0px rgba(0,0,0,0.8)`}}>
              {card.value}
            </div>
            {card.detail ? (
              <div style={{fontFamily: CJK, fontSize: 20, lineHeight: 1.5, color: 'rgba(255,255,255,0.7)', marginTop: 12}}>
                {card.detail}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── InsightScene ──────────────────────────────────────────────────
const InsightScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const stats = chapter.stats ?? [];

  return (
    <SceneShell chapter={chapter}>
      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, flex: 1}}>
        {/* Stats column */}
        <div style={{display: 'grid', gap: 18, alignContent: 'start'}}>
          {stats.map((stat, i) => (
            <div
              key={`${stat.label}-${i}`}
              style={{
                ...px(chapter.accent),
                padding: '20px 26px',
                opacity: interpolate(frame, [i * 8, 16 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
                transform: `translateX(${interpolate(frame, [i * 8, 18 + i * 8], [40, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
              }}
            >
              <div style={{fontFamily: EN, fontSize: 11, color: 'rgba(255,255,255,0.45)', letterSpacing: 2}}>
                {stat.label.toUpperCase()}
              </div>
              <div style={{fontFamily: CJK, fontSize: 48, color: chapter.accent, marginTop: 10,
                textShadow: `2px 2px 0px rgba(0,0,0,0.8)`}}>
                {stat.value}
              </div>
              {stat.detail ? (
                <div style={{fontFamily: CJK, fontSize: 20, color: 'rgba(255,255,255,0.65)', marginTop: 8}}>
                  {stat.detail}
                </div>
              ) : null}
            </div>
          ))}
        </div>

        {/* Bullets column */}
        <div style={{display: 'grid', gap: 16, alignContent: 'start'}}>
          {chapter.bullets.map((bullet, i) => (
            <div
              key={`${bullet}-${i}`}
              style={{...px(chapter.accent), padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 18}}
            >
              <Badge n={i + 1} accent={chapter.accent} />
              <div style={{fontFamily: CJK, fontSize: 26, lineHeight: 1.45}}>{bullet}</div>
            </div>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

// ── FlowScene ─────────────────────────────────────────────────────
const FlowScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const steps = chapter.steps ?? [];

  return (
    <SceneShell chapter={chapter}>
      <div style={{display: 'grid', gap: 20, flex: 1}}>
        {steps.map((step, i) => (
          <div
            key={`${step.title}-${i}`}
            style={{
              ...px(chapter.accent),
              padding: '22px 28px',
              display: 'grid',
              gridTemplateColumns: '72px 1fr',
              gap: 24,
              alignItems: 'center',
              transform: `translateY(${interpolate(frame, [i * 8, 20 + i * 8], [28, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
              opacity: interpolate(frame, [i * 8, 14 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
            }}
          >
            <Badge n={i + 1} accent={chapter.accent} />
            <div>
              <div style={{fontFamily: CJK, fontSize: 32, color: chapter.accent, letterSpacing: 1}}>
                {step.title}
              </div>
              <div style={{fontFamily: CJK, fontSize: 24, lineHeight: 1.55, color: 'rgba(255,255,255,0.72)', marginTop: 8}}>
                {step.detail}
              </div>
            </div>
          </div>
        ))}
      </div>
    </SceneShell>
  );
};

// ── MatrixScene ───────────────────────────────────────────────────
const MatrixScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const panels = chapter.panels ?? [];

  return (
    <SceneShell chapter={chapter}>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, flex: 1}}>
        {panels.map((panel, i) => (
          <div
            key={`${panel.title}-${i}`}
            style={{
              ...px(chapter.accent),
              padding: '24px 26px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              transform: `translateY(${interpolate(frame, [i * 6, 18 + i * 6], [34, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
              opacity: interpolate(frame, [i * 6, 14 + i * 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
            }}
          >
            {/* panel header */}
            <div style={{fontFamily: EN, fontSize: 11, color: chapter.accent, letterSpacing: 2}}>
              {'>> '}{panel.title.toUpperCase()}
            </div>
            <div style={{fontFamily: CJK, fontSize: 36, lineHeight: 1.2, letterSpacing: 1}}>
              {panel.title}
            </div>
            <div style={{fontFamily: CJK, fontSize: 22, lineHeight: 1.6, color: 'rgba(255,255,255,0.72)', flex: 1}}>
              {panel.body}
            </div>
            {panel.footer ? (
              <>
                <Divider color={chapter.accent} />
                <div style={{fontFamily: CJK, fontSize: 18, color: 'rgba(255,255,255,0.55)'}}>
                  {'# '}{panel.footer}
                </div>
              </>
            ) : null}
          </div>
        ))}
      </div>
    </SceneShell>
  );
};

// ── PipelineScene ─────────────────────────────────────────────────
const PipelineScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const steps = chapter.steps ?? [];

  return (
    <SceneShell chapter={chapter}>
      <div
        style={{
          ...px(chapter.accent, 'rgba(0,0,0,0.45)'),
          padding: '24px 28px',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${steps.length}, 1fr)`, gap: 0, width: '100%'}}>
          {steps.map((step, i) => (
            <div key={`${step.title}-${i}`} style={{display: 'flex', alignItems: 'center'}}>
              {/* Step card */}
              <div
                style={{
                  flex: 1,
                  border: `2px solid ${chapter.accent}88`,
                  background: 'rgba(0,0,0,0.5)',
                  boxShadow: `2px 2px 0px ${chapter.accent}44`,
                  padding: '18px 16px',
                  minHeight: 200,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  transform: `translateY(${interpolate(frame, [i * 6, 18 + i * 6], [30, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
                  opacity: interpolate(frame, [i * 6, 14 + i * 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
                }}
              >
                <div style={{fontFamily: EN, fontSize: 11, color: chapter.accent, letterSpacing: 1}}>
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div style={{fontFamily: CJK, fontSize: 26, lineHeight: 1.2, letterSpacing: 1}}>
                  {step.title}
                </div>
                <div style={{fontFamily: CJK, fontSize: 18, lineHeight: 1.5, color: 'rgba(255,255,255,0.65)'}}>
                  {step.detail}
                </div>
              </div>
              {/* Pixel arrow connector */}
              {i < steps.length - 1 ? (
                <div style={{
                  width: 20, height: 4, flexShrink: 0,
                  backgroundImage: `repeating-linear-gradient(90deg, ${chapter.accent} 0px, ${chapter.accent} 6px, transparent 6px, transparent 10px)`,
                }} />
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

// ── ClosingScene ──────────────────────────────────────────────────
const ClosingScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const lines = chapter.closingLines ?? [chapter.title];

  return (
    <AbsoluteFill style={{padding: '130px 100px 160px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
      <div>
        {/* terminal-style label */}
        <div style={{fontFamily: EN, fontSize: 13, color: chapter.accent, letterSpacing: 3, marginBottom: 20}}>
          {'$ echo "ACTION_NOW"'}
        </div>

        {/* Big closing lines */}
        <div style={{fontFamily: CJK, fontSize: 80, lineHeight: 1.1, maxWidth: 1360,
          textShadow: `4px 4px 0px ${chapter.accent}55`}}>
          {lines.map((line, i) => (
            <div key={`${line}-${i}`}
              style={{
                opacity: interpolate(frame, [i * 10, 20 + i * 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
                transform: `translateX(${interpolate(frame, [i * 10, 20 + i * 10], [30, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
              }}>
              {line}
            </div>
          ))}
        </div>

        <div style={{fontFamily: CJK, fontSize: 26, maxWidth: 1140, color: 'rgba(255,255,255,0.65)',
          lineHeight: 1.6, marginTop: 22}}>
          {chapter.summary}
        </div>

        <Divider color={chapter.accent} />
      </div>

      {/* Bullet tiles */}
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18}}>
        {chapter.bullets.map((bullet, i) => (
          <div
            key={`${bullet}-${i}`}
            style={{
              ...px(chapter.accent),
              padding: '22px 24px',
              minHeight: 140,
              display: 'flex',
              alignItems: 'flex-end',
            }}
          >
            <div style={{fontFamily: CJK, fontSize: 30, lineHeight: 1.35}}>{bullet}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── Router ────────────────────────────────────────────────────────
export const renderSceneByVariant = ({chapter, title, subtitle}: SceneProps) => {
  switch (chapter.variant) {
    case 'hero':
      return <HeroScene chapter={chapter} title={title} subtitle={subtitle} />;
    case 'insight':
      return <InsightScene chapter={chapter} title={title} subtitle={subtitle} />;
    case 'flow':
      return <FlowScene chapter={chapter} title={title} subtitle={subtitle} />;
    case 'matrix':
      return <MatrixScene chapter={chapter} title={title} subtitle={subtitle} />;
    case 'pipeline':
      return <PipelineScene chapter={chapter} title={title} subtitle={subtitle} />;
    case 'closing':
    default:
      return <ClosingScene chapter={chapter} title={title} subtitle={subtitle} />;
  }
};
