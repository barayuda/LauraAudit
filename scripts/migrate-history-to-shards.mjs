import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { shardKeyFor } from '../vite-plugins/lib/historyShardStore.js';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(SCRIPT_DIR, '..');

const SOURCES = [
  {
    flatFile: path.join(ROOT_DIR, '.data-laura', 'history.json'),
    shardRoot: path.join(ROOT_DIR, '.data-laura', 'history'),
  },
  {
    flatFile: path.join(ROOT_DIR, 'mcp-server', '.data', 'history.json'),
    shardRoot: path.join(ROOT_DIR, 'mcp-server', '.data', 'history'),
  },
];

export function groupEntriesByShard(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const { relPath } = shardKeyFor(entry);
    if (!groups.has(relPath)) groups.set(relPath, []);
    groups.get(relPath).push(entry);
  }
  return groups;
}

export async function migrateSource({ flatFile, shardRoot }) {
  let raw;
  try {
    raw = await readFile(flatFile, 'utf-8');
  } catch (err) {
    if (err.code === 'ENOENT') return { migrated: 0, skipped: flatFile };
    throw err;
  }

  const entries = JSON.parse(raw);
  const groups = groupEntriesByShard(entries);

  for (const [relPath, shardEntries] of groups) {
    const fullPath = path.join(shardRoot, relPath);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, JSON.stringify(shardEntries, null, 2));
  }

  // Rename last, only after every shard write succeeds, so re-running this
  // script before that point is idempotent (same flat file in -> same
  // shards out), and once renamed a re-run safely no-ops (ENOENT above).
  await rename(flatFile, `${flatFile}.migrated`);

  return { migrated: entries.length, shards: groups.size };
}

async function main() {
  for (const source of SOURCES) {
    const result = await migrateSource(source);
    console.log(source.flatFile, '->', result);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
