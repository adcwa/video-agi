/**
 * ShapesTemplate.tsx
 *
 * Pure geometric motion-graphics style using @remotion/shapes + SVG.
 * No images, no text-heavy layouts — animated shapes tell the story.
 *
 * Supported variants:
 *   explode   — shapes burst out from center, then collapse into bullet points
 *   orbit     — circles orbiting a central concept
 *   build     — shapes stack up to represent a process
 *   compare   — two-column shape comparison
 *   wave      — wave of animated shapes
 */
import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {Circle, Rect, Triangle, Pie} from '@remotion/shapes';
import type {TemplateSceneProps} from './index';

const SANS = `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", "PingFang SC", sans-serif`;

// ── Gradient background ───────────────────────────────────────────
const ShapesBG: React.FC<{accent: string; variant?: string}> = ({accent, variant}) => {
  const colors: Record<string, string> = {
    explode: '#080810',
    orbit: '#04080f',
    build: '#060a06',
    compare: '#0c060c',
    wave: '#06060c',
  };
  const bg = colors[variant ?? ''] ?? '#080810';
  return (
    <div
      style={{
        position: 'absolute', inset: 0,
        background: `radial-gradient(ellipse at 50% 50%, ${accent}18 0%, ${bg} 70%)`,
      }}
    />
  );
};

