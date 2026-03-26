import type {Caption} from '@remotion/captions';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

type CaptionOverlayProps = {
  captions: Caption[];
};

const splitCaption = (text: string): string[] => {
  if (text.length <= 22) {
    return [text];
  }

  const pivot = Math.ceil(text.length / 2);
  const punctuationIndex = text.slice(pivot - 6, pivot + 6).search(/[，。：；、]/u);

  if (punctuationIndex !== -1) {
    const absoluteIndex = pivot - 6 + punctuationIndex + 1;
    return [text.slice(0, absoluteIndex), text.slice(absoluteIndex)];
  }

  return [text.slice(0, pivot), text.slice(pivot)];
};

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({captions}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;
  const activeCaption = captions.find(
    (caption) => currentTimeMs >= caption.startMs && currentTimeMs < caption.endMs,
  );

  if (!activeCaption) {
    return null;
  }

  const fade = interpolate(
    currentTimeMs,
    [activeCaption.startMs, activeCaption.startMs + 200, activeCaption.endMs - 200, activeCaption.endMs],
    [0, 1, 1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 72}}>
      <div
        style={{
          minWidth: 980,
          maxWidth: 1280,
          padding: '24px 34px',
          borderRadius: 28,
          background: 'rgba(3, 8, 16, 0.58)',
          border: '1px solid rgba(255,255,255,0.14)',
          boxShadow: '0 30px 80px rgba(0,0,0,0.35)',
          backdropFilter: 'blur(18px)',
          opacity: fade,
        }}
      >
        {splitCaption(activeCaption.text).map((line) => (
          <div
            key={line}
            style={{
              fontFamily: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif',
              fontSize: 44,
              lineHeight: 1.4,
              fontWeight: 700,
              textAlign: 'center',
              letterSpacing: 1,
              textShadow: '0 4px 24px rgba(0,0,0,0.35)',
            }}
          >
            {line}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
