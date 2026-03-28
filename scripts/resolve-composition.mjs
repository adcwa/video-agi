/**
 * resolve-composition.mjs
 *
 * Reads the WORKSPACES registry from src/Root.tsx and returns the
 * compositionId for a given workspace slug.
 *
 * This is the single source of truth so that render scripts and the
 * studio API server always use the same ID as Remotion itself.
 */

import {readFile} from 'node:fs/promises';
import path from 'node:path';

const cwd = process.cwd();
const ROOT_TSX = path.join(cwd, 'src', 'Root.tsx');

/**
 * Parse the WORKSPACES array literal from Root.tsx.
 * Returns an array of { compositionId, slug, label } objects.
 *
 * Uses a simple regex — robust enough for the known format:
 *   {compositionId: 'Foo', slug: 'foo', label: 'Foo Label'},
 */
export async function readWorkspacesRegistry() {
  const src = await readFile(ROOT_TSX, 'utf8');

  const entries = [];
  // Match each object literal inside the WORKSPACES array
  const entryRe = /\{\s*compositionId:\s*'([^']+)'\s*,\s*slug:\s*'([^']+)'\s*,\s*label:\s*'([^']*)'\s*\}/g;
  let m;
  while ((m = entryRe.exec(src)) !== null) {
    entries.push({compositionId: m[1], slug: m[2], label: m[3]});
  }
  return entries;
}

/**
 * Return the compositionId for a slug, or null if not found.
 */
export async function resolveCompositionId(slug) {
  const entries = await readWorkspacesRegistry();
  const entry = entries.find(e => e.slug === slug);
  return entry?.compositionId ?? null;
}
