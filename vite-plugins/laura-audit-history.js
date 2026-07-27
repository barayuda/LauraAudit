import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendEntryToShard, collectRecentEntries, hostnameOrNull } from './lib/historyShardStore.js';

const DEFAULT_DAY_CAP = 90;

export function createAuditHistoryHandler({ spaRoot, mcpRoot, dayCap = DEFAULT_DAY_CAP }) {
  const roots = [spaRoot, mcpRoot];

  return async function handleAuditHistory(req, res) {
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', async () => {
        try {
          const entry = JSON.parse(body || '{}');
          await appendEntryToShard(spaRoot, entry);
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
        const domain = urlFilter ? hostnameOrNull(urlFilter) : null;

        // When filtering by an exact url, don't let the domain-level limit cap
        // the pool before the exact-url filter runs: a domain can have far more
        // entries for other pages than for the one being filtered, so capping
        // by domain first can drop genuine matches before we ever see them.
        // Fetch the full day-cap window for the domain instead, filter exactly,
        // then apply limit to the filtered result.
        const combined = await collectRecentEntries(roots, {
          domain,
          limit: urlFilter ? Infinity : limit,
          dayCap,
        });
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
  };
}

const ROOT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SPA_ROOT = path.join(ROOT_DIR, '.data-laura', 'history');
const MCP_ROOT = path.join(ROOT_DIR, 'mcp-server', '.data', 'history');

// Local-only dev/preview middleware: lets the browser SPA persist every audit
// (live or fallback) to .data-laura/history/{date}/{domain}.json, in the same
// entry shape mcp-server writes to mcp-server/.data/history/{date}/{domain}.json,
// so the MCP server's list_audit_history tool can read audits recorded from
// either surface.
export function auditHistoryPlugin() {
  const handleAuditHistory = createAuditHistoryHandler({ spaRoot: SPA_ROOT, mcpRoot: MCP_ROOT });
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
