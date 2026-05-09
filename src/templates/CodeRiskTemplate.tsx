import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {TemplateSceneProps} from './index';

const BG = '#090D10';
const PANEL = 'rgba(15, 20, 24, 0.88)';
const PANEL_2 = 'rgba(24, 30, 34, 0.82)';
const CYAN = '#39D0D8';
const GREEN = '#4ADE80';
const AMBER = '#F4B942';
const RED = '#F35D6A';
const VIOLET = '#A78BFA';
const TEXT = '#F2F7F8';
const MUTED = 'rgba(242, 247, 248, 0.64)';
const DIM = 'rgba(242, 247, 248, 0.36)';
const LINE = 'rgba(242, 247, 248, 0.12)';
const SANS = `"Noto Sans SC", "PingFang SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
const MONO = `"SF Mono", "Fira Code", "Courier New", monospace`;

type SpotlightItem = {entry: number; active: number; past: boolean};
type RiskCardData = {title: string; value: string; detail?: string};

const normalizeText = (text?: string | null) =>
  (text ?? '').toLowerCase().replace(/[\s"'`~!@#$%^&*()_\-+=[\]{}|\\;:,.<>/?，。：；、！""''（）【】《》]/g, '');

const scoreText = (phrase: string, captionText: string): number => {
  const phraseNorm = normalizeText(phrase);
  const captionNorm = normalizeText(captionText);
  if (!phraseNorm || !captionNorm) return 0;
  if (captionNorm.includes(phraseNorm)) return phraseNorm.length * 8;
  let score = 0;
  for (let index = 0; index < phraseNorm.length - 1; index += 1) {
    if (captionNorm.includes(phraseNorm.slice(index, index + 2))) score += 2;
  }
  return score;
};

const resolveActiveIndex = (
  texts: string[],
  captionText: string | null,
  matchHint?: string,
) => {
  if (!captionText) return -1;
  if (matchHint) {
    const hint = normalizeText(matchHint);
    const match = texts.findIndex((text) => {
      const normalized = normalizeText(text);
      return normalized.includes(hint) || hint.includes(normalized);
    });
    if (match >= 0) return match;
  }
  const scores = texts.map((text) => scoreText(text, captionText));
  const max = Math.max(...scores);
  if (max < 8) return -1;
  if (scores.filter((score) => score >= max * 0.8 && score > 0).length > 1) return -1;
  return scores.indexOf(max);
};

const useSpotlight = (
  count: number,
  captionSync: TemplateSceneProps['captionSync'],
  texts: string[],
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (count <= 0) return {activeIndex: -1, items: [] as SpotlightItem[]};
  const matched = resolveActiveIndex(texts, captionSync.currentCaptionText, captionSync.matchHint);
  const fallback = Math.min(Math.floor(captionSync.focusProgress * count), count - 1);
  const activeIndex = matched >= 0 ? matched : fallback;
  return {
    activeIndex,
    items: Array.from({length: count}, (_, index) => {
      const entry = spring({frame: frame - index * 5, fps, config: {damping: 22, stiffness: 115}});
      const active = index === activeIndex
        ? spring({frame: frame - 6, fps, config: {damping: 18, stiffness: 95}})
        : 0;
      return {entry, active, past: index < activeIndex};
    }),
  };
};

const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 55) * 18;
  return (
    <AbsoluteFill style={{background: BG, color: TEXT, fontFamily: SANS, overflow: 'hidden'}}>
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(circle at 16% 18%, rgba(57,208,216,0.22), transparent 28%),
          radial-gradient(circle at 84% 20%, rgba(167,139,250,0.16), transparent 24%),
          radial-gradient(circle at 70% 78%, rgba(244,185,66,0.14), transparent 30%),
          linear-gradient(135deg, #090D10 0%, #11181C 48%, #0A0D12 100%)`,
      }} />
      <div style={{
        position: 'absolute',
        inset: -80,
        backgroundImage: `linear-gradient(rgba(242,247,248,0.055) 1px, transparent 1px),
          linear-gradient(90deg, rgba(242,247,248,0.055) 1px, transparent 1px)`,
        backgroundSize: '72px 72px',
        transform: `translate3d(${drift}px, 0, 0)`,
        opacity: 0.18,
      }} />
      <div style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: 8,
        background: `linear-gradient(90deg, ${CYAN}, ${AMBER}, ${RED}, ${VIOLET})`,
        opacity: 0.72,
      }} />
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 50%, transparent 50%)',
        backgroundSize: '100% 6px',
        opacity: 0.12,
      }} />
    </AbsoluteFill>
  );
};

