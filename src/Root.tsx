import {Composition, staticFile} from 'remotion';
import type {Caption} from '@remotion/captions';
import type {CalculateMetadataFunction} from 'remotion';
import React from 'react';
import {AIQualitySecurityVideo} from './Video';
import type {VideoProps, ChapterTiming, Chapter, VideoMeta} from './Video';

// ---------------------------------------------------------------------------
// Workspace registry
//
// Each entry maps a Remotion composition ID to the generated data files for
// that workspace.  Add a new entry here whenever you add a new workspace under
// workspaces/<slug>/.
// ---------------------------------------------------------------------------
type WorkspaceEntry = {
  /** Remotion composition ID — must be unique and URL-safe */
  compositionId: string;
  /** Workspace slug matching the directory under workspaces/<slug>/ */
  slug: string;
  /** Human-readable label shown in the Studio sidebar */
  label: string;
};

const WORKSPACES: WorkspaceEntry[] = [
  {compositionId: 'Symphony',    slug: 'symphony',    label: 'Symphony'},
  {compositionId: 'Paperclip',   slug: 'paperclip',   label: 'Paperclip'},
  {compositionId: 'Harness',     slug: 'harness',     label: 'Harness Engineering'},
  {compositionId: 'Ttt',         slug: 'ttt',         label: 'ttt'},
  {compositionId: 'Superpowers', slug: 'superpowers', label: 'SuperPower'},
  {compositionId: 'Testai-agi', slug: 'testai-agi', label: '测试 AI'},
  {compositionId: 'Lglr', slug: 'lglr', label: 'New Video – lglr'},
  // Add more workspaces here ↓
];

// ---------------------------------------------------------------------------
// Placeholder default props — used before calculateMetadata resolves.
// These values are overwritten by calculateMetadata at render/preview time.
// ---------------------------------------------------------------------------
const PLACEHOLDER_PROPS: VideoProps = {
  title: '',
  subtitle: '',
  workspace: '',
  captions: [],
  chapterTimings: [],
  chapters: [],
  narrationFile: '',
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
      {title: string; subtitle: string; chapters: Chapter[]},
      VideoMeta,
      Caption[],
    ] = await Promise.all([scriptRes.json(), metaRes.json(), captionsRes.json()]);

    const narrationFile = staticFile(`${base}/narration.m4a`);

    return {
      fps: meta.fps,
      durationInFrames: meta.durationInFrames,
      props: {
        title: script.title,
        subtitle: script.subtitle,
        workspace: slug,
        captions,
        chapterTimings: meta.chapters as ChapterTiming[],
        chapters: script.chapters as Chapter[],
        narrationFile,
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

