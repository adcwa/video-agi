/**
 * PixelTemplate.tsx
 *
 * Dark hacker / pixel-art aesthetic — the original video style.
 * Uses pixel-grid backgrounds, monospace fonts, hard-edge panels.
 *
 * Supported variants: hero · insight · flow · matrix · pipeline · closing
 */
import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_PIXEL_CJK, FONT_PIXEL_EN} from '../fonts';
import {ChapterChrome} from '../components/ChapterChrome';
import type {TemplateSceneProps} from './index';
import type {Card, Stat, Step, Panel} from '../Video';

// ── Typography constants ──────────────────────────────────────────
const CJK = `"${FONT_PIXEL_CJK}", "Courier New", monospace`;
const EN  = `"${FONT_PIXEL_EN}", "Courier New", monospace`;

const TEXT_DIM = 'rgba(255,255,255,0.58)';
const TEXT_SUB = 'rgba(255,255,255,0.30)';

// ── Animated pixel background with CRT scanlines ──────────────────
const PixelBG: React.FC<{accent: string}> = ({accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const gridY = interpolate(frame, [0, 900], [0, -80], {extrapolateRight: 'extend'});
  const glow  = 0.20 + Math.sin(frame / (fps * 1.8)) * 0.07;
  const glow2 = 0.11 + Math.sin(frame / (fps * 2.6) + 1.2) * 0.05;
  return (
    <AbsoluteFill style={{background: '#04090f', overflow: 'hidden'}}>
      {/* Fine pixel grid 16px */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.04) 1px,transparent 1px)',
        backgroundSize: '16px 16px',
        transform: `translateY(${gridY % 16}px)`,
      }} />
      {/* Accent grid 64px */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `linear-gradient(${accent}18 1px,transparent 1px),linear-gradient(90deg,${accent}18 1px,transparent 1px)`,
        backgroundSize: '64px 64px',
        transform: `translateY(${(gridY * 0.5) % 64}px)`,
      }} />
      {/* CRT scanlines — horizontal stripes every 4px */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: 'repeating-linear-gradient(0deg,rgba(0,0,0,0.18) 0px,rgba(0,0,0,0.18) 2px,transparent 2px,transparent 4px)',
      }} />
      {/* Top-left corner glow */}
      <div style={{position: 'absolute', width: 560, height: 560, top: -160, left: -160,
        background: `radial-gradient(circle,${accent} 0%,transparent 68%)`, opacity: glow}} />
      {/* Bottom-right corner glow */}
      <div style={{position: 'absolute', width: 400, height: 400, bottom: -90, right: -70,
        background: `radial-gradient(circle,${accent} 0%,transparent 68%)`, opacity: glow2}} />
      {/* Bottom vignette */}
      <div style={{position: 'absolute', inset: 0,
        background: 'linear-gradient(to bottom,rgba(4,9,15,0.05) 0%,transparent 22%,rgba(4,9,15,0.65) 100%)'}} />
    </AbsoluteFill>
  );
};

// ── Pixel panel style helper ──────────────────────────────────────
const px = (accent: string, alpha = 0.78): React.CSSProperties => ({
  background: `rgba(4,9,15,${alpha})`,
  border: `2px solid ${accent}`,
  boxShadow: `4px 4px 0 ${accent}40, inset 0 0 24px rgba(0,0,0,0.45)`,
  outline: '1px solid rgba(0,0,0,0.85)',
});

// ── Pixel dashed divider ──────────────────────────────────────────
const Divider: React.FC<{color: string; my?: number}> = ({color, my = 10}) => (
  <div style={{
    height: 2, width: '100%', margin: `${my}px 0`,
    backgroundImage: `repeating-linear-gradient(90deg, ${color} 0px, ${color} 8px, transparent 8px, transparent 16px)`,
  }} />
);

