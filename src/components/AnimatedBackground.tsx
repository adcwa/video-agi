import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

type AnimatedBackgroundProps = {
  accent: string;
};

export const AnimatedBackground: React.FC<AnimatedBackgroundProps> = ({accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  // Slow pixel-grid scroll
  const gridOffset = interpolate(frame, [0, 600], [0, -64], {
    extrapolateRight: 'extend',
  });
  // Accent glow pulse
  const glowPulse = 0.18 + Math.sin(frame / (fps * 2)) * 0.06;

  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        // Deep dark pixel background
        background: '#050b12',
        imageRendering: 'pixelated',
      }}
    >
      {/* Pixel grid — 16px cells, crisp lines */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.055) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
          transform: `translateY(${gridOffset % 16}px)`,
        }}
      />

      {/* Coarser 64px accent grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(${accent}22 1px, transparent 1px), linear-gradient(90deg, ${accent}22 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
          transform: `translateY(${(gridOffset * 0.5) % 64}px)`,
        }}
      />

      {/* Corner accent glow — top-left */}
      <div
        style={{
          position: 'absolute',
          width: 480,
          height: 480,
          top: -120,
          left: -120,
          background: `radial-gradient(circle, ${accent} 0%, transparent 68%)`,
          opacity: glowPulse,
        }}
      />

      {/* Corner accent glow — bottom-right */}
      <div
        style={{
          position: 'absolute',
          width: 360,
          height: 360,
          bottom: -80,
          right: -60,
          background: `radial-gradient(circle, ${accent} 0%, transparent 68%)`,
          opacity: glowPulse * 0.6,
        }}
      />

      {/* Bottom vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(5,11,18,0.1) 0%, rgba(5,11,18,0) 30%, rgba(5,11,18,0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
