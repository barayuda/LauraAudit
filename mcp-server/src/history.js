import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendEntryToShard, collectRecentEntries, hostnameOrNull } from './historyShardStore.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const OWN_ROOT = path.join(MODULE_DIR, '..', '.data', 'history');

// The LauraAudit SPA persists its own browser-run audits (live or fallback)
// here via a Vite dev/preview middleware (see vite-plugins/laura-audit-history.js),
// in the same shard layout as OWN_ROOT above. Merging both at read time lets
// list_audit_history surface audits recorded from either surface.
const SPA_ROOT = path.join(MODULE_DIR, '..', '..', '.data-laura', 'history');
const DEFAULT_DAY_CAP = 90;

export async function recordAudit(auditResult, { ownRoot = OWN_ROOT } = {}) {
  const vital = (id) => auditResult.webVitals?.find((v) => v.id === id)?.value ?? null;
  const entry = {
    url: auditResult.metadata.url,
    formFactor: auditResult.metadata.formFactor,
    fetchTime: auditResult.metadata.fetchTime,
    scores: auditResult.scores,
    lcp: vital('lcp'),
    cls: vital('cls'),
    isLive: true,
    source: 'mcp',
  };
  await appendEntryToShard(ownRoot, entry);
}

export async function listAuditHistory(url, limit = 20, { roots = [OWN_ROOT, SPA_ROOT], dayCap = DEFAULT_DAY_CAP } = {}) {
  const domain = url ? hostnameOrNull(url) : null;
  const combined = await collectRecentEntries(roots, { domain, limit: url ? Infinity : limit, dayCap });
  const filtered = url ? combined.filter((entry) => entry.url === url) : combined;
  return filtered.slice(-limit).reverse();
}
