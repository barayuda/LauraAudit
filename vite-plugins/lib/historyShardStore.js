import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

function relPathFor(date, domain) {
  return path.join(date, `${domain}.json`);
}

export function shardKeyFor(entry) {
  const parsedFetchTime = new Date(entry.fetchTime);
  if (isNaN(parsedFetchTime.getTime())) {
    throw new Error('Invalid fetchTime: ' + entry.fetchTime);
  }
  const date = parsedFetchTime.toISOString().slice(0, 10);
  const domain = new URL(entry.url).hostname;
  return { date, domain, relPath: relPathFor(date, domain) };
}

export async function readShard(root, relPath) {
  try {
    return JSON.parse(await readFile(path.join(root, relPath), 'utf-8'));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

export async function listShardsForDate(root, date) {
  try {
    const files = await readdir(path.join(root, date));
    return files.filter((file) => file.endsWith('.json')).map((file) => path.join(date, file));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// Keyed by shard relPath so writes to different shards never wait on each
// other — only two writes to the exact same {date, domain} shard serialize,
// same guarantee as the single global writeQueue this replaces, just scoped
// down to per-shard instead of per-whole-file.
const writeLocks = new Map();
function withShardLock(relPath, fn) {
  const previous = writeLocks.get(relPath) ?? Promise.resolve();
  const settled = previous.then(fn, fn);
  writeLocks.set(
    relPath,
    settled.then(
      () => {},
      () => {}
    )
  );
  return settled;
}

export async function appendEntryToShard(root, entry) {
  const { relPath } = shardKeyFor(entry);
  return withShardLock(relPath, async () => {
    const shard = await readShard(root, relPath);
    shard.push(entry);
    const fullPath = path.join(root, relPath);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, JSON.stringify(shard, null, 2));
    return shard;
  });
}

export function recentDates(days, now = new Date()) {
  const dates = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(now.getTime() - i * 86400000);
    dates.push(day.toISOString().slice(0, 10));
  }
  return dates;
}

export function hostnameOrNull(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export async function collectRecentEntries(roots, { domain = null, limit = Infinity, dayCap = 90, now } = {}) {
  const dates = recentDates(dayCap, now);
  const entries = [];
  for (const date of dates) {
    for (const root of roots) {
      if (domain) {
        entries.push(...(await readShard(root, relPathFor(date, domain))));
      } else {
        for (const relPath of await listShardsForDate(root, date)) {
          entries.push(...(await readShard(root, relPath)));
        }
      }
    }
    if (entries.length >= limit) break;
  }
  const sorted = entries.sort((a, b) => new Date(a.fetchTime) - new Date(b.fetchTime));
  return Number.isFinite(limit) ? sorted.slice(Math.max(0, sorted.length - limit)) : sorted;
}
