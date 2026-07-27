import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { groupEntriesByShard, migrateSource } from './migrate-history-to-shards.mjs';

test('groupEntriesByShard groups entries by {date, domain}', () => {
  const entries = [
    { url: 'https://nvidia.com', fetchTime: '2026-07-27T06:56:15.372Z' },
    { url: 'https://nvidia.com', fetchTime: '2026-07-27T08:00:00.000Z' },
    { url: 'https://microsoft.com', fetchTime: '2026-07-26T06:56:15.372Z' },
  ];

  const groups = groupEntriesByShard(entries);

  assert.equal(groups.size, 2);
  assert.equal(groups.get(path.join('2026-07-27', 'nvidia.com.json')).length, 2);
  assert.equal(groups.get(path.join('2026-07-26', 'microsoft.com.json')).length, 1);
});

test('migrateSource writes shard files and renames the original flat file', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-migrate-'));
  const flatFile = path.join(dir, 'history.json');
  const shardRoot = path.join(dir, 'history');
  await writeFile(
    flatFile,
    JSON.stringify([{ url: 'https://nvidia.com', fetchTime: '2026-07-27T06:56:15.372Z' }])
  );

  const result = await migrateSource({ flatFile, shardRoot });

  assert.equal(result.migrated, 1);
  const shardContent = JSON.parse(
    await readFile(path.join(shardRoot, '2026-07-27', 'nvidia.com.json'), 'utf-8')
  );
  assert.equal(shardContent.length, 1);
  assert.equal(shardContent[0].url, 'https://nvidia.com');

  await assert.rejects(() => access(flatFile));
  await readFile(`${flatFile}.migrated`, 'utf-8'); // does not throw
});

test('migrateSource is a no-op when the flat file does not exist', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-migrate-'));
  const flatFile = path.join(dir, 'missing.json');
  const shardRoot = path.join(dir, 'history');

  const result = await migrateSource({ flatFile, shardRoot });

  assert.equal(result.migrated, 0);
});

test('migrateSource merges with a pre-existing shard file instead of overwriting it', async () => {
  // Simulates the live app (appendEntryToShard) already having written into
  // this exact shardRoot before the one-time migration runs.
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-migrate-'));
  const flatFile = path.join(dir, 'history.json');
  const shardRoot = path.join(dir, 'history');
  const shardDir = path.join(shardRoot, '2026-07-27');
  await mkdir(shardDir, { recursive: true });
  const liveEntry = { url: 'https://nvidia.com', fetchTime: '2026-07-27T12:00:00.000Z' };
  await writeFile(path.join(shardDir, 'nvidia.com.json'), JSON.stringify([liveEntry]));
  await writeFile(
    flatFile,
    JSON.stringify([{ url: 'https://nvidia.com', fetchTime: '2026-07-27T06:56:15.372Z' }])
  );

  const result = await migrateSource({ flatFile, shardRoot });

  assert.equal(result.migrated, 1);
  const shardContent = JSON.parse(await readFile(path.join(shardDir, 'nvidia.com.json'), 'utf-8'));
  assert.equal(shardContent.length, 2);
  assert.ok(shardContent.some((entry) => entry.fetchTime === '2026-07-27T12:00:00.000Z'));
  assert.ok(shardContent.some((entry) => entry.fetchTime === '2026-07-27T06:56:15.372Z'));
});

test('migrateSource does not duplicate entries when rerun after a crash that already wrote this shard', async () => {
  // Simulates a prior attempt that wrote this shard successfully but crashed
  // before renaming the flat file, so the flat file is still present and a
  // rerun reprocesses the same entries against the already-written shard.
  const dir = await mkdtemp(path.join(tmpdir(), 'laura-migrate-'));
  const flatFile = path.join(dir, 'history.json');
  const shardRoot = path.join(dir, 'history');
  const shardDir = path.join(shardRoot, '2026-07-27');
  await mkdir(shardDir, { recursive: true });
  const entry = { url: 'https://nvidia.com', fetchTime: '2026-07-27T06:56:15.372Z' };
  await writeFile(path.join(shardDir, 'nvidia.com.json'), JSON.stringify([entry]));
  await writeFile(flatFile, JSON.stringify([entry]));

  const result = await migrateSource({ flatFile, shardRoot });

  assert.equal(result.migrated, 1);
  const shardContent = JSON.parse(await readFile(path.join(shardDir, 'nvidia.com.json'), 'utf-8'));
  assert.equal(shardContent.length, 1);
});
