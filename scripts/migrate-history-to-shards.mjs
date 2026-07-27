import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { shardKeyFor, readShard } from '../vite-plugins/lib/historyShardStore.js';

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
    // Merge with whatever is already on disk at this shard path rather than
    // blind-overwriting: the live app (appendEntryToShard) may already be
    // writing into this exact shardRoot by the time this one-time migration
    // runs, so a plain overwrite would silently discard those live entries.
    const existing = await readShard(shardRoot, relPath);
    // Dedupe by exact content so re-running this script after a crash that
    // already wrote (some of) these same migrated entries into this shard
    // does not re-append them — only genuinely new entries (e.g. live writes
    // that landed since the last attempt) get added. This keeps a
    // crash-and-rerun before the flat-file rename idempotent even though the
    // merge above now reads shard state that a prior partial attempt may
    // have left behind.
    const seen = new Set(existing.map((entry) => JSON.stringify(entry)));
    const merged = [...existing];
    for (const entry of shardEntries) {
      const key = JSON.stringify(entry);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(entry);
    }
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, JSON.stringify(merged, null, 2));
  }

  // Rename last, only after every shard write succeeds, so re-running this
  // script before that point is idempotent (same flat file in -> same
  // shards out, thanks to the dedupe above), and once renamed a re-run
  // safely no-ops (ENOENT above).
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