const Header: React.FC<{chapter: TemplateSceneProps['chapter']}> = ({chapter}) => (
  <div style={{display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 40, marginBottom: 28}}>
    <div>
      <div style={{fontFamily: MONO, fontSize: 16, color: CYAN, marginBottom: 12}}>
        {chapter.index} / {chapter.kicker}
      </div>
      <div style={{fontSize: 58, fontWeight: 850, lineHeight: 1.08, letterSpacing: 0}}>
        {chapter.title}
      </div>
    </div>
    <div style={{maxWidth: 640, color: MUTED, fontSize: 22, lineHeight: 1.55, paddingTop: 34}}>
      {chapter.summary}
    </div>
  </div>
);

const StatusPill: React.FC<{label: string; color?: string}> = ({label, color = CYAN}) => (
  <div style={{
    fontFamily: MONO,
    fontSize: 14,
    color,
    border: `1px solid ${color}66`,
    background: `${color}14`,
    padding: '8px 12px',
    borderRadius: 6,
  }}>
    {label}
  </div>
);

const PanelShell: React.FC<{
  children: React.ReactNode;
  active?: number;
  tone?: string;
  style?: React.CSSProperties;
}> = ({children, active = 0, tone = CYAN, style}) => (
  <div style={{
    background: active > 0 ? `linear-gradient(180deg, ${tone}18, ${PANEL})` : PANEL,
    border: `1px solid ${active > 0 ? `${tone}88` : LINE}`,
    borderRadius: 8,
    boxShadow: active > 0 ? `0 0 ${18 + active * 28}px ${tone}24` : '0 18px 48px rgba(0,0,0,0.26)',
    transform: `scale(${1 + active * 0.015})`,
    ...style,
  }}>
    {children}
  </div>
);

const CodeWindow: React.FC<{lines: string[]; title?: string}> = ({lines, title = 'risk-review.ts'}) => {
  const frame = useCurrentFrame();
  return (
    <PanelShell style={{overflow: 'hidden'}}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        height: 44,
        padding: '0 18px',
        background: 'rgba(255,255,255,0.06)',
        borderBottom: `1px solid ${LINE}`,
      }}>
        {[RED, AMBER, GREEN].map((color) => <div key={color} style={{width: 11, height: 11, borderRadius: 6, background: color}} />)}
        <div style={{fontFamily: MONO, fontSize: 14, color: MUTED, marginLeft: 8}}>{title}</div>
      </div>
      <div style={{fontFamily: MONO, fontSize: 21, lineHeight: 1.7, padding: '22px 26px'}}>
        {lines.map((line, index) => (
          <div key={index} style={{
            display: 'grid',
            gridTemplateColumns: '42px 1fr',
            color: index % 4 === 1 ? AMBER : index % 4 === 2 ? CYAN : index % 4 === 3 ? RED : TEXT,
            opacity: interpolate(frame - index * 4, [0, 16], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          }}>
            <span style={{color: DIM}}>{String(index + 1).padStart(2, '0')}</span>
            <span>{line}</span>
          </div>
        ))}
      </div>
    </PanelShell>
  );
};

const RiskCard: React.FC<{
  title: string;
  value: string;
  detail?: string;
  index: number;
  item?: SpotlightItem;
  tone?: string;
}> = ({title, value, detail, index, item, tone = CYAN}) => {
  const entry = item?.entry ?? 1;
  const active = item?.active ?? 0;
  return (
    <div style={{
      opacity: interpolate(entry, [0, 1], [0, 1]),
      transform: `translateY(${interpolate(entry, [0, 1], [22, 0])}px)`,
    }}>
      <PanelShell active={active} tone={tone} style={{height: '100%', padding: 24}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18}}>
          <div style={{fontFamily: MONO, fontSize: 13, color: tone}}>{title}</div>
          <div style={{fontFamily: MONO, fontSize: 13, color: DIM}}>R{String(index + 1).padStart(2, '0')}</div>
        </div>
        <div style={{fontSize: 33, fontWeight: 800, lineHeight: 1.18, color: active > 0 ? TEXT : 'rgba(242,247,248,0.78)'}}>
          {value}
        </div>
        {detail ? <div style={{fontSize: 18, lineHeight: 1.55, color: MUTED, marginTop: 12}}>{detail}</div> : null}
      </PanelShell>
    </div>
  );
};

const HeroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, captionSync}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cards: RiskCardData[] = chapter.cards ?? chapter.bullets.map((value, index) => ({title: `RISK ${index + 1}`, value}));
  const spotlight = useSpotlight(cards.length, captionSync, cards.map((card) => `${card.title} ${card.value} ${card.detail ?? ''}`));
  const hero = spring({frame, fps, config: {damping: 20, stiffness: 80}});
  return (
    <AbsoluteFill style={{color: TEXT, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '86px 118px 148px'}}>
        <div style={{display: 'grid', gridTemplateColumns: '1.05fr 0.95fr', gap: 34, height: '100%'}}>
          <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
            <StatusPill label={chapter.kicker} />
            <div style={{
              fontSize: 72,
              lineHeight: 1.02,
              fontWeight: 900,
              marginTop: 24,
              letterSpacing: 0,
              transform: `translateY(${interpolate(hero, [0, 1], [28, 0])}px)`,
              opacity: interpolate(hero, [0, 1], [0, 1]),
            }}>
              {title}
            </div>
            <div style={{fontSize: 27, lineHeight: 1.55, color: MUTED, marginTop: 28, maxWidth: 820}}>
              {subtitle}
            </div>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 38}}>
              {cards.slice(0, 3).map((card, index) => (
                <RiskCard
                  key={card.title}
                  title={card.title}
                  value={card.value}
                  detail={card.detail}
                  index={index}
                  item={spotlight.items[index]}
                  tone={index === 0 ? CYAN : index === 1 ? RED : AMBER}
                />
              ))}
            </div>
          </div>
          <div style={{display: 'flex', alignItems: 'center'}}>
            <CodeWindow
              title="ai-output.audit.ts"
              lines={[
                'const output = await assistant.generate();',
                'assert(hasTests(output), "quality gate");',
                'scan.secrets(output); scan.sast(output);',
                'license.checkSimilarity(output);',
                'human.review(intent, boundary, impact);',
                'deploy.onlyIf(gates.every(Boolean));',
              ]}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const DashboardScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const stats = chapter.stats ?? chapter.cards?.map((card) => ({label: card.title, value: card.value, detail: card.detail})) ?? [];
  const spotlight = useSpotlight(stats.length, captionSync, stats.map((stat) => `${stat.label} ${stat.value} ${stat.detail ?? ''}`));
  const tones = [CYAN, RED, AMBER, VIOLET];
  return (
    <AbsoluteFill style={{color: TEXT, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 112px 146px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 24, height: 620}}>
          <PanelShell style={{padding: 30}}>
            <div style={{fontFamily: MONO, color: MUTED, fontSize: 15, marginBottom: 22}}>RISK SIGNALS</div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
              {stats.slice(0, 4).map((stat, index) => {
                const active = spotlight.items[index]?.active ?? 0;
                const color = tones[index % tones.length];
                return (
                  <div key={stat.label} style={{opacity: active > 0 ? 1 : 0.78}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8}}>
                      <span style={{fontSize: 20, color: active > 0 ? TEXT : MUTED}}>{stat.label}</span>
                      <span style={{fontFamily: MONO, color}}>{stat.value}</span>
                    </div>
                    <div style={{height: 10, background: 'rgba(255,255,255,0.08)', borderRadius: 5, overflow: 'hidden'}}>
                      <div style={{
                        width: `${46 + index * 13 + active * 18}%`,
                        height: '100%',
                        background: `linear-gradient(90deg, ${color}, ${TEXT})`,
                      }} />
                    </div>
                    {stat.detail ? <div style={{fontSize: 15, color: MUTED, marginTop: 6}}>{stat.detail}</div> : null}
                  </div>
                );
              })}
            </div>
          </PanelShell>
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18}}>
            {(chapter.cards ?? chapter.bullets.map((value, index): RiskCardData => ({title: `CHECK ${index + 1}`, value}))).slice(0, 4).map((card, index) => (
              <RiskCard
                key={card.title}
                title={card.title}
                value={card.value}
                detail={card.detail}
                index={index}
                item={spotlight.items[index]}
                tone={tones[index % tones.length]}
              />
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ListScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const spotlight = useSpotlight(chapter.bullets.length, captionSync, chapter.bullets);
  return (
    <AbsoluteFill style={{color: TEXT, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 118px 146px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 26}}>
          <CodeWindow
            title={`${chapter.id}.review.ts`}
            lines={[
              'type Risk = "quality" | "security" | "license";',
              'for (const change of aiGeneratedCode) {',
              '  collectEvidence(change);',
              '  requireHumanApproval(change);',
              '}',
            ]}
          />
          <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
            {chapter.bullets.map((bullet, index) => {
              const item = spotlight.items[index];
              const active = item?.active ?? 0;
              const color = index % 3 === 0 ? CYAN : index % 3 === 1 ? AMBER : RED;
              return (
                <div key={bullet} style={{
                  opacity: interpolate(item?.entry ?? 1, [0, 1], [0, 1]),
                  transform: `translateX(${interpolate(item?.entry ?? 1, [0, 1], [22, 0])}px)`,
                }}>
                  <PanelShell active={active} tone={color} style={{padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 18}}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: MONO,
                      color,
                      background: `${color}18`,
                    }}>
                      {String(index + 1).padStart(2, '0')}
                    </div>
                    <div style={{fontSize: 25, lineHeight: 1.35, color: active > 0 ? TEXT : MUTED}}>
                      {bullet}
                    </div>
                  </PanelShell>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const PipelineScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const steps = chapter.steps ?? chapter.bullets.map((bullet, index) => ({title: `Gate ${index + 1}`, detail: bullet}));
  const visible = steps.slice(0, 5);
  const spotlight = useSpotlight(visible.length, captionSync, visible.map((step) => `${step.title} ${step.detail}`));
  const tones = [CYAN, GREEN, AMBER, RED, VIOLET];
  return (
    <AbsoluteFill style={{color: TEXT, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 94px 146px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${visible.length}, 1fr)`, gap: 14, alignItems: 'stretch', height: 560}}>
          {visible.map((step, index) => {
            const item = spotlight.items[index];
            const active = item?.active ?? 0;
            const tone = tones[index % tones.length];
            return (
              <PanelShell key={step.title} active={active} tone={tone} style={{padding: 22, display: 'flex', flexDirection: 'column'}}>
                <div style={{fontFamily: MONO, color: tone, fontSize: 14, marginBottom: 16}}>GATE {String(index + 1).padStart(2, '0')}</div>
                <div style={{height: 2, background: tone, opacity: 0.72, marginBottom: 22}} />
                <div style={{fontSize: 30, lineHeight: 1.18, fontWeight: 800, marginBottom: 16}}>{step.title}</div>
                <div style={{fontSize: 18, lineHeight: 1.55, color: MUTED, flex: 1}}>{step.detail}</div>
                <div style={{fontFamily: MONO, fontSize: 14, color: active > 0 ? GREEN : DIM}}>
                  {item?.past || active > 0 ? 'PASS WITH EVIDENCE' : 'WAITING'}
                </div>
              </PanelShell>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const MatrixScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const panels = chapter.panels ?? chapter.cards?.map((card) => ({title: card.title, body: `${card.value} ${card.detail ?? ''}`, footer: 'CHECK'})) ?? [];
  const visible = panels.slice(0, 6);
  const spotlight = useSpotlight(visible.length, captionSync, visible.map((panel) => `${panel.title} ${panel.body}`));
  const tones = [CYAN, AMBER, RED, GREEN, VIOLET, CYAN];
  return (
    <AbsoluteFill style={{color: TEXT, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 112px 146px'}}>
        <Header chapter={chapter} />
        <div style={{display: 'grid', gridTemplateColumns: visible.length > 4 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: 18}}>
          {visible.map((panel, index) => {
            const tone = tones[index % tones.length];
            const active = spotlight.items[index]?.active ?? 0;
            return (
              <PanelShell key={panel.title} active={active} tone={tone} style={{padding: 24, minHeight: 206}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18}}>
                  <div style={{fontFamily: MONO, color: tone, fontSize: 14}}>{panel.footer ?? 'AUDIT'}</div>
                  <div style={{width: 10, height: 10, borderRadius: 5, background: tone, boxShadow: `0 0 18px ${tone}`}} />
                </div>
                <div style={{fontSize: 31, fontWeight: 850, lineHeight: 1.14, marginBottom: 12}}>{panel.title}</div>
                <div style={{fontSize: 18, lineHeight: 1.55, color: MUTED}}>{panel.body}</div>
              </PanelShell>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const LedgerScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const cards: RiskCardData[] = chapter.cards ?? chapter.bullets.map((value, index) => ({title: `ITEM ${index + 1}`, value}));
  const spotlight = useSpotlight(cards.length, captionSync, cards.map((card) => `${card.title} ${card.value} ${card.detail ?? ''}`));
  return (
    <AbsoluteFill style={{color: TEXT, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, padding: '88px 118px 146px'}}>
        <Header chapter={chapter} />
        <PanelShell style={{overflow: 'hidden'}}>
          <div style={{display: 'grid', gridTemplateColumns: '1.1fr 0.8fr 1.5fr 0.6fr', padding: '16px 24px', background: 'rgba(255,255,255,0.06)', fontFamily: MONO, color: MUTED, fontSize: 14}}>
            <div>CHECKPOINT</div>
            <div>STATUS</div>
            <div>EVIDENCE</div>
            <div>OWNER</div>
          </div>
          {cards.slice(0, 6).map((card, index) => {
            const active = spotlight.items[index]?.active ?? 0;
            const tone = index % 3 === 0 ? AMBER : index % 3 === 1 ? RED : CYAN;
            return (
              <div key={card.title} style={{
                display: 'grid',
                gridTemplateColumns: '1.1fr 0.8fr 1.5fr 0.6fr',
                padding: '22px 24px',
                borderTop: `1px solid ${LINE}`,
                background: active > 0 ? `${tone}13` : 'transparent',
                fontSize: 20,
                alignItems: 'center',
              }}>
                <div style={{fontWeight: 800}}>{card.title}</div>
                <div><StatusPill label={card.value} color={tone} /></div>
                <div style={{color: MUTED, lineHeight: 1.45}}>{card.detail ?? '保留来源、扫描结果和人工评审记录'}</div>
                <div style={{fontFamily: MONO, color: active > 0 ? GREEN : DIM}}>HUMAN</div>
              </div>
            );
          })}
        </PanelShell>
      </div>
    </AbsoluteFill>
  );
};

const ClosingScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: frame - 4, fps, config: {damping: 18, stiffness: 90}});
  const lines = chapter.closingLines ?? chapter.bullets;
  return (
    <AbsoluteFill style={{color: TEXT, fontFamily: SANS}}>
      <Backdrop />
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 180px 80px'}}>
        <div style={{textAlign: 'center', transform: `scale(${interpolate(pop, [0, 1], [0.92, 1])})`, opacity: interpolate(pop, [0, 1], [0, 1])}}>
          <StatusPill label={chapter.kicker} color={GREEN} />
          <div style={{fontSize: 78, lineHeight: 1.08, fontWeight: 900, marginTop: 26}}>{title}</div>
          <div style={{fontSize: 28, lineHeight: 1.55, color: MUTED, marginTop: 18}}>{subtitle}</div>
          <div style={{display: 'flex', justifyContent: 'center', gap: 18, flexWrap: 'wrap', marginTop: 44}}>
            {lines.slice(0, 3).map((line, index) => (
              <PanelShell key={line} tone={[CYAN, AMBER, RED][index]} style={{padding: '18px 24px'}}>
                <div style={{fontSize: 24, color: TEXT}}>{line}</div>
              </PanelShell>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CodeRiskTemplate: React.FC<TemplateSceneProps> = (props) => {
  switch (props.chapter.variant) {
    case 'hero':
      return <HeroScene {...props} />;
    case 'dashboard':
    case 'insight':
    case 'spotlight':
      return <DashboardScene {...props} />;
    case 'list':
    case 'review':
      return <ListScene {...props} />;
    case 'pipeline':
    case 'flow':
      return <PipelineScene {...props} />;
    case 'matrix':
    case 'compare':
      return <MatrixScene {...props} />;
    case 'ledger':
    case 'twoUp':
      return <LedgerScene {...props} />;
    case 'closing':
    case 'outro':
      return <ClosingScene {...props} />;
    default:
      return <ListScene {...props} />;
  }
};