// ── Number badge ──────────────────────────────────────────────────
const Badge: React.FC<{n: number; accent: string; size?: number}> = ({n, accent, size = 56}) => (
  <div style={{
    width: size, height: size, flexShrink: 0,
    background: accent, display: 'grid', placeItems: 'center',
    fontFamily: EN, fontSize: size * 0.28, fontWeight: 700, color: '#000',
    boxShadow: '3px 3px 0 rgba(0,0,0,0.8)',
  }}>
    {String(n).padStart(2, '0')}
  </div>
);

// ── Kicker header row ─────────────────────────────────────────────
const KickerRow: React.FC<{kicker: string; index: string; accent: string}> = ({kicker, index, accent}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12}}>
    <div style={{fontFamily: EN, fontSize: 11, color: accent, letterSpacing: 3}}>{`// ${kicker.toUpperCase()}`}</div>
    <div style={{fontFamily: EN, fontSize: 11, color: TEXT_SUB}}>[{index}]</div>
    <div style={{flex: 1, height: 1, background: `${accent}28`}} />
  </div>
);

// ── Shared scene entrance wrapper ─────────────────────────────────
const SceneShell: React.FC<{accent: string; kicker: string; index: string; title: string; summary: string; children: React.ReactNode}> = (
  {accent, kicker, index, title, summary, children}
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame, fps, config: {damping: 20, mass: 0.88}});
  return (
    <AbsoluteFill style={{
      padding: '118px 100px 175px',
      opacity: interpolate(frame, [0, 10], [0, 1], {extrapolateRight: 'clamp'}),
      transform: `translateY(${interpolate(sp, [0, 1], [30, 0])}px)`,
    }}>
      <div style={{marginBottom: 22}}>
        <KickerRow kicker={kicker} index={index} accent={accent} />
        <div style={{fontFamily: CJK, fontSize: 60, fontWeight: 400, lineHeight: 1.12, letterSpacing: 2, maxWidth: 1300,
          textShadow: `3px 3px 0 ${accent}50`, marginBottom: 10}}>
          {title}
        </div>
        <div style={{fontFamily: CJK, fontSize: 22, lineHeight: 1.65, color: TEXT_DIM, maxWidth: 1200}}>
          {summary}
        </div>
        <Divider color={accent} my={14} />
      </div>
      {children}
    </AbsoluteFill>
  );
};

