import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  shardKeyFor,
  readShard,
  listShardsForDate,
  appendEntryToShard,
  recentDates,
  collectRecentEntries,
  hostnameOrNull,
} from './historyShardStore.js';

test('shardKeyFor derives date and domain from an entry', () => {
  const key = shardKeyFor({ url: 'https://www.nvidia.com', fetchTime: '2026-07-27T06:56:15.372Z' });
  assert.equal(key.date, '2026-07-27');
  assert.equal(key.domain, 'www.nvidia.com');
  assert.equal(key.relPath, path.join('2026-07-27', 'www.nvidia.com.json'));
});

test('shardKeyFor rejects a fetchTime that is not a valid date, closing off path traversal via relPath', () => {
  assert.throws(() => shardKeyFor({ url: 'https://nvidia.com', fetchTime: '../../../evil' }));
});

test('shardKeyFor still returns the expected shard key for a legitimate fetchTime', () => {
  const key = shardKeyFor({ url: 'https://nvidia.com', fetchTime: '2026-07-27T06:56:15.372Z' });
  assert.deepEqual(key, {
    date: '2026-07-27',
    domain: 'nvidia.com',
    relPath: path.join('2026-07-27', 'nvidia.com.json'),
  });
});

test('readShard returns an empty array when the shard file does not exist', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-shard-'));
  const entries = await readShard(dir, path.join('2026-07-27', 'nowhere.json'));
  assert.deepEqual(entries, []);
});

test('appendEntryToShard creates the shard file and appends entries in order', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-shard-'));
  const entry1 = { url: 'https://nvidia.com', fetchTime: '2026-07-27T06:00:00.000Z' };
  const entry2 = { url: 'https://nvidia.com', fetchTime: '2026-07-27T07:00:00.000Z' };

  await appendEntryToShard(dir, entry1);
  await appendEntryToShard(dir, entry2);

  const shard = await readShard(dir, path.join('2026-07-27', 'nvidia.com.json'));
  assert.deepEqual(shard, [entry1, entry2]);
});

test('appendEntryToShard serializes concurrent writes to the same shard without losing entries', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-shard-'));
  const makeEntry = (i) => ({ url: 'https://nvidia.com', fetchTime: '2026-07-27T06:00:00.000Z', i });

  await Promise.all(Array.from({ length: 10 }, (_, i) => appendEntryToShard(dir, makeEntry(i))));

  const shard = await readShard(dir, path.join('2026-07-27', 'nvidia.com.json'));
  assert.equal(shard.length, 10);
  assert.deepEqual(
    shard.map((e) => e.i).sort((a, b) => a - b),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  );
});

test('appendEntryToShard does not block writes to a different shard key', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-shard-'));
  const a = { url: 'https://nvidia.com', fetchTime: '2026-07-27T06:00:00.000Z' };
  const b = { url: 'https://microsoft.com', fetchTime: '2026-07-27T06:00:00.000Z' };

  await Promise.all([appendEntryToShard(dir, a), appendEntryToShard(dir, b)]);

  assert.deepEqual(await readShard(dir, path.join('2026-07-27', 'nvidia.com.json')), [a]);
  assert.deepEqual(await readShard(dir, path.join('2026-07-27', 'microsoft.com.json')), [b]);
});

test('listShardsForDate lists shard relPaths for an existing date and [] for a missing one', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-shard-'));
  await appendEntryToShard(dir, { url: 'https://nvidia.com', fetchTime: '2026-07-27T06:00:00.000Z' });
  await appendEntryToShard(dir, { url: 'https://microsoft.com', fetchTime: '2026-07-27T07:00:00.000Z' });

  const relPaths = (await listShardsForDate(dir, '2026-07-27')).sort();
  assert.deepEqual(relPaths, [
    path.join('2026-07-27', 'microsoft.com.json'),
    path.join('2026-07-27', 'nvidia.com.json'),
  ]);

  assert.deepEqual(await listShardsForDate(dir, '2026-01-01'), []);
});

test('recentDates walks backward from a reference date, most-recent first', () => {
  const dates = recentDates(3, new Date('2026-07-27T12:00:00.000Z'));
  assert.deepEqual(dates, ['2026-07-27', '2026-07-26', '2026-07-25']);
});

test('collectRecentEntries merges shards across roots, sorts, and filters by domain', async () => {
  const rootA = await mkdtemp(path.join(tmpdir(), 'laura-shard-'));
  const rootB = await mkdtemp(path.join(tmpdir(), 'laura-shard-'));
  const now = new Date('2026-07-27T12:00:00.000Z');

  await appendEntryToShard(rootA, { url: 'https://nvidia.com', fetchTime: '2026-07-27T06:00:00.000Z' });
  await appendEntryToShard(rootB, { url: 'https://nvidia.com', fetchTime: '2026-07-27T07:00:00.000Z' });
  await appendEntryToShard(rootA, { url: 'https://microsoft.com', fetchTime: '2026-07-26T06:00:00.000Z' });

  const all = await collectRecentEntries([rootA, rootB], { dayCap: 5, now });
  assert.equal(all.length, 3);
  assert.deepEqual(all.map((e) => e.fetchTime), [
    '2026-07-26T06:00:00.000Z',
    '2026-07-27T06:00:00.000Z',
    '2026-07-27T07:00:00.000Z',
  ]);

  const nvidiaOnly = await collectRecentEntries([rootA, rootB], { domain: 'nvidia.com', dayCap: 5, now });
  assert.equal(nvidiaOnly.length, 2);
  assert.ok(nvidiaOnly.every((e) => e.url === 'https://nvidia.com'));
});

test('collectRecentEntries bounds the result to limit, keeping only the most recent entries', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'laura-shard-'));
  const now = new Date('2026-07-27T12:00:00.000Z');

  // Oldest day: a single entry that must be excluded once limit kicks in.
  await appendEntryToShard(root, { url: 'https://aaa.com', fetchTime: '2026-07-25T06:00:00.000Z' });
  // Middle day: TWO entries in different shards — this is the day that
  // crosses the limit threshold, and both of its entries must still make
  // it into the final result (the bug truncated based on raw push count,
  // not on the actual most-recent-N after sorting).
  await appendEntryToShard(root, { url: 'https://bbb.com', fetchTime: '2026-07-26T05:00:00.000Z' });
  await appendEntryToShard(root, { url: 'https://ccc.com', fetchTime: '2026-07-26T06:00:00.000Z' });
  // Most recent day: one entry.
  await appendEntryToShard(root, { url: 'https://ddd.com', fetchTime: '2026-07-27T06:00:00.000Z' });

  const limited = await collectRecentEntries([root], { limit: 2, dayCap: 5, now });

  assert.equal(limited.length, 2);
  assert.deepEqual(limited.map((e) => e.fetchTime), [
    '2026-07-26T06:00:00.000Z',
    '2026-07-27T06:00:00.000Z',
  ]);
  assert.deepEqual(limited.map((e) => e.url), ['https://ccc.com', 'https://ddd.com']);
});

test('hostnameOrNull returns the hostname for a valid URL and null otherwise', () => {
  assert.equal(hostnameOrNull('https://www.nvidia.com/page'), 'www.nvidia.com');
  assert.equal(hostnameOrNull('not a url'), null);
});
