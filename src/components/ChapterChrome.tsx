import {AbsoluteFill} from 'remotion';

type Chapter = {
  id: string;
  index: string;
  title: string;
  kicker: string;
  accent: string;
};

type ChapterChromeProps = {
  progress: number;
  activeChapterId: string;
  chapters: Chapter[];
};

export const ChapterChrome: React.FC<ChapterChromeProps> = ({
  progress,
  activeChapterId,
  chapters,
}) => {
  const activeChapter = chapters.find((chapter) => chapter.id === activeChapterId) ?? chapters[0];

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: 30,
          left: 36,
          right: 36,
          height: 6,
          borderRadius: 999,
          background: 'rgba(255,255,255,0.08)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${Math.max(0, Math.min(1, progress)) * 100}%`,
            height: '100%',
            borderRadius: 999,
            background: `linear-gradient(90deg, ${activeChapter.accent}, rgba(255,255,255,0.92))`,
          }}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          top: 62,
          left: 46,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div
          style={{
            fontSize: 18,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 3,
            color: 'rgba(255,255,255,0.56)',
          }}
        >
          {activeChapter.kicker}
        </div>
        <div
          style={{
            fontSize: 30,
            fontWeight: 700,
            color: 'rgba(255,255,255,0.92)',
            fontFamily: '"Avenir Next", "PingFang SC", sans-serif',
          }}
        >
          {activeChapter.index} / {activeChapter.title}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          right: 46,
          top: 58,
          display: 'flex',
          gap: 10,
        }}
      >
        {chapters.map((chapter) => (
          <div
            key={chapter.id}
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              background:
                chapter.id === activeChapterId ? chapter.accent : 'rgba(255,255,255,0.14)',
              boxShadow:
                chapter.id === activeChapterId
                  ? `0 0 24px ${chapter.accent}`
                  : 'none',
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
