/**
 * new-workspace.mjs
 *
 * Scaffold a new video workspace.
 *
 * Usage:
 *   node scripts/new-workspace.mjs <slug> [title] [subtitle]
 *   npm run new:ws -- my-topic "My Video Title" "A short subtitle"
 */

import {mkdir, writeFile, readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';

const cwd = process.cwd();
const [,, slug, title = `New Video – ${slug}`, subtitle = ''] = process.argv;

if (!slug) {
  console.error('Usage: node scripts/new-workspace.mjs <slug> [title] [subtitle]');
  process.exit(1);
}

if (!/^[a-z0-9-]+$/.test(slug)) {
  console.error('Slug must be lowercase alphanumeric with hyphens only.');
  process.exit(1);
}

const wsRoot = path.join(cwd, 'workspaces', slug);
if (existsSync(wsRoot)) {
  console.error(`Workspace "${slug}" already exists at ${wsRoot}`);
  process.exit(1);
}

// --- Create directories ---
await mkdir(path.join(wsRoot, 'generated'), {recursive: true});
await mkdir(path.join(cwd, 'public', 'workspaces', slug, 'generated'), {recursive: true});
await mkdir(path.join(cwd, 'outputs', slug), {recursive: true});

// --- Template narration-script.json ---
const template = {
  title,
  subtitle,
  captionSignature: '> AI_之一',  // ← Default signature, can be customized
  template: 'universal',
  voiceProvider: 'doubao',
  tts: {
    encoding: 'mp3',
    rate: 24000,
    speedRatio: 1.08,
    volumeRatio: 1,
    pitchRatio: 1,
    silenceDuration: 0,
    language: 'cn',
    emotion: '通用',
    gapMs: 200,
    endPadMs: 900,
  },
  segments: [
    {chapterId: 'intro', text: '在这里写第一句话。'},
    {chapterId: 'intro', text: '在这里写第二句话。'},
  ],
  chapters: [
    {
      id: 'intro',
      index: '00',
      title: '介绍',
      kicker: '开篇',
      summary: '视频开篇摘要。',
      bullets: ['要点一', '要点二'],
      accent: '#F25F4C',
      variant: 'hero',
      layout: 'hero',
      backgroundStyle: 'mesh',
      elements: [
        {type: 'badge', text: '开篇', region: 'hero'},
        {type: 'headline', title: '介绍', text: '视频开篇摘要。', region: 'hero'},
        {type: 'bullet-list', region: 'left', items: [{label: '要点一'}, {label: '要点二'}]},
        {type: 'cards', region: 'right', items: [{title: '数据一', value: '???', detail: '说明'}]},
      ],
      cards: [
        {title: '数据一', value: '???', detail: '说明'},
      ],
    },
  ],
};

await writeFile(
  path.join(wsRoot, 'narration-script.json'),
  JSON.stringify(template, null, 2),
);

// --- Update Root.tsx WORKSPACES registry ---
const rootPath = path.join(cwd, 'src', 'Root.tsx');
const rootSrc = await readFile(rootPath, 'utf8');
const compositionId = slug.charAt(0).toUpperCase() + slug.slice(1);

const marker = '  // Add more workspaces here ↓';
if (rootSrc.includes(marker)) {
  const entry = `  {compositionId: '${compositionId}', slug: '${slug}', label: '${title}'},\n`;
  const updated = rootSrc.replace(marker, entry + marker);
  await writeFile(rootPath, updated);
  console.log(`✅  Registered "${compositionId}" in src/Root.tsx`);
} else {
  console.warn('⚠️  Could not auto-register workspace in Root.tsx. Add it manually.');
}

console.log(`\n✅  Workspace "${slug}" created at workspaces/${slug}/`);
console.log(`\nNext steps:`);
console.log(`  1. Edit workspaces/${slug}/narration-script.json`);
console.log(`  2. node scripts/build-assets.mjs ${slug}`);
console.log(`  3. npm run preview   (Studio shows composition "${compositionId}")`);
console.log(`  4. node scripts/render-workspace.mjs ${slug}`);