// ── HeroScene — opening card with header panel + metric cards ─────
const HeroScene: React.FC<{accent: string; kicker: string; title: string; subtitle: string; summary: string; cards: Card[]}> = (
  {accent, kicker, title, subtitle, summary, cards}
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const reveal = spring({frame, fps, config: {damping: 18, mass: 0.9}});

  return (
    <AbsoluteFill style={{
      padding: '108px 100px 155px',
      opacity: interpolate(frame, [0, 10], [0, 1], {extrapolateRight: 'clamp'}),
    }}>
      {/* Main title panel */}
      <div style={{...px(accent, 0.82), padding: '34px 46px', marginBottom: 24}}>
        <KickerRow kicker={kicker} index="00" accent={accent} />
        <div style={{
          fontFamily: CJK, fontSize: 80, fontWeight: 400, lineHeight: 1.08, letterSpacing: 3, maxWidth: 1380,
          transform: `translateY(${interpolate(reveal, [0, 1], [40, 0])}px)`,
          textShadow: `4px 4px 0 ${accent}50`,
        }}>
          {title}
        </div>
        <div style={{fontFamily: CJK, fontSize: 25, lineHeight: 1.6, color: TEXT_DIM, maxWidth: 1100, marginTop: 12}}>
          {subtitle}
        </div>
        <Divider color={accent} my={18} />
        <div style={{fontFamily: CJK, fontSize: 22, color: accent, letterSpacing: 1}}>{'> '}{summary}</div>
      </div>
      {/* Metric cards */}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${Math.min(cards.length, 3)}, 1fr)`, gap: 18}}>
        {cards.slice(0, 3).map((card, i) => (
          <div key={i} style={{
            ...px(accent),
            padding: '24px 28px',
            transform: `translateY(${interpolate(frame, [12 + i * 8, 34 + i * 8], [36, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            opacity: interpolate(frame, [12 + i * 8, 30 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          }}>
            <div style={{fontFamily: EN, fontSize: 10, letterSpacing: 3, color: TEXT_SUB, marginBottom: 10}}>
              {card.title.toUpperCase()}
            </div>
            <div style={{fontFamily: CJK, fontSize: 46, lineHeight: 1.1, color: accent, textShadow: `2px 2px 0 rgba(0,0,0,0.9)`}}>
              {card.value}
            </div>
            {card.detail ? (
              <div style={{fontFamily: CJK, fontSize: 18, lineHeight: 1.5, color: TEXT_DIM, marginTop: 10}}>{card.detail}</div>
            ) : null}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── InsightScene — stats left + bullets right ─────────────────────
const InsightScene: React.FC<{accent: string; kicker: string; index: string; title: string; summary: string; bullets: string[]; stats: Stat[]}> = (
  {accent, kicker, index, title, summary, bullets, stats}
) => {
  const frame = useCurrentFrame();
  return (
    <SceneShell accent={accent} kicker={kicker} index={index} title={title} summary={summary}>
      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, flex: 1}}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
          {stats.slice(0, 4).map((stat, i) => (
            <div key={i} style={{
              ...px(accent), padding: '18px 26px',
              opacity: interpolate(frame, [i * 7, 18 + i * 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateX(${interpolate(frame, [i * 7, 20 + i * 7], [-40, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}>
              <div style={{fontFamily: EN, fontSize: 10, color: TEXT_SUB, letterSpacing: 3, marginBottom: 7}}>
                {stat.label.toUpperCase()}
              </div>
              <div style={{fontFamily: CJK, fontSize: 50, color: accent, textShadow: `2px 2px 0 rgba(0,0,0,0.9)`}}>
                {stat.value}
              </div>
              {stat.detail ? <div style={{fontFamily: CJK, fontSize: 16, color: TEXT_DIM, marginTop: 7}}>{stat.detail}</div> : null}
            </div>
          ))}
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
          {bullets.slice(0, 5).map((bullet, i) => (
            <div key={i} style={{
              ...px(accent, 0.55), padding: '16px 22px', display: 'flex', alignItems: 'center', gap: 18,
              opacity: interpolate(frame, [4 + i * 7, 22 + i * 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateX(${interpolate(frame, [4 + i * 7, 22 + i * 7], [40, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}>
              <Badge n={i + 1} accent={accent} />
              <div style={{fontFamily: CJK, fontSize: 23, lineHeight: 1.45}}>{bullet}</div>
            </div>
          ))}
        </div>
      </div>
    </SceneShell>
  );
};

// ── FlowScene — numbered vertical steps ───────────────────────────
const FlowScene: React.FC<{accent: string; kicker: string; index: string; title: string; summary: string; steps: Step[]}> = (
  {accent, kicker, index, title, summary, steps}
) => {
  const frame = useCurrentFrame();
  return (
    <SceneShell accent={accent} kicker={kicker} index={index} title={title} summary={summary}>
      <div style={{display: 'flex', flexDirection: 'column', gap: 15, flex: 1}}>
        {steps.slice(0, 5).map((step, i) => (
          <div key={i} style={{
            ...px(accent, 0.65),
            padding: '18px 26px',
            display: 'grid', gridTemplateColumns: '64px 1fr', gap: 20, alignItems: 'center',
            transform: `translateY(${interpolate(frame, [i * 8, 22 + i * 8], [32, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            opacity: interpolate(frame, [i * 8, 18 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          }}>
            <Badge n={i + 1} accent={accent} size={58} />
            <div>
              <div style={{fontFamily: CJK, fontSize: 29, color: accent, letterSpacing: 1, marginBottom: 5}}>{step.title}</div>
              <div style={{fontFamily: CJK, fontSize: 21, lineHeight: 1.55, color: TEXT_DIM}}>{step.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </SceneShell>
  );
};

// ── MatrixScene — panel grid ──────────────────────────────────────
const MatrixScene: React.FC<{accent: string; kicker: string; index: string; title: string; summary: string; panels: Panel[]}> = (
  {accent, kicker, index, title, summary, panels}
) => {
  const frame = useCurrentFrame();
  const cols = panels.length <= 2 ? 2 : panels.length <= 4 ? 2 : 3;
  return (
    <SceneShell accent={accent} kicker={kicker} index={index} title={title} summary={summary}>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 18, flex: 1}}>
        {panels.slice(0, 6).map((panel, i) => (
          <div key={i} style={{
            ...px(accent, 0.65),
            padding: '20px 24px',
            display: 'flex', flexDirection: 'column', gap: 12,
            transform: `translateY(${interpolate(frame, [i * 6, 20 + i * 6], [36, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            opacity: interpolate(frame, [i * 6, 16 + i * 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          }}>
            <div style={{fontFamily: EN, fontSize: 10, color: accent, letterSpacing: 2}}>
              {'>> '}{panel.title.toUpperCase()}
            </div>
            <div style={{fontFamily: CJK, fontSize: 30, lineHeight: 1.2, letterSpacing: 1}}>{panel.title}</div>
            <div style={{fontFamily: CJK, fontSize: 19, lineHeight: 1.65, color: TEXT_DIM, flex: 1}}>{panel.body}</div>
            {panel.footer ? (
              <><Divider color={accent} my={4} /><div style={{fontFamily: CJK, fontSize: 16, color: TEXT_SUB}}>{'# '}{panel.footer}</div></>
            ) : null}
          </div>
        ))}
      </div>
    </SceneShell>
  );
};

// ── PipelineScene — horizontal pipeline with arrow connectors ─────
const PipelineScene: React.FC<{accent: string; kicker: string; index: string; title: string; summary: string; steps: Step[]}> = (
  {accent, kicker, index, title, summary, steps}
) => {
  const frame = useCurrentFrame();
  const n = Math.min(steps.length, 5);
  return (
    <SceneShell accent={accent} kicker={kicker} index={index} title={title} summary={summary}>
      <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: 0}}>
        {steps.slice(0, n).map((step, i) => (
          <React.Fragment key={i}>
            <div style={{
              flex: 1,
              ...px(accent),
              padding: '22px 18px', minHeight: 220,
              display: 'flex', flexDirection: 'column', gap: 12,
              transform: `translateY(${interpolate(frame, [i * 7, 22 + i * 7], [36, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
              opacity: interpolate(frame, [i * 7, 18 + i * 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
            }}>
              <div style={{fontFamily: EN, fontSize: 10, color: accent, letterSpacing: 2}}>
                STEP {String(i + 1).padStart(2, '0')}
              </div>
              <div style={{height: 3, background: accent, width: '100%'}} />
              <div style={{fontFamily: CJK, fontSize: 24, lineHeight: 1.2, letterSpacing: 1}}>{step.title}</div>
              <div style={{fontFamily: CJK, fontSize: 17, lineHeight: 1.55, color: TEXT_DIM, flex: 1}}>{step.detail}</div>
            </div>
            {i < n - 1 && (
              <div style={{
                flexShrink: 0, width: 36, display: 'flex', flexDirection: 'column', alignItems: 'center',
                opacity: interpolate(frame, [14 + i * 7, 26 + i * 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              }}>
                <div style={{width: 18, height: 2, background: accent}} />
                <div style={{width: 0, height: 0, borderTop: '7px solid transparent', borderBottom: '7px solid transparent', borderLeft: `11px solid ${accent}`}} />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </SceneShell>
  );
};

// ── ClosingScene — terminal-style outro with blinking cursor ──────
const ClosingScene: React.FC<{accent: string; title: string; summary: string; bullets: string[]; closingLines: string[]}> = (
  {accent, title, summary, bullets, closingLines}
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cursorOn = Math.floor(frame / (fps * 0.55)) % 2 === 0;
  return (
    <AbsoluteFill style={{
      padding: '96px 100px 148px',
      opacity: interpolate(frame, [0, 10], [0, 1], {extrapolateRight: 'clamp'}),
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
    }}>
      {/* Terminal status bar */}
      <div style={{...px(accent, 0.82), padding: '16px 32px', marginBottom: 18}}>
        <div style={{fontFamily: EN, fontSize: 10, color: accent, letterSpacing: 3, marginBottom: 6}}>
          {'$ ./finalize --output=render.mp4 --quality=high'}
        </div>
        <div style={{fontFamily: EN, fontSize: 10, color: TEXT_SUB, letterSpacing: 2}}>
          {'> STATUS: OK  |  PROGRESS: 100%  |  FRAMES: COMPLETE'}
        </div>
      </div>

      {/* Main closing message */}
      <div style={{...px(accent, 0.88), padding: '30px 42px', flex: 1, margin: '0 0 18px', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
        <div style={{fontFamily: CJK, fontSize: 72, lineHeight: 1.1, maxWidth: 1360, textShadow: `4px 4px 0 ${accent}50`}}>
          {closingLines.map((line, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 14,
              opacity: interpolate(frame, [i * 10, 22 + i * 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateX(${interpolate(frame, [i * 10, 22 + i * 10], [32, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}>
              <span style={{color: accent, fontSize: 32}}>{'>'}</span>
              {line}
            </div>
          ))}
          {/* Blinking block cursor */}
          <span style={{
            display: 'inline-block', width: 16, height: 68,
            background: accent, marginLeft: 14, verticalAlign: 'bottom',
            opacity: cursorOn ? 1 : 0,
          }} />
        </div>
        <div style={{fontFamily: CJK, fontSize: 23, color: TEXT_DIM, lineHeight: 1.65, marginTop: 26, maxWidth: 1140}}>{summary}</div>
        <Divider color={accent} my={20} />
      </div>

      {/* Bottom bullet grid */}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${Math.min(bullets.length, 3)}, 1fr)`, gap: 16}}>
        {bullets.slice(0, 3).map((bullet, i) => (
          <div key={i} style={{
            ...px(accent, 0.65), padding: '20px 22px', minHeight: 96, display: 'flex', alignItems: 'flex-end',
            opacity: interpolate(frame, [20 + i * 8, 36 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          }}>
            <div style={{fontFamily: CJK, fontSize: 25, lineHeight: 1.35}}>{bullet}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── Main export ───────────────────────────────────────────────────
export const PixelTemplate: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, chapters, activeChapterId}) => {
  const {variant, accent, kicker, index, summary, bullets, cards, stats, steps, panels, closingLines} = chapter;

  const resolvedCards  = cards  ?? bullets.map(b => ({title: '数据', value: b}));
  const resolvedStats  = stats  ?? [];
  const resolvedSteps  = steps  ?? bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));
  const resolvedPanels = panels ?? [];
  const resolvedLines  = closingLines ?? [chapter.title];

  return (
    <AbsoluteFill style={{color: '#fff', fontFamily: CJK}}>
      <PixelBG accent={accent} />

      {variant === 'hero' && (
        <HeroScene accent={accent} kicker={kicker} title={title} subtitle={subtitle} summary={summary} cards={resolvedCards} />
      )}
      {variant === 'insight' && (
        <InsightScene accent={accent} kicker={kicker} index={index} title={chapter.title} summary={summary} bullets={bullets} stats={resolvedStats} />
      )}
      {variant === 'flow' && (
        <FlowScene accent={accent} kicker={kicker} index={index} title={chapter.title} summary={summary} steps={resolvedSteps} />
      )}
      {variant === 'matrix' && (
        <MatrixScene accent={accent} kicker={kicker} index={index} title={chapter.title} summary={summary} panels={resolvedPanels} />
      )}
      {variant === 'pipeline' && (
        <PipelineScene accent={accent} kicker={kicker} index={index} title={chapter.title} summary={summary} steps={resolvedSteps} />
      )}
      {(variant === 'closing' || !['hero','insight','flow','matrix','pipeline'].includes(variant)) && (
        <ClosingScene accent={accent} title={title} summary={summary} bullets={bullets} closingLines={resolvedLines} />
      )}

      <ChapterChrome
        activeChapterId={activeChapterId}
        chapters={chapters}
      />
    </AbsoluteFill>
  );
};
