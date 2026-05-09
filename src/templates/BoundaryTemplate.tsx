import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {TemplateSceneProps} from './index';

const BG = '#0A0F14';
const INK = '#F4F7F8';
const MUTED = 'rgba(244,247,248,0.66)';
const DIM = 'rgba(244,247,248,0.36)';
const PANEL = 'rgba(15,23,29,0.88)';
const LINE = 'rgba(244,247,248,0.13)';
const CYAN = '#38D5E8';
const GREEN = '#59D98E';
const AMBER = '#F4C542';
const RED = '#F05D6A';
const BLUE = '#6CA8FF';
const LILAC = '#B497FF';
const SANS = `"Noto Sans SC", "PingFang SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
const MONO = `"SF Mono", "Fira Code", "Courier New", monospace`;

type ItemAnim = {entry: number; active: number; past: boolean};
type CardLike = {title: string; value: string; detail?: string};

const normalize = (text?: string | null) =>
  (text ?? '').toLowerCase().replace(/[\s"'`~!@#$%^&*()_\-+=[\]{}|\\;:,.<>/?，。：；、！""''（）【】《》]/g, '');

const score = (phrase: string, caption: string) => {
  const p = normalize(phrase);
  const c = normalize(caption);
  if (!p || !c) return 0;
  if (c.includes(p)) return p.length * 8;
  let total = 0;
  for (let i = 0; i < p.length - 1; i += 1) {
    if (c.includes(p.slice(i, i + 2))) total += 2;
  }
  return total;
};

const activeFromCaption = (texts: string[], caption: string | null, hint?: string) => {
  if (!caption) return -1;
  if (hint) {
    const h = normalize(hint);
    const index = texts.findIndex((text) => {
      const t = normalize(text);
      return t.includes(h) || h.includes(t);
    });
    if (index >= 0) return index;
  }
  const scores = texts.map((text) => score(text, caption));
  const max = Math.max(...scores);
  if (max < 8) return -1;
  if (scores.filter((item) => item >= max * 0.8 && item > 0).length > 1) return -1;
  return scores.indexOf(max);
};

const useSpotlight = (
  count: number,
  captionSync: TemplateSceneProps['captionSync'],
  texts: string[],
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (count <= 0) return {activeIndex: -1, items: [] as ItemAnim[]};
  const matched = activeFromCaption(texts, captionSync.currentCaptionText, captionSync.matchHint);
  const fallback = Math.min(Math.floor(captionSync.focusProgress * count), count - 1);
  const activeIndex = matched >= 0 ? matched : fallback;
  return {
    activeIndex,
    items: Array.from({length: count}, (_, index) => {
      const entry = spring({frame: frame - index * 5, fps, config: {damping: 22, stiffness: 110}});
      const active = index === activeIndex
        ? spring({frame: frame - 4, fps, config: {damping: 18, stiffness: 100}})
        : 0;
      return {entry, active, past: index < activeIndex};
    }),
  };
};

const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 62) * 20;
  return (
    <AbsoluteFill style={{background: BG, color: INK, fontFamily: SANS, overflow: 'hidden'}}>
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(circle at 18% 18%, rgba(56,213,232,0.22), transparent 28%),
          radial-gradient(circle at 78% 22%, rgba(244,197,66,0.14), transparent 25%),
          radial-gradient(circle at 62% 82%, rgba(180,151,255,0.18), transparent 31%),
          linear-gradient(135deg, #0A0F14 0%, #111820 52%, #090D12 100%)`,
      }} />
      <div style={{
        position: 'absolute',
        inset: -100,
        backgroundImage: `linear-gradient(rgba(244,247,248,0.06) 1px, transparent 1px),
          linear-gradient(90deg, rgba(244,247,248,0.06) 1px, transparent 1px)`,
        backgroundSize: '76px 76px',
        transform: `translate3d(${drift}px, 0, 0) rotate(-1deg)`,
        opacity: 0.16,
      }} />
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 8,
        background: `linear-gradient(90deg, ${GREEN}, ${CYAN}, ${AMBER}, ${RED}, ${LILAC})`,
      }} />
    </AbsoluteFill>
  );
};

