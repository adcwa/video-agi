import {Audio, AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Caption} from '@remotion/captions';
import captions from './data/generated/captions.json';
import narration from './data/narration-script.json';
import videoMeta from './data/generated/video-meta.json';
import {AnimatedBackground} from './components/AnimatedBackground';
import {CaptionOverlay} from './components/CaptionOverlay';
import {ChapterChrome} from './components/ChapterChrome';
import {renderSceneByVariant} from './components/Scenes';

type VideoProps = {
  title: string;
  subtitle: string;
};

type ChapterTiming = {
  id: string;
  startMs: number;
  endMs: number;
  startFrame: number;
  endFrame: number;
};

const chapterMap = new Map(narration.chapters.map((chapter) => [chapter.id, chapter]));

export const AIQualitySecurityVideo: React.FC<VideoProps> = ({title, subtitle}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;
  const chapterTimings = videoMeta.chapters as ChapterTiming[];
  const typedCaptions = captions as Caption[];
  const activeChapter = chapterTimings.find(
    (chapter) => currentTimeMs >= chapter.startMs && currentTimeMs < chapter.endMs,
  ) ?? chapterTimings.at(-1);

  return (
    <AbsoluteFill style={{backgroundColor: '#07111F', color: 'white'}}>
      <AnimatedBackground accent={chapterMap.get(activeChapter?.id ?? 'intro')?.accent ?? '#F25F4C'} />
      <Audio src={staticFile('generated/narration.m4a')} />

      {chapterTimings.map((timing) => {
        const chapter = chapterMap.get(timing.id);

        if (!chapter) {
          return null;
        }

        return (
          <Sequence
            key={timing.id}
            from={timing.startFrame}
            durationInFrames={Math.max(1, timing.endFrame - timing.startFrame)}
          >
            {renderSceneByVariant({
              chapter,
              title,
              subtitle,
            })}
          </Sequence>
        );
      })}

      <ChapterChrome
        progress={frame / Math.max(1, videoMeta.durationInFrames - 1)}
        activeChapterId={activeChapter?.id ?? 'intro'}
        chapters={narration.chapters}
      />
      <CaptionOverlay captions={typedCaptions} />
    </AbsoluteFill>
  );
};
