/**
 * resolve-composition.mjs
 *
 * Reads the workspace registry from workspaces/registry.json — the single
 * source of truth shared by Root.tsx, the studio server, and render scripts.
 */

import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const cwd = process.cwd();
export const REGISTRY_PATH = path.join(cwd, 'workspaces', 'registry.json');

/**
 * Read and parse workspaces/registry.json.
 * Returns an array of { compositionId, slug, label } objects.
 */
export async function readWorkspacesRegistry() {
  const raw = await readFile(REGISTRY_PATH, 'utf8');
  return JSON.parse(raw);
}

/**
 * Persist the registry array back to workspaces/registry.json.
 */
export async function writeWorkspacesRegistry(entries) {
  await writeFile(REGISTRY_PATH, JSON.stringify(entries, null, 2) + '\n');
}

/**
 * Return the compositionId for a slug, or null if not found.
 */
export async function resolveCompositionId(slug) {
  const entries = await readWorkspacesRegistry();
  const entry = entries.find(e => e.slug === slug);
  return entry?.compositionId ?? null;
}