const Shell: React.FC<{children: React.ReactNode; active?: number; tone?: string; style?: React.CSSProperties}> = ({
  children,
  active = 0,
  tone = CYAN,
  style,
}) => (
  <div style={{
    background: active > 0 ? `linear-gradient(180deg, ${tone}17, ${PANEL})` : PANEL,
    border: `1px solid ${active > 0 ? `${tone}8A` : LINE}`,
    borderRadius: 10,
    boxShadow: active > 0 ? `0 0 ${20 + active * 30}px ${tone}25` : '0 18px 44px rgba(0,0,0,0.26)',
    transform: `scale(${1 + active * 0.012})`,
    ...style,
  }}>
    {children}
  </div>
);

const Header: React.FC<{chapter: TemplateSceneProps['chapter']}> = ({chapter}) => (
  <div style={{display: 'flex', justifyContent: 'space-between', gap: 42, marginBottom: 28}}>
    <div>
      <div style={{fontFamily: MONO, fontSize: 15, color: CYAN, marginBottom: 12}}>
        {chapter.index} / {chapter.kicker}
      </div>
      <div style={{fontSize: 58, lineHeight: 1.08, fontWeight: 860}}>{chapter.title}</div>
    </div>
    <div style={{fontSize: 22, lineHeight: 1.55, color: MUTED, maxWidth: 660, paddingTop: 34}}>
      {chapter.summary}
    </div>
  </div>
);

const ZoneBadge: React.FC<{label: string; tone: string}> = ({label, tone}) => (
  <div style={{
    fontFamily: MONO,
    fontSize: 14,
    color: tone,
    border: `1px solid ${tone}66`,
    background: `${tone}16`,
    borderRadius: 7,
    padding: '8px 12px',
  }}>
    {label}
  </div>
);

