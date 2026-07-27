import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(MODULE_DIR, '..', '.data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

// The LauraAudit SPA persists its own browser-run audits (live or fallback)
// here via a Vite dev/preview middleware (see vite-plugins/laura-audit-history.js),
// in the same entry shape as HISTORY_FILE above. Merging both here lets
// list_audit_history surface audits recorded from either surface.
const SPA_DATA_DIR = path.join(MODULE_DIR, '..', '..', '.data-laura');
const SPA_HISTORY_FILE = path.join(SPA_DATA_DIR, 'history.json');

async function readJsonHistory(file) {
  try {
    return JSON.parse(await readFile(file, 'utf-8'));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

export async function recordAudit(auditResult) {
  const vital = (id) => auditResult.webVitals?.find((v) => v.id === id)?.value ?? null;
  const history = await readJsonHistory(HISTORY_FILE);
  history.push({
    url: auditResult.metadata.url,
    formFactor: auditResult.metadata.formFactor,
    fetchTime: auditResult.metadata.fetchTime,
    scores: auditResult.scores,
    lcp: vital('lcp'),
    cls: vital('cls'),
    isLive: true,
    source: 'mcp',
  });

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(HISTORY_FILE, JSON.stringify(history, null, 2));
}

export async function listAuditHistory(url, limit = 20) {
  const [mcpHistory, spaHistory] = await Promise.all([
    readJsonHistory(HISTORY_FILE),
    readJsonHistory(SPA_HISTORY_FILE),
  ]);

  const combined = [...mcpHistory, ...spaHistory].sort(
    (a, b) => new Date(a.fetchTime) - new Date(b.fetchTime),
  );
  const filtered = url ? combined.filter((entry) => entry.url === url) : combined;
  return filtered.slice(-limit).reverse();
}
