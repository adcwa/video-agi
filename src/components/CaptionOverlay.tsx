import type {Caption} from '@remotion/captions';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_PIXEL_CJK, FONT_PIXEL_EN} from '../fonts';

type CaptionOverlayProps = {
  captions: Caption[];
  signature?: string;
};

// Pixel font stack — loaded via @remotion/google-fonts in src/fonts.ts
const pixelFont = `"${FONT_PIXEL_EN}", "Courier New", monospace`;
const pixelFontCJK = `"${FONT_PIXEL_CJK}", "Courier New", monospace`;

const splitCaption = (text: string): string[] => {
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

// Blinking cursor that flashes every ~16 frames
const BlinkCursor: React.FC = () => {
  const frame = useCurrentFrame();
  const visible = Math.floor(frame / 16) % 2 === 0;
  return (
    <span
      style={{
        display: 'inline-block',
        width: 12,
        height: 28,
        background: visible ? 'rgba(255,255,255,0.85)' : 'transparent',
        verticalAlign: 'middle',
        marginLeft: 4,
      }}
    />
  );
};

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({captions, signature = '> AI_之一'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;
  const activeCaption = captions.find(
    (caption) => currentTimeMs >= caption.startMs && currentTimeMs < caption.endMs,
  );

  const fade = activeCaption
    ? interpolate(
        currentTimeMs,
        [activeCaption.startMs, activeCaption.startMs + 120, activeCaption.endMs - 120, activeCaption.endMs],
        [0, 1, 1, 0],
        {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
      )
    : 0;

  return (
    <AbsoluteFill style={{imageRendering: 'pixelated'}}>

      {/* Scanline overlay — subtle CRT effect */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.07) 0px, rgba(0,0,0,0.07) 1px, transparent 1px, transparent 4px)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Signature — bottom-left, pixel prompt style */}
      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: 24,
          fontFamily: pixelFont,
          fontSize: 13,
          letterSpacing: 1,
          color: 'rgba(0,255,136,0.55)',
          textShadow: '0 0 8px rgba(0,255,136,0.4)',
          zIndex: 10,
        }}
      >
        {signature}
      </div>

      {/* Caption — bottom-center, pixel style */}
      {activeCaption && (
        <div
          style={{
            position: 'absolute',
            bottom: 22,
            left: '10%',
            right: '10%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            opacity: fade,
            zIndex: 10,
          }}
        >
          {/* Pixel bracket decoration above text */}
          <div
            style={{
              fontFamily: pixelFont,
              fontSize: 11,
              color: 'rgba(255,255,255,0.25)',
              letterSpacing: 8,
              marginBottom: 2,
            }}
          >
            {'[ -- ]'}
          </div>

          {splitCaption(activeCaption.text).map((line, i) => (
            <div
              key={line}
              style={{
                fontFamily: pixelFontCJK,
                fontSize: 32,
                lineHeight: 1.6,
                fontWeight: 400,
                textAlign: 'center',
                letterSpacing: 3,
                color: '#ffffff',
                // Pixel drop-shadow: hard offset, no blur
                textShadow: '2px 2px 0px rgba(0,0,0,0.9), 4px 4px 0px rgba(0,0,0,0.4)',
              }}
            >
              {line}
              {/* Blinking cursor only on last line */}
              {i === splitCaption(activeCaption.text).length - 1 && <BlinkCursor />}
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