const Radar: React.FC<{labels: string[]; activeIndex?: number}> = ({labels, activeIndex = 0}) => {
  const frame = useCurrentFrame();
  const size = 430;
  const center = size / 2;
  const rings = [70, 125, 180];
  const sweep = (frame * 1.6) % 360;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {rings.map((radius) => (
        <circle key={radius} cx={center} cy={center} r={radius} fill="none" stroke="rgba(244,247,248,0.14)" strokeWidth="1.5" />
      ))}
      {[0, 45, 90, 135].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={center - Math.cos(rad) * 190}
            y1={center - Math.sin(rad) * 190}
            x2={center + Math.cos(rad) * 190}
            y2={center + Math.sin(rad) * 190}
            stroke="rgba(244,247,248,0.12)"
          />
        );
      })}
      <path
        d={`M ${center} ${center} L ${center + Math.cos((sweep * Math.PI) / 180) * 190} ${center + Math.sin((sweep * Math.PI) / 180) * 190}`}
        stroke={CYAN}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.9"
      />
      {labels.slice(0, 6).map((label, index) => {
        const angle = (-90 + index * 60) * Math.PI / 180;
        const radius = 138 + (index % 2) * 32;
        const x = center + Math.cos(angle) * radius;
        const y = center + Math.sin(angle) * radius;
        const active = index === activeIndex;
        const tone = index < 2 ? GREEN : index < 4 ? AMBER : RED;
        return (
          <g key={label}>
            <circle cx={x} cy={y} r={active ? 12 : 8} fill={tone} opacity={active ? 1 : 0.68} />
            <text x={x} y={y + 32} fill={active ? INK : MUTED} textAnchor="middle" fontSize="15" fontFamily={SANS} fontWeight={active ? 800 : 500}>
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const HeroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, captionSync}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cards: CardLike[] = chapter.cards ?? chapter.bullets.map((value, index) => ({title: `ZONE ${index + 1}`, value}));
  const spotlight = useSpotlight(cards.length, captionSync, cards.map((card) => `${card.title} ${card.value} ${card.detail ?? ''}`));
  const pop = spring({frame, fps, config: {damping: 20, stiffness: 80}});
  const tones = [GREEN, AMBER, RED];
  return (
    <AbsoluteFill style={{color: INK, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '86px 116px 146px'}}>
        <div style={{display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 40, height: '100%'}}>
          <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
            <ZoneBadge label={chapter.kicker} tone={CYAN} />
            <div style={{
              fontSize: 74,
              lineHeight: 1.05,
              fontWeight: 900,
              marginTop: 24,
              transform: `translateY(${interpolate(pop, [0, 1], [24, 0])}px)`,
              opacity: interpolate(pop, [0, 1], [0, 1]),
            }}>
              {title}
            </div>
            <div style={{fontSize: 28, color: MUTED, lineHeight: 1.55, marginTop: 24}}>
              {subtitle}
            </div>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 38}}>
              {cards.slice(0, 3).map((card, index) => {
                const active = spotlight.items[index]?.active ?? 0;
                const tone = tones[index];
                return (
                  <Shell key={card.title} active={active} tone={tone} style={{padding: 22, minHeight: 164}}>
                    <div style={{fontFamily: MONO, fontSize: 13, color: tone, marginBottom: 14}}>{card.title}</div>
                    <div style={{fontSize: 30, fontWeight: 850, lineHeight: 1.18}}>{card.value}</div>
                    <div style={{fontSize: 17, lineHeight: 1.48, color: MUTED, marginTop: 10}}>{card.detail}</div>
                  </Shell>
                );
              })}
            </div>
          </div>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <Shell style={{padding: 36}}>
              <Radar labels={chapter.bullets} activeIndex={spotlight.activeIndex} />
            </Shell>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ZoneScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const cards: CardLike[] = chapter.cards ?? chapter.bullets.map((value, index) => ({title: `任务 ${index + 1}`, value}));
  const spotlight = useSpotlight(cards.length, captionSync, cards.map((card) => `${card.title} ${card.value} ${card.detail ?? ''}`));
  const tones = [GREEN, CYAN, BLUE, AMBER, RED, LILAC];
  return (
    <AbsoluteFill style={{color: INK, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 112px 146px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: cards.length > 4 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: 18}}>
          {cards.slice(0, 6).map((card, index) => {
            const active = spotlight.items[index]?.active ?? 0;
            const tone = tones[index % tones.length];
            return (
              <Shell key={card.title} active={active} tone={tone} style={{padding: 24, minHeight: 204}}>
                <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 16}}>
                  <div style={{fontFamily: MONO, fontSize: 14, color: tone}}>{card.title}</div>
                  <div style={{fontFamily: MONO, fontSize: 13, color: DIM}}>B{String(index + 1).padStart(2, '0')}</div>
                </div>
                <div style={{fontSize: 31, lineHeight: 1.18, fontWeight: 850}}>{card.value}</div>
                <div style={{fontSize: 18, lineHeight: 1.55, color: MUTED, marginTop: 12}}>{card.detail}</div>
              </Shell>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const LanesScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const panels = chapter.panels ?? [];
  const spotlight = useSpotlight(panels.length, captionSync, panels.map((panel) => `${panel.title} ${panel.body}`));
  const tones = [GREEN, AMBER, RED];
  return (
    <AbsoluteFill style={{color: INK, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 108px 146px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, height: 560}}>
          {panels.slice(0, 3).map((panel, index) => {
            const tone = tones[index];
            const active = spotlight.items[index]?.active ?? 0;
            return (
              <Shell key={panel.title} active={active} tone={tone} style={{padding: 28, display: 'flex', flexDirection: 'column'}}>
                <ZoneBadge label={panel.footer ?? `LANE ${index + 1}`} tone={tone} />
                <div style={{fontSize: 42, lineHeight: 1.1, fontWeight: 900, marginTop: 28}}>{panel.title}</div>
                <div style={{fontSize: 21, lineHeight: 1.58, color: MUTED, marginTop: 22, flex: 1}}>{panel.body}</div>
                <div style={{height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.08)', overflow: 'hidden'}}>
                  <div style={{height: '100%', width: `${index === 0 ? 92 : index === 1 ? 58 : 24}%`, background: tone}} />
                </div>
              </Shell>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const PipelineScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const steps = chapter.steps ?? chapter.bullets.map((bullet, index) => ({title: `Step ${index + 1}`, detail: bullet}));
  const visible = steps.slice(0, 5);
  const spotlight = useSpotlight(visible.length, captionSync, visible.map((step) => `${step.title} ${step.detail}`));
  const tones = [CYAN, BLUE, AMBER, GREEN, LILAC];
  return (
    <AbsoluteFill style={{color: INK, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 90px 146px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${visible.length}, 1fr)`, gap: 14, height: 552}}>
          {visible.map((step, index) => {
            const tone = tones[index % tones.length];
            const active = spotlight.items[index]?.active ?? 0;
            return (
              <Shell key={step.title} active={active} tone={tone} style={{padding: 22, display: 'flex', flexDirection: 'column'}}>
                <div style={{fontFamily: MONO, fontSize: 14, color: tone, marginBottom: 16}}>HANDOFF {String(index + 1).padStart(2, '0')}</div>
                <div style={{height: 2, background: tone, marginBottom: 20, opacity: 0.8}} />
                <div style={{fontSize: 28, fontWeight: 850, lineHeight: 1.18, marginBottom: 14}}>{step.title}</div>
                <div style={{fontSize: 18, lineHeight: 1.56, color: MUTED, flex: 1}}>{step.detail}</div>
                <div style={{fontFamily: MONO, fontSize: 13, color: active > 0 ? GREEN : DIM}}>
                  {active > 0 || spotlight.items[index]?.past ? 'CHECKED' : 'PENDING'}
                </div>
              </Shell>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ClosingScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: frame - 4, fps, config: {damping: 20, stiffness: 90}});
  const lines = chapter.closingLines ?? chapter.bullets;
  return (
    <AbsoluteFill style={{color: INK, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 170px 88px'}}>
        <div style={{textAlign: 'center', transform: `scale(${interpolate(pop, [0, 1], [0.94, 1])})`, opacity: interpolate(pop, [0, 1], [0, 1])}}>
          <ZoneBadge label={chapter.kicker} tone={GREEN} />
          <div style={{fontSize: 76, lineHeight: 1.08, fontWeight: 900, marginTop: 26}}>{title}</div>
          <div style={{fontSize: 28, lineHeight: 1.55, color: MUTED, marginTop: 18}}>{subtitle}</div>
          <div style={{display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap', marginTop: 42}}>
            {lines.slice(0, 3).map((line, index) => (
              <Shell key={line} tone={[GREEN, AMBER, RED][index]} style={{padding: '18px 24px'}}>
                <div style={{fontSize: 24, fontWeight: 750}}>{line}</div>
              </Shell>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const BoundaryTemplate: React.FC<TemplateSceneProps> = (props) => {
  switch (props.chapter.variant) {
    case 'hero':
      return <HeroScene {...props} />;
    case 'zones':
    case 'matrix':
    case 'list':
      return <ZoneScene {...props} />;
    case 'lanes':
    case 'compare':
      return <LanesScene {...props} />;
    case 'pipeline':
    case 'flow':
      return <PipelineScene {...props} />;
    case 'closing':
    case 'outro':
      return <ClosingScene {...props} />;
    default:
      return <ZoneScene {...props} />;
  }
};
