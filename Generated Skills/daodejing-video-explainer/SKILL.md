---
name: daodejing-video-explainer
description: Build consistent Remotion preview assets for a chapter-by-chapter 《道德经》 video explainer. Use this skill whenever the user asks to generate, preview, rebuild, or extend Dao De Jing / 道德经 videos, chapters, introductions, narration, Doubao voice settings, classical background music, or multi-track audio. This skill preserves original text and translation, keeps notes out of the video, hides duplicate subtitles, and enforces a consistent warm classical Tao style across chapters.
---

# Daodejing Video Explainer

Use this skill to create or extend a chapter-by-chapter 《道德经》 video series in this Remotion project. The goal is consistency: every chapter should look, sound, and build like the approved template.

## Bundled reference

The full source text and translation are bundled at:

```text
references/daodejing.md
```

Read this reference when the user asks for a specific chapter, a range of chapters, or the complete 81-chapter series. It is a large source file, so load only the chapter sections needed for the current task. The top of the file may include user planning notes from the original project brief; treat those as guidance only, not as visible chapter content. For video panels, extract only the actual `原文` and `译文` for the requested chapter unless the user asks for an introduction or commentary.

## Core contract

Create preview-ready assets, not final MP4, unless the user explicitly asks to render MP4.

Preserve the user's source text exactly where required:
- Keep `原文` complete.
- Keep `译文` complete.
- Add commentary only when the user explicitly asks for it.
- Treat user notes, pronunciation hints, and implementation instructions as production guidance, not visible video content.
- Do not put `备注`, prompt instructions, source URLs, research notes, or pronunciation notes into on-screen body text.

Default preview behavior:
- Build workspace assets.
- Let the user preview in Remotion Studio.
- Do not render full MP4 unless explicitly approved.

## Approved template settings

Use these settings as the baseline for the 《道德经》 series:

```json
{
  "template": "tao",
  "captionSignature": "道德经",
  "voiceProvider": "doubao",
  "showCaptions": false,
  "backgroundMusic": true,
  "backgroundMusicFile": "docs/music/高山流水.mp3",
  "tts": {
    "encoding": "mp3",
    "rate": 24000,
    "speedRatio": 1,
    "volumeRatio": 1,
    "pitchRatio": 1,
    "silenceDuration": 0,
    "language": "cn",
    "emotion": "通用",
    "gapMs": 500,
    "endPadMs": 1200,
    "voiceType": "BV701_V2_streaming"
  }
}
```

Audio rules:
- Use Doubao voice `BV701_V2_streaming`.
- Use speed ratio `1.0`.
- Use segment gap `500ms`.
- Use `docs/music/高山流水.mp3` as the background source.
- Keep narration and background as separate Remotion `<Audio>` tracks in preview.
- Generate `public/workspaces/<slug>/background.m4a` from the configured background file.
- Do not pre-mix background into `narration.m4a`; that hides the track and makes debugging harder.
- In final Remotion MP4 renders, expect Remotion/ffmpeg to mix multiple `<Audio>` elements into one output audio stream. That is normal; source-level preview remains multi-track.

Recommended background volume in `src/Video.tsx`:

```tsx
<Audio src={narrationFile} />
{backgroundMusicFile ? <Audio src={backgroundMusicFile} volume={0.72} loop /> : null}
```

## Visual style

Use the existing `tao` template style:
- Warm classical palette.
- Parchment / 宣纸 feeling.
- Clean hierarchy.
- Readable Chinese text.
- Avoid excessive decorative elements.
- Avoid keyword overlays when body text is already present.

For chapter text pages, use one chapter/page scene with two stacked panels:
- Top panel: `原文`
- Bottom panel: `译文`

For introduction pages, use a separate chapter before chapter one:
- Top panel: `简介`
- Bottom panel: `导读`

Do not split original and translation into two separate pages unless the user specifically requests that.

## Workspace structure

For a chapter workspace, use this shape:

```text
workspaces/<slug>/narration-script.json
workspaces/<slug>/generated/
public/workspaces/<slug>/narration-script.json
public/workspaces/<slug>/narration.m4a
public/workspaces/<slug>/background.m4a
public/workspaces/<slug>/generated/captions.json
public/workspaces/<slug>/generated/video-meta.json
outputs/<slug>/subtitles.srt
outputs/<slug>/transcript.md
```

