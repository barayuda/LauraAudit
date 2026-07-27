import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT_DIR, '.data-laura');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

// Also merge in mcp-server's own history file, so this endpoint (and the
// dedicated History page that reads it) shows the same unified timeline the
// MCP tool's list_audit_history returns, regardless of which surface ran the audit.
const MCP_HISTORY_FILE = path.join(ROOT_DIR, 'mcp-server', '.data', 'history.json');

async function readJsonHistory(file) {
  try {
    return JSON.parse(await readFile(file, 'utf-8'));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function readMergedHistory() {
  const [spaHistory, mcpHistory] = await Promise.all([
    readJsonHistory(HISTORY_FILE),
    readJsonHistory(MCP_HISTORY_FILE),
  ]);
  return [...spaHistory, ...mcpHistory].sort((a, b) => new Date(a.fetchTime) - new Date(b.fetchTime));
}

// Serializes read-modify-write cycles onto the history file. Without this,
// two audits finishing close together (e.g. runBenchmark's Promise.all firing
// two recordAuditHistory POSTs at once) each open/truncate/write the file
// independently, and their writes can interleave and corrupt the JSON.
let writeQueue = Promise.resolve();
function withHistoryLock(fn) {
  const result = writeQueue.then(fn, fn);
  writeQueue = result.then(
    () => {},
    () => {}
  );
  return result;
}

async function handleAuditHistory(req, res) {
  if (req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', async () => {
      try {
        const entry = JSON.parse(body || '{}');
        await withHistoryLock(async () => {
          const history = await readJsonHistory(HISTORY_FILE);
          history.push(entry);
          await mkdir(DATA_DIR, { recursive: true });
          await writeFile(HISTORY_FILE, JSON.stringify(history, null, 2));
        });
        res.statusCode = 204;
        res.end();
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  if (req.method === 'GET') {
    try {
      const url = new URL(req.url, 'http://localhost');
      const urlFilter = url.searchParams.get('url');
      const limit = Number(url.searchParams.get('limit')) || 200;

      const combined = await readMergedHistory();
      const filtered = urlFilter ? combined.filter((entry) => entry.url === urlFilter) : combined;
      const page = filtered.slice(-limit).reverse();

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(page));
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  res.statusCode = 405;
  res.end();
}

// Local-only dev/preview middleware: lets the browser SPA persist every audit
// (live or fallback) to .data-laura/history.json, in the same entry shape
// mcp-server writes to mcp-server/.data/history.json, so the MCP server's
// list_audit_history tool can read audits recorded from either surface.
export function auditHistoryPlugin() {
  return {
    name: 'laura-audit-history',
    configureServer(server) {
      server.middlewares.use('/api/audit-history', handleAuditHistory);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/audit-history', handleAuditHistory);
    },
  };
}
