import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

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

const chineseFont = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif';
const englishFont = '"Avenir Next Condensed", "DIN Alternate", "Helvetica Neue", sans-serif';

const panelStyle = (accent: string) => ({
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.12)',
  boxShadow: `0 20px 60px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.05), 0 0 0 1px ${accent}22`,
  backdropFilter: 'blur(18px)',
  borderRadius: 32,
});

const SceneShell: React.FC<{
  chapter: Chapter;
  children: React.ReactNode;
}> = ({chapter, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const entrance = spring({
    frame,
    fps,
    config: {damping: 18, mass: 0.9},
  });
  const opacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        padding: '150px 120px 190px',
        opacity,
        transform: `translateY(${interpolate(entrance, [0, 1], [36, 0])}px)`,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          marginBottom: 34,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
          <div
            style={{
              fontFamily: englishFont,
              fontSize: 92,
              fontWeight: 800,
              color: chapter.accent,
              letterSpacing: 2,
            }}
          >
            {chapter.index}
          </div>
          <div
            style={{
              fontFamily: chineseFont,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 5,
              color: 'rgba(255,255,255,0.62)',
              textTransform: 'uppercase',
            }}
          >
            {chapter.kicker}
          </div>
        </div>

        <div
          style={{
            fontFamily: chineseFont,
            fontSize: 74,
            fontWeight: 800,
            maxWidth: 1180,
            lineHeight: 1.1,
          }}
        >
          {chapter.title}
        </div>

        <div
          style={{
            fontFamily: chineseFont,
            fontSize: 28,
            fontWeight: 500,
            lineHeight: 1.55,
            color: 'rgba(255,255,255,0.76)',
            maxWidth: 1180,
          }}
        >
          {chapter.summary}
        </div>
      </div>

      {children}
    </AbsoluteFill>
  );
};

