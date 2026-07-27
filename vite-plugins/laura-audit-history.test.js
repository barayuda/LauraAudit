import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createAuditHistoryHandler } from './laura-audit-history.js';

function makeReq(method, url) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  return req;
}

function fakeRes() {
  let resolveEnd;
  const ended = new Promise((resolve) => {
    resolveEnd = resolve;
  });
  return {
    statusCode: null,
    headers: {},
    body: '',
    ended,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    end(chunk) {
      if (chunk) this.body = chunk;
      resolveEnd();
    },
  };
}

async function post(handle, entry) {
  const req = makeReq('POST', '/api/audit-history');
  const res = fakeRes();
  handle(req, res);
  req.emit('data', JSON.stringify(entry));
  req.emit('end');
  await res.ended;
  return res;
}

async function get(handle, query = '') {
  const req = makeReq('GET', `/api/audit-history${query}`);
  const res = fakeRes();
  await handle(req, res);
  return res;
}

test('POST appends an entry, GET returns it', async () => {
  const spaRoot = await mkdtemp(path.join(tmpdir(), 'laura-spa-'));
  const mcpRoot = await mkdtemp(path.join(tmpdir(), 'laura-mcp-'));
  const handle = createAuditHistoryHandler({ spaRoot, mcpRoot });

  const entry = { url: 'https://nvidia.com', fetchTime: new Date().toISOString() };
  const postRes = await post(handle, entry);
  assert.equal(postRes.statusCode, 204);

  const getRes = await get(handle);
  const page = JSON.parse(getRes.body);
  assert.equal(page.length, 1);
  assert.equal(page[0].url, 'https://nvidia.com');
});

test('GET filters by the url query param', async () => {
  const spaRoot = await mkdtemp(path.join(tmpdir(), 'laura-spa-'));
  const mcpRoot = await mkdtemp(path.join(tmpdir(), 'laura-mcp-'));
  const handle = createAuditHistoryHandler({ spaRoot, mcpRoot });

  const now = new Date().toISOString();
  await post(handle, { url: 'https://nvidia.com', fetchTime: now });
  await post(handle, { url: 'https://microsoft.com', fetchTime: now });

  const getRes = await get(handle, `?url=${encodeURIComponent('https://nvidia.com')}`);
  const page = JSON.parse(getRes.body);
  assert.equal(page.length, 1);
  assert.equal(page[0].url, 'https://nvidia.com');
});

test('GET url filter is not truncated by the domain-level limit', async () => {
  const spaRoot = await mkdtemp(path.join(tmpdir(), 'laura-spa-'));
  const mcpRoot = await mkdtemp(path.join(tmpdir(), 'laura-mcp-'));
  const handle = createAuditHistoryHandler({ spaRoot, mcpRoot });

  // page-a dominates the domain's history; page-b is a small minority.
  // With limit=3, a domain-level cap applied before the exact-url filter
  // would only ever see page-a entries and never find page-b's matches.
  for (let i = 0; i < 5; i++) {
    await post(handle, {
      url: 'https://nvidia.com/page-a',
      fetchTime: new Date(Date.now() + i * 1000).toISOString(),
    });
  }
  await post(handle, { url: 'https://nvidia.com/page-b', fetchTime: new Date().toISOString() });

  const getRes = await get(
    handle,
    `?url=${encodeURIComponent('https://nvidia.com/page-b')}&limit=3`
  );
  const page = JSON.parse(getRes.body);
  assert.equal(page.length, 1);
  assert.equal(page[0].url, 'https://nvidia.com/page-b');
});

test('GET merges entries from both roots', async () => {
  const spaRoot = await mkdtemp(path.join(tmpdir(), 'laura-spa-'));
  const mcpRoot = await mkdtemp(path.join(tmpdir(), 'laura-mcp-'));
  const handle = createAuditHistoryHandler({ spaRoot, mcpRoot });

  await post(handle, { url: 'https://nvidia.com', fetchTime: new Date().toISOString() });

  // Simulate an mcp-server-recorded entry landing directly in mcpRoot
  const { appendEntryToShard } = await import('./lib/historyShardStore.js');
  await appendEntryToShard(mcpRoot, { url: 'https://microsoft.com', fetchTime: new Date().toISOString() });

  const getRes = await get(handle);
  const page = JSON.parse(getRes.body);
  assert.equal(page.length, 2);
});