// ── ExplodeScene ──────────────────────────────────────────────────
const ExplodeScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, title, summary, bullets} = chapter;

  const burst = spring({frame, fps, config: {damping: 14, stiffness: 80}});
  const settle = spring({frame: frame - 30, fps, config: {damping: 20, stiffness: 120}});

  const shapes = [
    {x: -350, y: -200, r: 80, shape: 'circle'},
    {x:  350, y: -200, r: 60, shape: 'rect'},
    {x: -400, y:  180, r: 70, shape: 'triangle'},
    {x:  400, y:  180, r: 90, shape: 'circle'},
    {x:    0, y: -300, r: 50, shape: 'rect'},
  ];

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: '#fff'}}>
      <ShapesBG accent={accent} variant='explode' />

      {/* Exploding shapes */}
      <div style={{position: 'absolute', inset: 0}}>
        <svg width='1920' height='1080' viewBox='0 0 1920 1080' style={{position: 'absolute'}}>
          {shapes.map((s, i) => {
            const delay = i * 4;
            const sp = spring({frame: frame - delay, fps, config: {damping: 16, stiffness: 90}});
            const dist = interpolate(sp, [0, 1], [0, 1]);
            const cx = 960 + s.x * dist;
            const cy = 540 + s.y * dist;
            const opacity = interpolate(frame - delay, [0, 15], [0, 0.7], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
            return s.shape === 'circle' ? (
              <circle key={i} cx={cx} cy={cy} r={s.r} fill='none' stroke={accent} strokeWidth={3} opacity={opacity} />
            ) : s.shape === 'rect' ? (
              <rect key={i} x={cx - s.r * 0.7} y={cy - s.r * 0.7} width={s.r * 1.4} height={s.r * 1.4}
                fill='none' stroke={accent} strokeWidth={3} opacity={opacity} />
            ) : (
              <polygon key={i}
                points={`${cx},${cy - s.r} ${cx + s.r},${cy + s.r * 0.6} ${cx - s.r},${cy + s.r * 0.6}`}
                fill='none' stroke={accent} strokeWidth={3} opacity={opacity} />
            );
          })}
        </svg>
      </div>

      {/* Central title */}
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        padding: '0 200px',
      }}>
        <div style={{
          fontSize: 80, fontWeight: 800, lineHeight: 1.1, marginBottom: 28,
          transform: `scale(${interpolate(burst, [0, 1], [0.6, 1])})`,
          opacity: interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'}),
          textShadow: `0 0 60px ${accent}88`,
        }}>
          {title}
        </div>
        <div style={{
          fontSize: 26, color: 'rgba(255,255,255,0.7)', maxWidth: 900, lineHeight: 1.7,
          opacity: interpolate(frame, [15, 35], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          transform: `translateY(${interpolate(frame, [15, 35], [20, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
        }}>
          {summary}
        </div>

        {/* Bullet pills */}
        <div style={{display: 'flex', gap: 20, marginTop: 40, flexWrap: 'wrap', justifyContent: 'center'}}>
          {bullets.slice(0, 4).map((b, i) => (
            <div key={i} style={{
              background: `${accent}22`, border: `2px solid ${accent}88`,
              borderRadius: 40, padding: '12px 28px', fontSize: 18, color: '#fff',
              opacity: interpolate(frame, [30 + i * 8, 48 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateY(${interpolate(frame, [30 + i * 8, 48 + i * 8], [16, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}>
              {b}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── OrbitScene ────────────────────────────────────────────────────
const OrbitScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, title, summary, bullets} = chapter;

  const reveal = spring({frame, fps, config: {damping: 24}});
  const W = 1920, H = 1080, cx = W / 2, cy = H / 2;
  const orbitR = 300;

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: '#fff'}}>
      <ShapesBG accent={accent} variant='orbit' />

      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
        {/* Orbit ring */}
        <circle cx={cx} cy={cy} r={orbitR} fill='none' stroke={`${accent}30`} strokeWidth={2} strokeDasharray='8 8' />

        {/* Orbiting dots */}
        {bullets.slice(0, 5).map((_, i) => {
          const angleBase = (i / Math.min(bullets.length, 5)) * Math.PI * 2 - Math.PI / 2;
          const angle = angleBase + (frame / 180) * Math.PI * 2 * 0.2;
          const ox = cx + Math.cos(angle) * orbitR;
          const oy = cy + Math.sin(angle) * orbitR;
          const orbScale = interpolate(reveal, [0, 1], [0, 1]);
          return (
            <g key={i} transform={`translate(${cx + (ox - cx) * orbScale}, ${cy + (oy - cy) * orbScale})`}>
              <circle r={20} fill={accent} opacity={0.8} />
              <circle r={12} fill='#fff' opacity={0.9} />
            </g>
          );
        })}

        {/* Central glowing circle */}
        <circle cx={cx} cy={cy} r={interpolate(reveal, [0, 1], [0, 120])} fill={`${accent}22`} stroke={accent} strokeWidth={3} />
        <circle cx={cx} cy={cy} r={interpolate(reveal, [0, 1], [0, 60])} fill={`${accent}44`} />
      </svg>

      {/* Labels on orbit items */}
      {bullets.slice(0, 5).map((b, i) => {
        const angleBase = (i / Math.min(bullets.length, 5)) * Math.PI * 2 - Math.PI / 2;
        const angle = angleBase + (frame / 180) * Math.PI * 2 * 0.2;
        const ox = cx + Math.cos(angle) * (orbitR + 60);
        const oy = cy + Math.sin(angle) * (orbitR + 60);
        const opacity = interpolate(reveal, [0, 1], [0, 1]);
        return (
          <div key={i} style={{
            position: 'absolute',
            left: ox - 100, top: oy - 16,
            width: 200, textAlign: 'center',
            fontSize: 16, color: '#fff', opacity,
            fontWeight: 600, textShadow: '0 1px 8px #000',
          }}>
            {b}
          </div>
        );
      })}

      {/* Central text */}
      <div style={{
        position: 'absolute', left: cx - 200, top: cy - 40, width: 400, textAlign: 'center',
        fontSize: 28, fontWeight: 700, color: accent,
        opacity: interpolate(reveal, [0, 1], [0, 1]),
      }}>
        {title}
      </div>

      {/* Summary at bottom — safe above caption zone */}
      <div style={{
        position: 'absolute', bottom: 140, left: 100, right: 100, textAlign: 'center',
        fontSize: 22, color: 'rgba(255,255,255,0.65)', lineHeight: 1.6,
        opacity: interpolate(frame, [20, 40], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
      }}>
        {summary}
      </div>
    </AbsoluteFill>
  );
};

// ── BuildScene — stacking process diagram ─────────────────────────
const BuildScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, title, summary, steps, bullets} = chapter;
  const items = steps ?? bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: '#fff', padding: '110px 100px 140px'}}>
      <ShapesBG accent={accent} variant='build' />

      {/* Title */}
      <div style={{fontSize: 56, fontWeight: 700, marginBottom: 16, opacity: interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'})}}>
        {title}
      </div>
      <div style={{fontSize: 22, color: 'rgba(255,255,255,0.6)', marginBottom: 40, maxWidth: 1000,
        opacity: interpolate(frame, [8, 28], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
        {summary}
      </div>

      {/* Stacked blocks */}
      <div style={{display: 'flex', flexDirection: 'column', gap: 0, flex: 1}}>
        {items.map((item, i) => {
          const blockReveal = spring({frame: frame - i * 8, fps, config: {damping: 22, stiffness: 120}});
          const width = interpolate(blockReveal, [0, 1], [0, 100]);
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 24, marginBottom: 16}}>
              {/* Animated fill bar */}
              <div style={{width: 8, height: 56, background: `${accent}33`, position: 'relative', flexShrink: 0}}>
                <div style={{position: 'absolute', bottom: 0, left: 0, right: 0,
                  height: `${width}%`, background: accent}} />
              </div>
              {/* Block content */}
              <div style={{
                flex: 1, background: `${accent}${i % 2 === 0 ? '15' : '0a'}`,
                border: `1px solid ${accent}44`,
                borderRadius: 8, padding: '18px 28px',
                transform: `translateX(${interpolate(blockReveal, [0, 1], [-40, 0])}px)`,
                opacity: blockReveal,
              }}>
                <div style={{fontSize: 26, fontWeight: 600, color: accent, marginBottom: 4}}>{item.title}</div>
                <div style={{fontSize: 18, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5}}>{item.detail}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── CompareScene ──────────────────────────────────────────────────
const CompareScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, title, summary, panels, bullets} = chapter;
  const leftItems  = panels?.length ? panels.slice(0, Math.ceil(panels.length / 2)) : [];
  const rightItems = panels?.length ? panels.slice(Math.ceil(panels.length / 2)) : [];
  const leftBullets  = bullets.slice(0, Math.ceil(bullets.length / 2));
  const rightBullets = bullets.slice(Math.ceil(bullets.length / 2));
  const ACCENT2 = '#60a5fa'; // second accent

  const slideL = spring({frame, fps, config: {damping: 22}});
  const slideR = spring({frame: frame - 6, fps, config: {damping: 22}});

  const ColCard: React.FC<{label: string; text: string; side: 'left'|'right'; delay: number; col: string}> = ({label, text, delay, col}) => {
    const sp = spring({frame: frame - delay, fps, config: {damping: 20}});
    return (
      <div style={{
        background: `${col}18`, border: `1px solid ${col}55`, borderRadius: 8, padding: '16px 22px',
        opacity: sp, transform: `translateY(${interpolate(sp, [0, 1], [20, 0])}px)`,
      }}>
        <div style={{fontSize: 18, fontWeight: 600, color: col, marginBottom: 6}}>{label}</div>
        <div style={{fontSize: 16, color: 'rgba(255,255,255,0.75)', lineHeight: 1.55}}>{text}</div>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: '#fff'}}>
      <ShapesBG accent={accent} variant='compare' />

      {/* Header */}
      <div style={{position: 'absolute', top: 100, left: 100, right: 100, textAlign: 'center'}}>
        <div style={{fontSize: 52, fontWeight: 700, marginBottom: 12,
          opacity: interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'})}}>{title}</div>
        <div style={{fontSize: 20, color: 'rgba(255,255,255,0.6)',
          opacity: interpolate(frame, [8, 28], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{summary}</div>
      </div>

      {/* Divider line */}
      <div style={{position: 'absolute', left: '50%', top: 240, bottom: 140, width: 2,
        background: `linear-gradient(to bottom, transparent, ${accent}66, ${ACCENT2}66, transparent)`}} />

      {/* Left column */}
      <div style={{
        position: 'absolute', left: 80, top: 240, bottom: 140, right: '50%', paddingRight: 40,
        display: 'flex', flexDirection: 'column', gap: 16,
        opacity: slideL, transform: `translateX(${interpolate(slideL, [0, 1], [-30, 0])}px)`,
      }}>
        {(leftItems.length > 0 ? leftItems : leftBullets.map(b => ({title: '', body: b, footer: ''}))).map((item, i) => (
          <ColCard key={i} label={item.title} text={item.body ?? item.title} side='left' delay={i * 8} col={accent} />
        ))}
      </div>

      {/* Right column */}
      <div style={{
        position: 'absolute', right: 80, top: 240, bottom: 140, left: '50%', paddingLeft: 40,
        display: 'flex', flexDirection: 'column', gap: 16,
        opacity: slideR, transform: `translateX(${interpolate(slideR, [0, 1], [30, 0])}px)`,
      }}>
        {(rightItems.length > 0 ? rightItems : rightBullets.map(b => ({title: '', body: b, footer: ''}))).map((item, i) => (
          <ColCard key={i} label={item.title} text={item.body ?? item.title} side='right' delay={6 + i * 8} col={ACCENT2} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── WaveScene ─────────────────────────────────────────────────────
const WaveScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, title, summary, bullets} = chapter;
  const W = 1920, H = 1080;

  return (
    <AbsoluteFill style={{fontFamily: SANS, color: '#fff'}}>
      <ShapesBG accent={accent} variant='wave' />

      {/* SVG wave animation */}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', opacity: 0.4}}>
        {[0, 1, 2, 3].map((waveI) => {
          const amp   = 40 - waveI * 8;
          const speed = 0.012 + waveI * 0.003;
          const yBase = 400 + waveI * 80;
          const points = Array.from({length: 25}, (_, i) => {
            const x = (i / 24) * W;
            const y = yBase + Math.sin((i / 24) * Math.PI * 4 + frame * speed + waveI * 0.8) * amp;
            return `${x},${y}`;
          }).join(' ');
          return (
            <polyline key={waveI} points={points} fill='none'
              stroke={accent} strokeWidth={3 - waveI * 0.5} opacity={0.6 - waveI * 0.1} />
          );
        })}
        {/* Floating circles riding the wave */}
        {bullets.slice(0, 5).map((_, i) => {
          const t = (i / 5) * W;
          const yBase = 400;
          const y = yBase + Math.sin((i / 5) * Math.PI * 4 + frame * 0.015) * 40;
          const scale = 0.8 + 0.4 * spring({frame: frame - i * 12, fps: 30, config: {damping: 20}});
          return <circle key={i} cx={t} cy={y} r={16 * scale} fill={accent} opacity={0.85} />;
        })}
      </svg>

      {/* Content */}
      <div style={{position: 'absolute', top: 110, left: 100, right: 100, bottom: 140}}>
        <div style={{fontSize: 68, fontWeight: 700, marginBottom: 20,
          opacity: interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'})}}>
          {title}
        </div>
        <div style={{fontSize: 24, color: 'rgba(255,255,255,0.65)', maxWidth: 1000, lineHeight: 1.6, marginBottom: 40,
          opacity: interpolate(frame, [10, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
          {summary}
        </div>
        {/* Bullet grid */}
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20}}>
          {bullets.map((b, i) => (
            <div key={i} style={{
              background: `${accent}15`, border: `1px solid ${accent}44`, borderRadius: 12, padding: '20px 24px',
              opacity: interpolate(frame, [20 + i * 6, 38 + i * 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateY(${interpolate(frame, [20 + i * 6, 38 + i * 6], [20, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}>
              <div style={{fontSize: 20, lineHeight: 1.5, color: '#fff'}}>{b}</div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Main export ───────────────────────────────────────────────────
export const ShapesTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  switch (variant) {
    case 'orbit':   return <OrbitScene   {...props} />;
    case 'build':   return <BuildScene   {...props} />;
    case 'compare': return <CompareScene {...props} />;
    case 'wave':    return <WaveScene    {...props} />;
    case 'explode':
    default:        return <ExplodeScene {...props} />;
  }
};