const HeroScene: React.FC<SceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const reveal = spring({frame, fps, config: {damping: 20}});
  const cards: Card[] =
    chapter.cards ?? chapter.bullets.map((bullet) => ({title: '要点', value: bullet}));

  return (
    <AbsoluteFill style={{padding: '140px 120px 180px'}}>
      <div
        style={{
          maxWidth: 1280,
          fontFamily: chineseFont,
          fontSize: 104,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: 1,
          transform: `translateY(${interpolate(reveal, [0, 1], [50, 0])}px)`,
        }}
      >
        {title}
      </div>
      <div
        style={{
          marginTop: 24,
          fontFamily: chineseFont,
          fontSize: 34,
          color: 'rgba(255,255,255,0.74)',
          maxWidth: 1120,
          lineHeight: 1.5,
        }}
      >
        {subtitle}
      </div>
      <div
        style={{
          marginTop: 34,
          fontFamily: chineseFont,
          fontSize: 32,
          color: chapter.accent,
          fontWeight: 700,
          maxWidth: 1100,
        }}
      >
        {chapter.summary}
      </div>
      <div
        style={{
          marginTop: 54,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 26,
        }}
      >
        {cards.slice(0, 3).map((card, index) => (
          <div
            key={`${card.title}-${card.value}`}
            style={{
              ...panelStyle(chapter.accent),
              padding: 32,
              transform: `translateY(${interpolate(frame, [index * 7, 24 + index * 7], [30, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })}px)`,
              opacity: interpolate(frame, [index * 7, 14 + index * 7], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <div style={{fontSize: 18, letterSpacing: 3, color: 'rgba(255,255,255,0.54)'}}>
              {card.title}
            </div>
            <div
              style={{
                marginTop: 18,
                fontSize: 58,
                lineHeight: 1.1,
                fontFamily: englishFont,
                fontWeight: 800,
                color: chapter.accent,
              }}
            >
              {card.value}
            </div>
            {card.detail ? (
              <div style={{marginTop: 18, fontFamily: chineseFont, fontSize: 26, lineHeight: 1.45}}>
                {card.detail}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const InsightScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const stats = chapter.stats ?? [];

  return (
    <SceneShell chapter={chapter}>
      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, flex: 1}}>
        <div style={{display: 'grid', gap: 20}}>
          {stats.map((stat, index) => (
            <div
              key={`${stat.label}-${stat.value}`}
              style={{
                ...panelStyle(chapter.accent),
                padding: 28,
                opacity: interpolate(frame, [index * 8, 16 + index * 8], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
                transform: `translateX(${interpolate(frame, [index * 8, 18 + index * 8], [40, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })}px)`,
              }}
            >
              <div style={{fontSize: 18, color: 'rgba(255,255,255,0.56)', letterSpacing: 3}}>
                {stat.label}
              </div>
              <div
                style={{
                  marginTop: 18,
                  fontSize: 52,
                  lineHeight: 1.1,
                  fontWeight: 800,
                  color: chapter.accent,
                  fontFamily: englishFont,
                }}
              >
                {stat.value}
              </div>
              {stat.detail ? (
                <div style={{marginTop: 14, fontSize: 24, lineHeight: 1.5, color: 'rgba(255,255,255,0.72)'}}>
                  {stat.detail}
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div style={{display: 'grid', gap: 20}}>
          {chapter.bullets.map((bullet, index) => (
            <div
              key={bullet}
              style={{
                ...panelStyle(chapter.accent),
                padding: 28,
                display: 'grid',
                gridTemplateColumns: '72px 1fr',
                gap: 20,
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  display: 'grid',
                  placeItems: 'center',
                  color: chapter.accent,
                  background: `${chapter.accent}22`,
                  fontWeight: 800,
                  fontSize: 24,
                }}
              >
                {index + 1}
              </div>
              <div style={{fontSize: 30, lineHeight: 1.45}}>{bullet}</div>
            </div>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

const FlowScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const steps = chapter.steps ?? [];

  return (
    <SceneShell chapter={chapter}>
      <div style={{display: 'grid', gap: 24, flex: 1}}>
        {steps.map((step, index) => (
          <div
            key={step.title}
            style={{
              ...panelStyle(chapter.accent),
              padding: 30,
              display: 'grid',
              gridTemplateColumns: '120px 1fr',
              gap: 26,
              alignItems: 'center',
              transform: `translateY(${interpolate(frame, [index * 8, 20 + index * 8], [30, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })}px)`,
              opacity: interpolate(frame, [index * 8, 14 + index * 8], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <div
              style={{
                width: 92,
                height: 92,
                borderRadius: 24,
                background: `${chapter.accent}22`,
                border: `1px solid ${chapter.accent}55`,
                display: 'grid',
                placeItems: 'center',
                fontSize: 34,
                fontWeight: 800,
                color: chapter.accent,
                fontFamily: englishFont,
              }}
            >
              0{index + 1}
            </div>
            <div>
              <div style={{fontSize: 38, fontWeight: 800, color: chapter.accent}}>{step.title}</div>
              <div style={{marginTop: 12, fontSize: 28, lineHeight: 1.5, color: 'rgba(255,255,255,0.78)'}}>
                {step.detail}
              </div>
            </div>
          </div>
        ))}
      </div>
    </SceneShell>
  );
};

const MatrixScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const panels = chapter.panels ?? [];

  return (
    <SceneShell chapter={chapter}>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, flex: 1}}>
        {panels.map((panel, index) => (
          <div
            key={panel.title}
            style={{
              ...panelStyle(chapter.accent),
              padding: 28,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: 420,
              transform: `translateY(${interpolate(frame, [index * 6, 18 + index * 6], [36, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })}px)`,
            }}
          >
            <div>
              <div style={{fontSize: 20, color: chapter.accent, letterSpacing: 3}}>关键面向</div>
              <div style={{marginTop: 16, fontSize: 48, fontWeight: 800}}>{panel.title}</div>
              <div style={{marginTop: 18, fontSize: 28, lineHeight: 1.55, color: 'rgba(255,255,255,0.78)'}}>
                {panel.body}
              </div>
            </div>
            {panel.footer ? (
              <div
                style={{
                  paddingTop: 22,
                  borderTop: '1px solid rgba(255,255,255,0.12)',
                  fontSize: 24,
                  color: 'rgba(255,255,255,0.72)',
                }}
              >
                {panel.footer}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </SceneShell>
  );
};

const PipelineScene: React.FC<SceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const steps = chapter.steps ?? [];

  return (
    <SceneShell chapter={chapter}>
      <div style={{...panelStyle(chapter.accent), padding: 32, flex: 1}}>
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${steps.length}, 1fr)`, gap: 18}}>
          {steps.map((step, index) => (
            <div key={step.title} style={{display: 'flex', alignItems: 'center', gap: 14}}>
              <div
                style={{
                  width: 220,
                  minHeight: 230,
                  borderRadius: 28,
                  padding: 22,
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  transform: `translateY(${interpolate(frame, [index * 6, 18 + index * 6], [34, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })}px)`,
                  opacity: interpolate(frame, [index * 6, 14 + index * 6], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                }}
              >
                <div style={{fontFamily: englishFont, fontSize: 18, color: chapter.accent}}>
                  0{index + 1}
                </div>
                <div style={{marginTop: 10, fontSize: 34, fontWeight: 800}}>{step.title}</div>
                <div style={{marginTop: 18, fontSize: 24, lineHeight: 1.45, color: 'rgba(255,255,255,0.7)'}}>
                  {step.detail}
                </div>
              </div>
              {index < steps.length - 1 ? (
                <div
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${chapter.accent}, rgba(255,255,255,0.18))`,
                  }}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

const ClosingScene: React.FC<SceneProps> = ({chapter}) => {
  const lines = chapter.closingLines ?? [chapter.title];

  return (
    <AbsoluteFill
      style={{
        padding: '160px 120px 220px',
        justifyContent: 'space-between',
      }}
    >
      <div>
        <div
          style={{
            fontSize: 22,
            letterSpacing: 4,
            color: chapter.accent,
            fontWeight: 700,
          }}
        >
          ACTION NOW
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 88,
            maxWidth: 1360,
            fontWeight: 900,
            lineHeight: 1.04,
            fontFamily: chineseFont,
          }}
        >
          {lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 30,
            maxWidth: 1140,
            color: 'rgba(255,255,255,0.78)',
            lineHeight: 1.55,
          }}
        >
          {chapter.summary}
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24}}>
        {chapter.bullets.map((bullet) => (
          <div
            key={bullet}
            style={{
              ...panelStyle(chapter.accent),
              padding: 28,
              minHeight: 160,
              display: 'flex',
              alignItems: 'flex-end',
              fontSize: 38,
              lineHeight: 1.3,
              fontWeight: 800,
            }}
          >
            {bullet}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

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
