import {Composition} from 'remotion';
import narration from './data/narration-script.json';
import videoMeta from './data/generated/video-meta.json';
import {AIQualitySecurityVideo} from './Video';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="AIQualitySecurityVideo"
      component={AIQualitySecurityVideo}
      width={1920}
      height={1080}
      fps={videoMeta.fps}
      durationInFrames={videoMeta.durationInFrames}
      defaultProps={{
        title: narration.title,
        subtitle: narration.subtitle,
      }}
    />
  );
};