Register the workspace in `workspaces/registry.json` if it needs a Remotion composition.

## Script authoring pattern

Each `narration-script.json` should have:

```json
{
  "title": "老子《道德经》全文及译文",
  "subtitle": "简介 + 第一章 · 原文与译文",
  "captionSignature": "道德经",
  "template": "tao",
  "voiceProvider": "doubao",
  "backgroundMusic": true,
  "backgroundMusicFile": "docs/music/高山流水.mp3",
  "tts": {
    "voiceType": "BV701_V2_streaming",
    "speedRatio": 1,
    "gapMs": 500
  },
  "showCaptions": false,
  "segments": [],
  "chapters": []
}
```

Use `segments` for narration only. Keep `chapters[].panels` as the on-screen source of truth.

For a standard chapter:

```json
{
  "id": "ch01",
  "index": "01",
  "title": "道可道，非常道",
  "kicker": "道德经 · 第一章",
  "summary": "",
  "bullets": [],
  "accent": "#B84A2C",
  "variant": "paired",
  "layout": "focus",
  "backgroundStyle": "aurora",
  "panels": [
    {"title": "原文", "body": "完整原文"},
    {"title": "译文", "body": "完整译文"}
  ],
  "elements": []
}
```

Narration may read title, original, and translation, but should not invent a second explanation of the translation unless requested.

## Pronunciation handling

Honor pronunciation notes during TTS wording, but do not display them. Examples:
- `恶` in “所恶” means 厌恶, read `wù`.
- `徼` in “观其徼” read `jiào`.

If a chapter includes known polyphones, consider adjusting narration text with spacing or punctuation only if it helps the TTS read correctly. Do not alter on-screen original text.

## Build workflow

After updating a workspace, run:

```bash
FFMPEG_PATH=/opt/homebrew/bin/ffmpeg FFPROBE_PATH=/opt/homebrew/bin/ffprobe node scripts/build-assets.mjs <slug>
```

Then verify the generated audio files:

```bash
for f in public/workspaces/<slug>/narration.m4a public/workspaces/<slug>/background.m4a; do
  echo "== $f =="
  ffprobe -hide_banner -show_entries format=duration -of default=nw=1:nk=1 "$f" 2>/dev/null
  ffmpeg -hide_banner -i "$f" -af volumedetect -f null - 2>&1 | rg "mean_volume|max_volume"
done
```

Also run:

```bash
npm run lint
```

Successful verification should show:
- `doubaoVoiceType` is `BV701_V2_streaming`.
- `speedRatio` is `1`.
- `gapMs` is `500`.
- `narration.m4a` and `background.m4a` have the same or near-identical duration.
- Both files have non-silent `mean_volume` / `max_volume` results.

## Preview workflow

Use Remotion Studio for review:

```bash
npm run preview
```

Open the composition for the target workspace, for example `DaodejingCh01`.

If a short technical sample is needed to verify output audio, render only a small frame range:

```bash
npx remotion render src/index.ts <CompositionId> outputs/<slug>/audio-track-check.mp4 --frames=0-300 --overwrite --log=warn
```

This short render is for technical validation only. Do not treat it as the final deliverable.

## Common failure modes

If the user says “背景声音听不到” or “音轨看不到波形”:
1. Check that `src/Video.tsx` includes both narration and background `<Audio>` elements.
2. Check that `scripts/build-assets.mjs` creates `background.m4a` without replacing or mixing into `narration.m4a`.
3. Run `ffmpeg -af volumedetect` on both audio files.
4. If the background exists but is too quiet, adjust the Remotion background `<Audio volume={...}>`; do not fake success.
5. Explain clearly whether the issue is source track generation, preview playback, or final MP4 mixing.

If Doubao logs show the wrong voice:
- Confirm `script.tts.voiceType` overrides `.env` voice defaults.
- Print the effective `script.tts.voiceType` in build output, not only `.env`.

## Final response style

When reporting completion, include:
- Workspace slug.
- Composition ID if relevant.
- Voice type, speed, and gap.
- Background music source.
- Whether captions are hidden.
- Audio verification results.
- Preview instruction.

Keep it concise and factual. The user values proof over optimistic claims.
