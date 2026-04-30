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

// Blinking cursor that flashes every ~16 frames
const BlinkCursor: React.FC = () => {
  const frame = useCurrentFrame();
  const visible = Math.floor(frame / 16) % 2 === 0;
  return (
    <span
      style={{
        display: 'inline-block',
        width: 12,
        height: 22,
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

  const captionText = activeCaption?.text.trim() ?? '';

  // Keep captions compact and predictable: fixed size, natural wrap, at most two lines.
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
            left: '4%',
            right: '4%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: fade,
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontFamily: pixelFontCJK,
              fontSize: 24,
              lineHeight: 1.34,
              fontWeight: 400,
              textAlign: 'center',
              letterSpacing: 0,
              color: '#ffffff',
              background: 'rgba(0,0,0,0.68)',
              padding: '6px 18px 7px',
              borderRadius: 4,
              textShadow: '2px 2px 0px rgba(0,0,0,0.9)',
              backdropFilter: 'blur(2px)',
              maxWidth: '100%',
              overflow: 'hidden',
              whiteSpace: 'normal',
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: 2,
            }}
          >
            {captionText}
            <BlinkCursor />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
