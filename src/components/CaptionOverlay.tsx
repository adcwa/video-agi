import type {Caption} from '@remotion/captions';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

type CaptionOverlayProps = {
  captions: Caption[];
  signature?: string;
};

const splitCaption = (text: string): string[] => {
  // Allow up to ~36 chars on one line before splitting (80% of 1920px ≈ 38 CJK chars)
  if (text.length <= 36) {
    return [text];
  }

  const pivot = Math.ceil(text.length / 2);
  const punctuationIndex = text.slice(pivot - 8, pivot + 8).search(/[，。：；、]/u);

  if (punctuationIndex !== -1) {
    const absoluteIndex = pivot - 8 + punctuationIndex + 1;
    return [text.slice(0, absoluteIndex), text.slice(absoluteIndex)];
  }

  return [text.slice(0, pivot), text.slice(pivot)];
};

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({captions, signature = 'AI 之一'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;
  const activeCaption = captions.find(
    (caption) => currentTimeMs >= caption.startMs && currentTimeMs < caption.endMs,
  );

  const fade = activeCaption
    ? interpolate(
        currentTimeMs,
        [activeCaption.startMs, activeCaption.startMs + 200, activeCaption.endMs - 200, activeCaption.endMs],
        [0, 1, 1, 0],
        {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
      )
    : 0;

  return (
    <AbsoluteFill>
      {/* Signature — always visible, bottom-left */}
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 20,
          fontFamily: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif',
          fontSize: 18,
          fontWeight: 500,
          letterSpacing: 2,
          color: 'rgba(255,255,255,0.38)',
        }}
      >
        {signature}
      </div>

      {/* Caption — bottom-center, no background */}
      {activeCaption && (
        <div
          style={{
            position: 'absolute',
            bottom: 18,
            left: '10%',
            right: '10%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: fade,
          }}
        >
          {splitCaption(activeCaption.text).map((line) => (
            <div
              key={line}
              style={{
                fontFamily: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif',
                fontSize: 34,
                lineHeight: 1.5,
                fontWeight: 600,
                textAlign: 'center',
                letterSpacing: 1,
                color: 'rgba(255,255,255,0.92)',
                textShadow: '0 2px 12px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.8)',
              }}
            >
              {line}
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
