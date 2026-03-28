/**
 * DataTemplate.tsx
 *
 * Data-driven visualization style.
 * Animated bar charts, pie/donut charts, line graphs, tables — all SVG.
 *
 * Supported variants:
 *   bar        — Animated vertical bar chart
 *   donut      — Animated donut / pie chart
 *   line       — Animated line / area chart
 *   table      — Sortable-looking data table reveal
 *   dashboard  — Multi-widget dashboard layout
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

const SANS = `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", "PingFang SC", sans-serif`;
const MONO = `"SF Mono", "Fira Code", "Courier New", monospace`;

// ── Dark dashboard palette ─────────────────────────────────────────
const BG      = '#0d1117';
const SURFACE = '#161b22';
const BORDER  = '#30363d';
const TEXT    = '#e6edf3';
const MUTED   = '#8b949e';

// ── Chart header ──────────────────────────────────────────────────
const ChartHeader: React.FC<{title: string; subtitle: string; accent: string}> = ({title, subtitle, accent}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{marginBottom: 24}}>
      <div style={{fontSize: 14, letterSpacing: 3, color: accent, textTransform: 'uppercase', fontWeight: 600,
        opacity: interpolate(frame, [0, 16], [0, 1], {extrapolateRight: 'clamp'}),
        marginBottom: 8, fontFamily: MONO}}>
        ▶ {subtitle}
      </div>
      <div style={{fontSize: 44, fontWeight: 700, color: TEXT,
        opacity: interpolate(frame, [6, 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
        {title}
      </div>
    </div>
  );
};

// ── BarChart ───────────────────────────────────────────────────────
const BarChart: React.FC<{
  data: {label: string; value: number; color?: string}[];
  accent: string;
  width?: number;
  height?: number;
}> = ({data, accent, width = 860, height = 420}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const max = Math.max(...data.map(d => d.value), 1);
  const barW = (width - 40) / data.length - 12;

  return (
    <svg width={width} height={height} style={{overflow: 'visible'}}>
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
        const y = height - 40 - frac * (height - 60);
        return (
          <g key={i}>
            <line x1={30} y1={y} x2={width} y2={y} stroke={BORDER} strokeWidth={1} />
            <text x={24} y={y + 4} textAnchor='end' fontSize={11} fill={MUTED} fontFamily={MONO}>
              {Math.round(frac * max)}
            </text>
          </g>
        );
      })}

      {/* Bars */}
      {data.map((d, i) => {
        const revealSp = spring({frame: frame - i * 4, fps, config: {damping: 22, stiffness: 120}});
        const barH = interpolate(revealSp, [0, 1], [0, ((d.value / max) * (height - 60))]);
        const x = 40 + i * (barW + 12);
        const y = height - 40 - barH;
        const col = d.color ?? accent;
        return (
          <g key={i}>
            {/* Shadow bar */}
            <rect x={x + 2} y={y + 3} width={barW} height={barH} fill={`${col}22`} rx={3} />
            {/* Main bar */}
            <rect x={x} y={y} width={barW} height={barH} fill={col} rx={3} opacity={0.9} />
            {/* Value label */}
            <text x={x + barW / 2} y={y - 8} textAnchor='middle' fontSize={13} fill={col} fontFamily={MONO} fontWeight={600}
              opacity={interpolate(frame - i * 4, [20, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}>
              {d.value}
            </text>
            {/* X label */}
            <text x={x + barW / 2} y={height - 10} textAnchor='middle' fontSize={12} fill={MUTED} fontFamily={SANS}>
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

// ── DonutChart ────────────────────────────────────────────────────
const DonutChart: React.FC<{
  data: {label: string; value: number; color: string}[];
  cx?: number; cy?: number; r?: number; innerR?: number;
}> = ({data, cx = 240, cy = 240, r = 200, innerR = 110}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = data.reduce((s, d) => s + d.value, 0);

  const reveal = spring({frame, fps, config: {damping: 20, stiffness: 60}});
  const revealAngle = interpolate(reveal, [0, 1], [0, 360]);

  let startAngle = -90;
  return (
    <svg width={cx * 2} height={cy * 2} style={{overflow: 'visible'}}>
      {/* Donut segments */}
      {data.map((d, i) => {
        const angle = (d.value / total) * revealAngle;
        const endAngle = startAngle + angle;
        const mid = (startAngle + endAngle) / 2;

        const toRad = (a: number) => (a * Math.PI) / 180;
        const x1 = cx + r * Math.cos(toRad(startAngle));
        const y1 = cy + r * Math.sin(toRad(startAngle));
        const x2 = cx + r * Math.cos(toRad(endAngle));
        const y2 = cy + r * Math.sin(toRad(endAngle));
        const ix1 = cx + innerR * Math.cos(toRad(startAngle));
        const iy1 = cy + innerR * Math.sin(toRad(startAngle));
        const ix2 = cx + innerR * Math.cos(toRad(endAngle));
        const iy2 = cy + innerR * Math.sin(toRad(endAngle));
        const large = angle > 180 ? 1 : 0;

        const path = `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${innerR} ${innerR} 0 ${large} 0 ${ix1} ${iy1} Z`;

        // Label position
        const lx = cx + (r + 30) * Math.cos(toRad(mid));
        const ly = cy + (r + 30) * Math.sin(toRad(mid));

        const result = (
          <g key={i}>
            <path d={path} fill={d.color} stroke={BG} strokeWidth={2} opacity={0.9} />
            {angle > 18 ? (
              <text x={lx} y={ly} textAnchor='middle' dominantBaseline='middle'
                fontSize={13} fill='#fff' fontFamily={SANS} fontWeight={600}>
                {Math.round((d.value / total) * 100)}%
              </text>
            ) : null}
          </g>
        );
        startAngle = endAngle;
        return result;
      })}
      {/* Centre hole background */}
      <circle cx={cx} cy={cy} r={innerR - 4} fill={SURFACE} />
      <text x={cx} y={cy - 8} textAnchor='middle' fontSize={14} fill={MUTED} fontFamily={SANS}>合计</text>
      <text x={cx} y={cy + 14} textAnchor='middle' fontSize={28} fontWeight={700} fill={TEXT} fontFamily={MONO}>
        {total}
      </text>
    </svg>
  );
};

// ── LineChart ─────────────────────────────────────────────────────
const LineChart: React.FC<{
  series: {label: string; values: number[]; color: string}[];
  labels: string[];
  width?: number; height?: number;
}> = ({series, labels, width = 1100, height = 400}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const padL = 60, padB = 40, padR = 20, padT = 20;
  const W = width - padL - padR;
  const H = height - padB - padT;

  const allVals = series.flatMap(s => s.values);
  const max = Math.max(...allVals, 1);
  const min = Math.min(...allVals, 0);

  const revealSp = spring({frame, fps, config: {damping: 20, stiffness: 50}});
  const revealFrac = interpolate(revealSp, [0, 1], [0, 1]);

  const ptX = (i: number, len: number) => padL + (i / (len - 1)) * W;
  const ptY = (v: number) => padT + H - ((v - min) / (max - min || 1)) * H;

  return (
    <svg width={width} height={height} style={{overflow: 'visible'}}>
      {/* Grid */}
      {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
        const v = min + frac * (max - min);
        const y = ptY(v);
        return (
          <g key={i}>
            <line x1={padL} y1={y} x2={padL + W} y2={y} stroke={BORDER} strokeWidth={1} />
            <text x={padL - 8} y={y + 4} textAnchor='end' fontSize={11} fill={MUTED} fontFamily={MONO}>
              {Math.round(v)}
            </text>
          </g>
        );
      })}
      {/* X labels */}
      {labels.map((l, i) => (
        <text key={i} x={ptX(i, labels.length)} y={height - 6} textAnchor='middle' fontSize={12} fill={MUTED} fontFamily={SANS}>{l}</text>
      ))}

      {/* Lines and areas */}
      {series.map((s, si) => {
        const visibleCount = Math.max(2, Math.round(revealFrac * s.values.length));
        const points = s.values.slice(0, visibleCount).map((v, i) => [ptX(i, s.values.length), ptY(v)] as [number, number]);
        const lineD = `M ${points.map(([x, y]) => `${x} ${y}`).join(' L ')}`;
        const areaD = `${lineD} L ${points[points.length - 1][0]} ${ptY(min)} L ${ptX(0, s.values.length)} ${ptY(min)} Z`;

        return (
          <g key={si}>
            <path d={areaD} fill={`${s.color}20`} />
            <path d={lineD} fill='none' stroke={s.color} strokeWidth={3} strokeLinejoin='round' />
            {points.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={5} fill={s.color} stroke={SURFACE} strokeWidth={2} />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

// ── BarScene ──────────────────────────────────────────────────────
const BarScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {accent, title, summary, stats, bullets} = chapter;
  // Build bar data from stats or bullets
  const raw = stats ?? bullets.map((b, i) => ({label: b.slice(0, 8), value: (i + 1) * 25}));
  const colors = [accent, '#60a5fa', '#34d399', '#f59e0b', '#f87171', '#a78bfa'];
  const barData = raw.slice(0, 8).map((d, i) => ({
    label: d.label,
    value: typeof d.value === 'string' ? parseInt(d.value.replace(/[^0-9.-]/g, '')) || (i + 1) * 20 : Number(d.value),
    color: colors[i % colors.length],
  }));

  return (
    <AbsoluteFill style={{background: BG, color: TEXT, fontFamily: SANS, padding: '110px 80px 0'}}>
      <ChartHeader title={title} subtitle={chapter.kicker} accent={accent} />
      <div style={{fontSize: 20, color: MUTED, marginBottom: 24, maxWidth: 1000}}>{summary}</div>
      <BarChart data={barData} accent={accent} width={1680} height={460} />
    </AbsoluteFill>
  );
};

// ── DonutScene ────────────────────────────────────────────────────
const DonutScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, title, summary, stats, bullets} = chapter;
  const raw = stats ?? bullets.map((b, i) => ({label: b, value: `${(i + 1) * 20}`}));
  const palette = [accent, '#60a5fa', '#34d399', '#f59e0b', '#f87171', '#a78bfa'];
  const donutData = raw.slice(0, 6).map((d, i) => ({
    label: d.label,
    value: typeof d.value === 'string' ? parseInt(d.value.replace(/[^0-9.-]/g, '')) || 20 : d.value as number,
    color: palette[i % palette.length],
  }));

  return (
    <AbsoluteFill style={{background: BG, color: TEXT, fontFamily: SANS, padding: '110px 80px 140px', display: 'flex', flexDirection: 'column'}}>
      <ChartHeader title={title} subtitle={chapter.kicker} accent={accent} />
      <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: 80}}>
        {/* Donut */}
        <DonutChart data={donutData} cx={240} cy={240} r={200} innerR={110} />
        {/* Legend */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 20, flex: 1}}>
          {donutData.map((d, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 16,
              opacity: interpolate(frame, [10 + i * 8, 28 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateX(${interpolate(frame, [10 + i * 8, 28 + i * 8], [20, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}>
              <div style={{width: 16, height: 16, borderRadius: 4, background: d.color, flexShrink: 0}} />
              <div style={{flex: 1, fontSize: 20, color: TEXT}}>{d.label}</div>
              <div style={{fontSize: 22, fontWeight: 700, color: d.color, fontFamily: MONO}}>{d.value}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{fontSize: 18, color: MUTED, marginTop: 16}}>{summary}</div>
    </AbsoluteFill>
  );
};

// ── LineScene ─────────────────────────────────────────────────────
const LineScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const {accent, title, summary, stats} = chapter;
  // Build time-series from stats.value if available, else synthetic
  const values = stats?.map((s, i) => {
    const n = parseInt(String(s.value).replace(/[^0-9.-]/g, ''));
    return isNaN(n) ? (i + 1) * 20 : n;
  }) ?? [10, 35, 28, 52, 44, 68, 60, 80];
  const labels = stats?.map(s => s.label) ?? ['Q1','Q2','Q3','Q4','Q5','Q6','Q7','Q8'];

  return (
    <AbsoluteFill style={{background: BG, color: TEXT, fontFamily: SANS, padding: '110px 80px 140px', display: 'flex', flexDirection: 'column'}}>
      <ChartHeader title={title} subtitle={chapter.kicker} accent={accent} />
      <div style={{fontSize: 20, color: MUTED, marginBottom: 24, maxWidth: 1000}}>{summary}</div>
      <div style={{flex: 1, display: 'flex', alignItems: 'center'}}>
        <LineChart
          series={[{label: title, values, color: accent}]}
          labels={labels}
          width={1680} height={480}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── TableScene ────────────────────────────────────────────────────
const TableScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, title, summary, cards, stats, bullets} = chapter;
  const rows = cards ?? stats?.map(s => ({title: s.label, value: s.value, detail: s.detail ?? ''}))
             ?? bullets.map(b => ({title: b, value: '—', detail: ''}));

  return (
    <AbsoluteFill style={{background: BG, color: TEXT, fontFamily: SANS, padding: '110px 80px 140px'}}>
      <ChartHeader title={title} subtitle={chapter.kicker} accent={accent} />
      <div style={{fontSize: 18, color: MUTED, marginBottom: 24}}>{summary}</div>

      {/* Table */}
      <div style={{flex: 1, overflow: 'hidden'}}>
        {/* Header */}
        <div style={{display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', gap: 0,
          background: `${accent}22`, borderBottom: `2px solid ${accent}`, padding: '12px 20px',
          fontFamily: MONO, fontSize: 13, letterSpacing: 2, color: accent, textTransform: 'uppercase'}}>
          <div>名称</div><div>数值</div><div>说明</div>
        </div>
        {rows.slice(0, 8).map((row, i) => (
          <div
            key={i}
            style={{
              display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', gap: 0,
              padding: '16px 20px', borderBottom: `1px solid ${BORDER}`,
              background: i % 2 === 0 ? SURFACE : 'transparent',
              opacity: interpolate(frame, [i * 5, 18 + i * 5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateX(${interpolate(frame, [i * 5, 18 + i * 5], [-20, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}
          >
            <div style={{fontSize: 20, color: TEXT}}>{row.title}</div>
            <div style={{fontSize: 20, fontWeight: 700, color: accent, fontFamily: MONO}}>{row.value}</div>
            <div style={{fontSize: 18, color: MUTED}}>{row.detail}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── DashboardScene ────────────────────────────────────────────────
const DashboardScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, title, summary, stats, bullets, cards} = chapter;
  const metrics = stats ?? cards?.map(c => ({label: c.title, value: c.value, detail: c.detail}))
                ?? bullets.slice(0, 4).map((b, i) => ({label: b, value: `${(i + 1) * 23}`, detail: undefined}));
  const colors = [accent, '#60a5fa', '#34d399', '#f59e0b'];

  return (
    <AbsoluteFill style={{background: BG, color: TEXT, fontFamily: SANS, padding: '110px 70px 0'}}>
      <ChartHeader title={title} subtitle={chapter.kicker} accent={accent} />
      <div style={{fontSize: 18, color: MUTED, marginBottom: 20}}>{summary}</div>

      {/* KPI cards */}
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28}}>
        {metrics.slice(0, 4).map((m, i) => (
          <div key={i} style={{
            background: SURFACE, border: `1px solid ${BORDER}`, borderTop: `3px solid ${colors[i % 4]}`,
            borderRadius: 8, padding: '20px 22px',
            opacity: interpolate(frame, [i * 6, 20 + i * 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
            transform: `translateY(${interpolate(frame, [i * 6, 20 + i * 6], [16, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
          }}>
            <div style={{fontSize: 12, color: MUTED, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8}}>{m.label}</div>
            <div style={{fontSize: 40, fontWeight: 700, color: colors[i % 4], fontFamily: MONO}}>{m.value}</div>
            {m.detail ? <div style={{fontSize: 14, color: MUTED, marginTop: 4}}>{m.detail}</div> : null}
          </div>
        ))}
      </div>

      {/* Mini bar chart with remaining bullets */}
      <div style={{background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 8, padding: '20px 24px', flex: 1}}>
        <div style={{fontSize: 13, color: MUTED, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 16, fontFamily: MONO}}>
          要点分析
        </div>
        <BarChart
          data={bullets.slice(0, 6).map((b, i) => ({
            label: b.slice(0, 6),
            value: 20 + (i + 1) * 12,
            color: colors[i % 4],
          }))}
          accent={accent}
          width={1540}
          height={260}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── Main export ───────────────────────────────────────────────────
export const DataTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  switch (variant) {
    case 'donut':     return <DonutScene     {...props} />;
    case 'line':      return <LineScene      {...props} />;
    case 'table':     return <TableScene     {...props} />;
    case 'dashboard': return <DashboardScene {...props} />;
    case 'bar':
    default:          return <BarScene       {...props} />;
  }
};
