import type {Caption} from '@remotion/captions';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_PIXEL_CJK, FONT_PIXEL_EN} from '../fonts';

type CaptionOverlayProps = {
  captions: Caption[];
  signature?: string;
  /**
   * Distance from the bottom of the frame where captions are anchored.
   * Use a larger value (e.g. 130) for templates with letterbox bars or bottom chrome.
   * Default: 30 (just above the very bottom edge).
   */
  bottomOffset?: number;
};

// Pixel font stack — loaded via @remotion/google-fonts in src/fonts.ts
const pixelFont = `"${FONT_PIXEL_EN}", "Courier New", monospace`;
const pixelFontCJK = `"${FONT_PIXEL_CJK}", "Courier New", monospace`;
const DEFAULT_SIGNATURE = '> AI_之一';

const getCookieSignature = () => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)video_caption_signature=([^;]*)/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
};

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

export const CaptionOverlay: React.FC<CaptionOverlayProps> = ({captions, signature, bottomOffset = 30}) => {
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

  // Caption block height: up to 2 lines × 50px (32px font + line-height) + decoration 24px
  // We anchor the BOTTOM of the caption block at bottomOffset
  const captionBottom = bottomOffset;

  // Signature priority:
  // 1. Explicit signature prop (from narration-script.json)
  // 2. Cookie value (user preference)
  // 3. Default fallback
  const resolvedSignature = signature?.trim() || getCookieSignature() || DEFAULT_SIGNATURE;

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

      {/* Signature — top-right, pixel prompt style */}
      <div
        style={{
          position: 'absolute',
          top: 24,  // ← Changed from bottom-left to top-right
          right: 60,
          fontFamily: pixelFont,
          fontSize: 16,
          fontWeight: 500,
          letterSpacing: 1,
          color: '#D6AB4B',
          // textShadow: '0 0 10px rgba(0,255,136,0.5)',
          zIndex: 10,
        }}
      >
        {resolvedSignature}
      </div>

      {/* Caption — bottom-center with semi-opaque background pill for legibility */}
      {activeCaption && (
        <div
          style={{
            position: 'absolute',
            bottom: captionBottom,
            left: '6%',
            right: '6%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            opacity: fade,
            zIndex: 10,
          }}
        >
          {splitCaption(activeCaption.text).map((line, i) => (
            <div
              key={line}
              style={{
                fontFamily: pixelFontCJK,
                fontSize: 34,
                lineHeight: 1.55,
                fontWeight: 500,
                textAlign: 'center',
                letterSpacing: 2,
                color: '#ffffff',
                // Semi-transparent background pill for maximum legibility on any template
                background: 'rgba(0,0,0,0.72)',
                padding: '6px 24px 8px',
                borderRadius: 4,
                // Hard pixel drop-shadow
                textShadow: '2px 2px 0px rgba(0,0,0,0.9)',
                backdropFilter: 'blur(2px)',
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
