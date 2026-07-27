import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { recordAudit, listAuditHistory } from './history.js';

function makeAuditResult(url, fetchTime) {
  return {
    metadata: { url, formFactor: 'desktop', fetchTime },
    scores: { performance: 80, accessibility: 90, bestPractices: 85, seo: 95 },
    webVitals: [
      { id: 'lcp', title: 'LCP', abbr: 'LCP', value: '1.2 s' },
      { id: 'cls', title: 'CLS', abbr: 'CLS', value: '0.01' },
    ],
  };
}

test('recordAudit writes a shard entry with lcp/cls extracted from webVitals', async () => {
  const ownRoot = await mkdtemp(path.join(tmpdir(), 'laura-mcp-history-'));
  const fetchTime = new Date().toISOString();
  const date = fetchTime.slice(0, 10);

  await recordAudit(makeAuditResult('https://nvidia.com', fetchTime), { ownRoot });

  const shard = JSON.parse(await readFile(path.join(ownRoot, date, 'nvidia.com.json'), 'utf-8'));
  assert.equal(shard.length, 1);
  assert.equal(shard[0].lcp, '1.2 s');
  assert.equal(shard[0].cls, '0.01');
  assert.equal(shard[0].source, 'mcp');
});

test('listAuditHistory merges both roots, filters by url, respects limit', async () => {
  const ownRoot = await mkdtemp(path.join(tmpdir(), 'laura-mcp-history-'));
  const spaRoot = await mkdtemp(path.join(tmpdir(), 'laura-spa-history-'));
  const roots = [ownRoot, spaRoot];
  const fetchTime = new Date().toISOString();

  await recordAudit(makeAuditResult('https://nvidia.com', fetchTime), { ownRoot });
  await recordAudit(makeAuditResult('https://microsoft.com', fetchTime), { ownRoot });

  const all = await listAuditHistory(undefined, 20, { roots, dayCap: 5 });
  assert.equal(all.length, 2);

  const nvidiaOnly = await listAuditHistory('https://nvidia.com', 20, { roots, dayCap: 5 });
  assert.equal(nvidiaOnly.length, 1);
  assert.equal(nvidiaOnly[0].url, 'https://nvidia.com');
});

test('listAuditHistory url filter is not truncated by the domain-level limit', async () => {
  const ownRoot = await mkdtemp(path.join(tmpdir(), 'laura-mcp-history-'));
  const roots = [ownRoot];

  const today = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();

  // page-a dominates today's shard for this domain, exceeding the small
  // limit below all by itself. page-b's only entry lives on an earlier day.
  for (let i = 0; i < 5; i++) {
    await recordAudit(makeAuditResult('https://nvidia.com/page-a', today), { ownRoot });
  }
  await recordAudit(makeAuditResult('https://nvidia.com/page-b', yesterday), { ownRoot });

  const result = await listAuditHistory('https://nvidia.com/page-b', 3, { roots, dayCap: 5 });
  assert.equal(result.length, 1);
  assert.equal(result[0].url, 'https://nvidia.com/page-b');
});
