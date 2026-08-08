import {Composition, staticFile} from 'remotion';
import type {Caption} from '@remotion/captions';
import type {CalculateMetadataFunction} from 'remotion';
import React from 'react';
import {AIQualitySecurityVideo} from './Video';
import type {VideoProps, VideoTemplate, ChapterTiming, Chapter, VideoMeta} from './Video';
import REGISTRY from '../workspaces/registry.json';

// ---------------------------------------------------------------------------
// Workspace registry
//
// Defined in workspaces/registry.json — edit that file to add/remove
// workspaces.  The studio server also reads and writes that file so you
// never need to touch Root.tsx manually.
// ---------------------------------------------------------------------------
type WorkspaceEntry = {
  /** Remotion composition ID — must be unique and URL-safe */
  compositionId: string;
  /** Workspace slug matching the directory under workspaces/<slug>/ */
  slug: string;
  /** Human-readable label shown in the Studio sidebar */
  label: string;
};

const WORKSPACES: WorkspaceEntry[] = REGISTRY;

const resolveChapterImageUrl = (imageUrl?: string | null) => {
  if (!imageUrl) return undefined;
  if (/^(https?:)?\/\//.test(imageUrl) || imageUrl.startsWith('data:')) {
    return imageUrl;
  }
  const normalized = imageUrl.replace(/^\/+/, '');
  if (
    normalized.startsWith('workspaces/')
    || normalized.startsWith('assets/')
    || normalized.startsWith('generated/')
  ) {
    return staticFile(normalized);
  }
  return imageUrl;
};

// ---------------------------------------------------------------------------
// Placeholder default props — used before calculateMetadata resolves.
// These values are overwritten by calculateMetadata at render/preview time.
// ---------------------------------------------------------------------------
const PLACEHOLDER_PROPS: VideoProps = {
  title: '',
  subtitle: '',
  captionSignature: '',
  workspace: '',
  template: 'default',
  captions: [],
  chapterTimings: [],
  chapters: [],
  narrationFile: '',
  backgroundMusicFile: '',
  showCaptions: true,
};

// ---------------------------------------------------------------------------
// calculateMetadata factory — one per workspace slug.
//
// Remotion calls this BEFORE rendering starts (both in Studio and during CLI
// render).  It fetches the generated JSON and returns the real duration/fps
// and defaultProps, so the composition is always correctly registered.
// ---------------------------------------------------------------------------
const makeCalculateMetadata = (slug: string): CalculateMetadataFunction<VideoProps> =>
  async () => {
    const base = `workspaces/${slug}`;

    const [scriptRes, metaRes, captionsRes] = await Promise.all([
      fetch(staticFile(`${base}/narration-script.json`)),
      fetch(staticFile(`${base}/generated/video-meta.json`)),
      fetch(staticFile(`${base}/generated/captions.json`)),
    ]);

    if (!scriptRes.ok || !metaRes.ok || !captionsRes.ok) {
      throw new Error(
        `Workspace "${slug}" is not built yet. Run: node scripts/build-assets.mjs ${slug}`,
      );
    }

    const [script, meta, captions]: [
      {title: string; subtitle: string; captionSignature?: string; template?: string; backgroundMusic?: boolean; showCaptions?: boolean; chapters: Chapter[]},
      VideoMeta,
      Caption[],
    ] = await Promise.all([scriptRes.json(), metaRes.json(), captionsRes.json()]);

    const chapters = (script.chapters as Chapter[]).map((chapter) => ({
      ...chapter,
      imageUrl: resolveChapterImageUrl(chapter.imageUrl),
    }));

    const narrationFile = staticFile(`${base}/narration.m4a`);
    const backgroundMusicFile = script.backgroundMusic
      ? staticFile(`${base}/background.m4a`)
      : '';

    // Default caption signature if not provided in script
    const defaultSignature = '> AI_之一';

    return {
      fps: meta.fps,
      durationInFrames: meta.durationInFrames,
      props: {
        title: script.title,
        subtitle: script.subtitle,
        captionSignature: script.captionSignature?.trim() || defaultSignature,  // ← Use default if empty
        template: (script.template ?? 'default') as VideoTemplate,
        workspace: slug,
        captions,
        showCaptions: script.showCaptions ?? true,
        chapterTimings: meta.chapters as ChapterTiming[],
        chapters,
        narrationFile,
        backgroundMusicFile,
      },
    };
  };

// ---------------------------------------------------------------------------
// RemotionRoot — registers all workspace compositions.
//
// Each <Composition> is always rendered (no conditional null return) so that
// Remotion can discover it during CLI render.  The real duration/fps/props are
// injected by calculateMetadata which Remotion invokes before any frame is
// rendered.
// ---------------------------------------------------------------------------
export const RemotionRoot: React.FC = () => {
  return (
    <>
      {WORKSPACES.map(({compositionId, slug, label}) => (
        <Composition
          key={slug}
          id={compositionId}
          component={AIQualitySecurityVideo}
          width={1920}
          height={1080}
          fps={30}
          durationInFrames={1}
          defaultProps={PLACEHOLDER_PROPS}
          calculateMetadata={makeCalculateMetadata(slug)}
        />
      ))}
    </>
  );
};
