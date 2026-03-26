import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

type AnimatedBackgroundProps = {
  accent: string;
};

const orbStyle = (color: string, size: number, left: string, top: string, opacity: number) => ({
  position: 'absolute' as const,
  width: size,
  height: size,
  left,
  top,
  borderRadius: '50%',
  background: `radial-gradient(circle, ${color} 0%, rgba(255,255,255,0) 70%)`,
  filter: 'blur(30px)',
  opacity,
});

export const AnimatedBackground: React.FC<AnimatedBackgroundProps> = ({accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const driftA = Math.sin(frame / (fps * 1.5)) * 40;
  const driftB = Math.cos(frame / (fps * 1.8)) * 55;
  const gridOffset = interpolate(frame, [0, 600], [0, -200], {
    extrapolateRight: 'extend',
  });

  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        background:
          'radial-gradient(circle at top left, rgba(255,255,255,0.08), transparent 32%), linear-gradient(135deg, #08111c 0%, #071e31 44%, #0a1325 100%)',
      }}
    >
      <div
        style={{
          ...orbStyle(accent, 620, '-6%', '8%', 0.26),
          transform: `translate(${driftA}px, ${-driftB}px)`,
        }}
      />
      <div
        style={{
          ...orbStyle('#3FA7D6', 520, '67%', '-4%', 0.2),
          transform: `translate(${driftB}px, ${driftA}px)`,
        }}
      />
      <div
        style={{
          ...orbStyle('#F7B801', 460, '48%', '62%', 0.12),
          transform: `translate(${-driftA}px, ${driftB}px)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: -220,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '88px 88px',
          transform: `perspective(1500px) rotateX(72deg) translateY(${gridOffset}px)`,
          transformOrigin: 'top center',
          opacity: 0.18,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(5,8,18,0.18) 0%, rgba(5,8,18,0.05) 28%, rgba(5,8,18,0.38) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
