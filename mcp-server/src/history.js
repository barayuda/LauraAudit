import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

async function readHistory() {
  try {
    return JSON.parse(await readFile(HISTORY_FILE, 'utf-8'));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

export async function recordAudit(auditResult) {
  const history = await readHistory();
  history.push({
    url: auditResult.metadata.url,
    formFactor: auditResult.metadata.formFactor,
    fetchTime: auditResult.metadata.fetchTime,
    scores: auditResult.scores,
  });

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(HISTORY_FILE, JSON.stringify(history, null, 2));
}

export async function listAuditHistory(url, limit = 20) {
  const history = await readHistory();
  const filtered = url ? history.filter((entry) => entry.url === url) : history;
  return filtered.slice(-limit).reverse();
}
