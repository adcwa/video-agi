import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {FONT_PIXEL_CJK, FONT_PIXEL_EN} from '../fonts';

type Chapter = {
  id: string;
  index: string;
  title: string;
  kicker: string;
  accent: string;
};

type ChapterChromeProps = {
  progress?: number;
  activeChapterId: string;
  chapters: Chapter[];
};

const pixelFont = `"${FONT_PIXEL_EN}", "Courier New", monospace`;

export const ChapterChrome: React.FC<ChapterChromeProps> = ({
  progress,
  activeChapterId,
  chapters,
}) => {
  const frame = useCurrentFrame();
  const activeChapter = chapters.find((chapter) => chapter.id === activeChapterId) ?? chapters[0];
  // Blinking colon in header, every 20 frames
  const colonVisible = Math.floor(frame / 20) % 2 === 0;
  const pct = Math.max(0, Math.min(1, progress ?? 0));

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>

      {/* ── Progress bar: pixelated block segments ── */}
      <div
        style={{
          position: 'absolute',
          top: 28,
          left: 36,
          right: 36,
          height: 8,
          background: 'rgba(255,255,255,0.06)',
          // Pixel look: no radius, hard edges
          imageRendering: 'pixelated',
        }}
      >
        {/* Filled portion in 4px increments */}
        <div
          style={{
            width: `${pct * 100}%`,
            height: '100%',
            background: activeChapter.accent,
            boxShadow: `0 0 10px ${activeChapter.accent}`,
            // Step the width to multiples of 4px for true pixel feel
            imageRendering: 'pixelated',
          }}
        />
        {/* Tick marks every 12.5% (one per chapter roughly) */}
        {[1,2,3,4,5,6,7].map((i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: 0,
              left: `${(i / 8) * 100}%`,
              width: 2,
              height: '100%',
              background: 'rgba(0,0,0,0.6)',
            }}
          />
        ))}
      </div>

      {/* ── Chapter label — pixel font, top-left ── */}
      <div
        style={{
          position: 'absolute',
          top: 54,
          left: 36,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {/* kicker line */}
        <div
          style={{
            fontFamily: pixelFont,
            fontSize: 11,
            letterSpacing: 2,
            color: activeChapter.accent,
            textShadow: `0 0 8px ${activeChapter.accent}88`,
          }}
        >
          {`// ${activeChapter.kicker.toUpperCase()}`}
        </div>
        {/* chapter index + title */}
        <div
          style={{
            fontFamily: `"${FONT_PIXEL_CJK}", "Courier New", monospace`,
            fontSize: 22,
            letterSpacing: 2,
            color: 'rgba(255,255,255,0.90)',
            textShadow: '2px 2px 0px rgba(0,0,0,0.8)',
          }}
        >
          <span style={{color: activeChapter.accent}}>[{activeChapter.index}]</span>
          <span style={{color: colonVisible ? 'rgba(255,255,255,0.5)' : 'transparent'}}>{' : '}</span>
          {activeChapter.title}
        </div>
      </div>

      {/* ── Chapter dots — square pixels, top-right ── */}
      <div
        style={{
          position: 'absolute',
          right: 36,
          top: 58,
          display: 'flex',
          gap: 8,
          alignItems: 'center',
        }}
      >
        {chapters.map((chapter) => {
          const isActive = chapter.id === activeChapterId;
          return (
            <div
              key={chapter.id}
              style={{
                width: isActive ? 16 : 8,
                height: 8,
                background: isActive ? chapter.accent : 'rgba(255,255,255,0.18)',
                boxShadow: isActive ? `0 0 12px ${chapter.accent}` : 'none',
                // Square — pixel style, no border-radius
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
