import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {TemplateSceneProps} from './index';

const BG = '#081013';
const INK = '#F3FAF8';
const MUTED = 'rgba(243,250,248,0.68)';
const DIM = 'rgba(243,250,248,0.38)';
const PANEL = 'rgba(13, 28, 31, 0.88)';
const LINE = 'rgba(243,250,248,0.13)';
const TEAL = '#22C7B8';
const BLUE = '#4DA3FF';
const AMBER = '#F5B84B';
const RED = '#F05C67';
const GREEN = '#61D394';
const VIOLET = '#A891FF';
const SANS = `"Noto Sans SC", "PingFang SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
const MONO = `"SF Mono", "Fira Code", "Courier New", monospace`;

type CardLike = {title: string; value: string; detail?: string};
type Anim = {entry: number; active: number; past: boolean};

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

const resolveActive = (texts: string[], caption: string | null, hint?: string) => {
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

const useSpotlight = (count: number, captionSync: TemplateSceneProps['captionSync'], texts: string[]) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (count <= 0) return {activeIndex: -1, items: [] as Anim[]};
  const matched = resolveActive(texts, captionSync.currentCaptionText, captionSync.matchHint);
  const fallback = Math.min(Math.floor(captionSync.focusProgress * count), count - 1);
  const activeIndex = matched >= 0 ? matched : fallback;
  return {
    activeIndex,
    items: Array.from({length: count}, (_, index) => {
      const entry = spring({frame: frame - index * 4, fps, config: {damping: 22, stiffness: 115}});
      const active = index === activeIndex
        ? spring({frame: frame - 5, fps, config: {damping: 18, stiffness: 95}})
        : 0;
      return {entry, active, past: index < activeIndex};
    }),
  };
};

const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 56) * 18;
  return (
    <AbsoluteFill style={{background: BG, color: INK, fontFamily: SANS, overflow: 'hidden'}}>
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(circle at 16% 18%, rgba(34,199,184,0.24), transparent 28%),
          radial-gradient(circle at 84% 20%, rgba(240,92,103,0.16), transparent 25%),
          radial-gradient(circle at 72% 84%, rgba(245,184,75,0.15), transparent 30%),
          linear-gradient(135deg, #081013 0%, #101D22 52%, #070B10 100%)`,
      }} />
      <div style={{
        position: 'absolute',
        inset: -90,
        backgroundImage: `linear-gradient(rgba(243,250,248,0.055) 1px, transparent 1px),
          linear-gradient(90deg, rgba(243,250,248,0.055) 1px, transparent 1px)`,
        backgroundSize: '78px 78px',
        transform: `translate3d(${drift}px, 0, 0)`,
        opacity: 0.17,
      }} />
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 8, background: `linear-gradient(90deg, ${TEAL}, ${BLUE}, ${AMBER}, ${RED})`}} />
    </AbsoluteFill>
  );
};

const Shell: React.FC<{children: React.ReactNode; active?: number; tone?: string; style?: React.CSSProperties}> = ({
  children,
  active = 0,
  tone = TEAL,
  style,
}) => (
  <div style={{
    background: active > 0 ? `linear-gradient(180deg, ${tone}17, ${PANEL})` : PANEL,
    border: `1px solid ${active > 0 ? `${tone}88` : LINE}`,
    borderRadius: 9,
    boxShadow: active > 0 ? `0 0 ${18 + active * 28}px ${tone}24` : '0 18px 48px rgba(0,0,0,0.24)',
    transform: `scale(${1 + active * 0.012})`,
    ...style,
  }}>{children}</div>
);

const Header: React.FC<{chapter: TemplateSceneProps['chapter']}> = ({chapter}) => (
  <div style={{display: 'flex', justifyContent: 'space-between', gap: 42, marginBottom: 26}}>
    <div>
      <div style={{fontFamily: MONO, fontSize: 15, color: TEAL, marginBottom: 12}}>{chapter.index} / {chapter.kicker}</div>
      <div style={{fontSize: 58, lineHeight: 1.08, fontWeight: 880}}>{chapter.title}</div>
    </div>
    <div style={{fontSize: 22, lineHeight: 1.55, color: MUTED, maxWidth: 680, paddingTop: 34}}>{chapter.summary}</div>
  </div>
);

const Pill: React.FC<{text: string; tone?: string}> = ({text, tone = TEAL}) => (
  <div style={{fontFamily: MONO, fontSize: 14, color: tone, border: `1px solid ${tone}66`, background: `${tone}16`, borderRadius: 7, padding: '8px 12px'}}>
    {text}
  </div>
);

const HeroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, captionSync}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cards: CardLike[] = chapter.cards ?? chapter.bullets.map((value, index) => ({title: `A${String(index + 1).padStart(2, '0')}`, value}));
  const spotlight = useSpotlight(cards.length, captionSync, cards.map((card) => `${card.title} ${card.value} ${card.detail ?? ''}`));
  const pop = spring({frame, fps, config: {damping: 20, stiffness: 82}});
  return (
    <AbsoluteFill style={{color: INK, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '86px 112px 146px'}}>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, height: '100%'}}>
          <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
            <Pill text={chapter.kicker} />
            <div style={{fontSize: 76, lineHeight: 1.05, fontWeight: 920, marginTop: 24, transform: `translateY(${interpolate(pop, [0, 1], [24, 0])}px)`, opacity: pop}}>
              {title}
            </div>
            <div style={{fontSize: 28, color: MUTED, lineHeight: 1.55, marginTop: 24}}>{subtitle}</div>
          </div>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, alignContent: 'center'}}>
            {cards.slice(0, 4).map((card, index) => {
              const tone = [RED, AMBER, BLUE, GREEN][index % 4];
              return (
                <Shell key={card.title} active={spotlight.items[index]?.active ?? 0} tone={tone} style={{padding: 22, minHeight: 160}}>
                  <div style={{fontFamily: MONO, color: tone, fontSize: 14, marginBottom: 12}}>{card.title}</div>
                  <div style={{fontSize: 30, lineHeight: 1.16, fontWeight: 850}}>{card.value}</div>
                  <div style={{fontSize: 17, lineHeight: 1.45, color: MUTED, marginTop: 10}}>{card.detail}</div>
                </Shell>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const WallScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const cards: CardLike[] = chapter.cards ?? chapter.bullets.map((value, index) => ({title: `A${String(index + 1).padStart(2, '0')}`, value}));
  const visible = cards.slice(0, 10);
  const spotlight = useSpotlight(visible.length, captionSync, visible.map((card) => `${card.title} ${card.value} ${card.detail ?? ''}`));
  return (
    <AbsoluteFill style={{color: INK, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '72px 84px 138px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12}}>
          {visible.map((card, index) => {
            const tone = index < 3 ? RED : index < 6 ? AMBER : index < 8 ? BLUE : GREEN;
            const active = spotlight.items[index]?.active ?? 0;
            return (
              <Shell key={card.title} active={active} tone={tone} style={{padding: 17, minHeight: 150}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10}}>
                  <div style={{fontFamily: MONO, color: tone, fontSize: 13}}>{card.title}</div>
                  <div style={{width: 9, height: 9, borderRadius: 5, background: tone}} />
                </div>
                <div style={{fontSize: 23, fontWeight: 840, lineHeight: 1.18}}>{card.value}</div>
                <div style={{fontSize: 14, color: MUTED, lineHeight: 1.35, marginTop: 8}}>{card.detail}</div>
              </Shell>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const CauseScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const panels = chapter.panels ?? [];
  const spotlight = useSpotlight(panels.length, captionSync, panels.map((panel) => `${panel.title} ${panel.body}`));
  const tones = [RED, AMBER, BLUE, GREEN];
  return (
    <AbsoluteFill style={{color: INK, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 108px 146px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${Math.min(panels.length, 4)}, 1fr)`, gap: 18, height: 552}}>
          {panels.slice(0, 4).map((panel, index) => {
            const tone = tones[index % tones.length];
            const active = spotlight.items[index]?.active ?? 0;
            return (
              <Shell key={panel.title} active={active} tone={tone} style={{padding: 26, display: 'flex', flexDirection: 'column'}}>
                <Pill text={panel.footer ?? `LAYER ${index + 1}`} tone={tone} />
                <div style={{fontSize: 38, lineHeight: 1.12, fontWeight: 900, marginTop: 24}}>{panel.title}</div>
                <div style={{fontSize: 20, lineHeight: 1.58, color: MUTED, marginTop: 18, flex: 1}}>{panel.body}</div>
                <div style={{height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.08)', overflow: 'hidden'}}>
                  <div style={{height: '100%', width: `${88 - index * 12}%`, background: tone}} />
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
  const tones = [TEAL, BLUE, AMBER, RED, GREEN];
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
                <div style={{fontFamily: MONO, fontSize: 14, color: tone, marginBottom: 16}}>GATE {String(index + 1).padStart(2, '0')}</div>
                <div style={{height: 2, background: tone, marginBottom: 20, opacity: 0.82}} />
                <div style={{fontSize: 28, fontWeight: 850, lineHeight: 1.18, marginBottom: 14}}>{step.title}</div>
                <div style={{fontSize: 18, lineHeight: 1.56, color: MUTED, flex: 1}}>{step.detail}</div>
                <div style={{fontFamily: MONO, fontSize: 13, color: active > 0 || spotlight.items[index]?.past ? GREEN : DIM}}>
                  {active > 0 || spotlight.items[index]?.past ? 'CONTROLLED' : 'PENDING'}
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
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 170px 86px'}}>
        <div style={{textAlign: 'center', transform: `scale(${interpolate(pop, [0, 1], [0.94, 1])})`, opacity: pop}}>
          <Pill text={chapter.kicker} tone={GREEN} />
          <div style={{fontSize: 76, lineHeight: 1.08, fontWeight: 920, marginTop: 26}}>{title}</div>
          <div style={{fontSize: 28, lineHeight: 1.55, color: MUTED, marginTop: 18}}>{subtitle}</div>
          <div style={{display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap', marginTop: 42}}>
            {lines.slice(0, 3).map((line, index) => (
              <Shell key={line} tone={[TEAL, AMBER, RED][index]} style={{padding: '18px 24px'}}>
                <div style={{fontSize: 24, fontWeight: 760}}>{line}</div>
              </Shell>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const OwaspTemplate: React.FC<TemplateSceneProps> = (props) => {
  switch (props.chapter.variant) {
    case 'hero':
      return <HeroScene {...props} />;
    case 'wall':
    case 'matrix':
    case 'list':
      return <WallScene {...props} />;
    case 'causes':
    case 'lanes':
    case 'compare':
      return <CauseScene {...props} />;
    case 'pipeline':
    case 'flow':
      return <PipelineScene {...props} />;
    case 'closing':
    case 'outro':
      return <ClosingScene {...props} />;
    default:
      return <WallScene {...props} />;
  }
};
