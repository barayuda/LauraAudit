<template>
  <div class="flex flex-col gap-5 font-mono">
    <!-- Header -->
    <div class="laura-panel p-5 flex items-center justify-between flex-wrap gap-3">
      <div>
        <h3 class="text-sm font-normal uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">AUDIT HISTORY</h3>
        <p class="text-xs text-slate-600 dark:text-[#999999]">Every audit recorded to <code class="text-slate-700 dark:text-white/70">.data-laura/</code> (this app) and <code class="text-slate-700 dark:text-white/70">mcp-server/.data/</code> (MCP tool), merged and sorted by time.</p>
      </div>
      <div class="flex items-center gap-2">
        <input
          v-model="urlFilter"
          type="text"
          placeholder="FILTER BY URL..."
          class="p-2 bg-transparent text-slate-900 dark:text-white font-mono text-xs border border-slate-300 dark:border-white/30 outline-none focus:border-slate-900 dark:focus:border-white placeholder:text-slate-400 dark:placeholder:text-[#999999]"
        />
        <button @click="fetchHistory" :disabled="loading" class="btn-laura-secondary text-[11px]">
          {{ loading ? 'LOADING...' : '↻ REFRESH' }}
        </button>
      </div>
    </div>

    <!-- Error / Dev-only note -->
    <div v-if="error" class="laura-panel p-4 flex items-center gap-3 border-amber-500/50 dark:border-amber-500/40" role="status">
      <span class="chip-laura-fallback shrink-0">
        <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
        HISTORY UNAVAILABLE
      </span>
      <p class="text-xs font-mono text-slate-600 dark:text-[#999999]">
        Could not reach the local history endpoint ({{ error }}). This feature requires the Vite dev or preview
        server (<code class="text-slate-700 dark:text-white/70">pnpm dev</code> / <code class="text-slate-700 dark:text-white/70">pnpm preview</code>) — a static build has no server to read <code class="text-slate-700 dark:text-white/70">.data-laura/</code> from.
      </p>
    </div>

    <!-- Empty state -->
    <div v-else-if="!loading && filteredEntries.length === 0" class="laura-panel p-12 text-center flex flex-col items-center gap-4">
      <span class="text-3xl">🗂️</span>
      <h3 class="text-lg font-bold font-sans uppercase tracking-wider text-slate-900 dark:text-white">NO AUDIT HISTORY YET</h3>
      <p class="text-xs text-slate-500 dark:text-[#999999] max-w-md">Run an audit from the Studio tab or the MCP tool — every run (live or fallback) is auto-saved here.</p>
    </div>

    <!-- History Table -->
    <div v-else class="laura-panel p-5 flex flex-col gap-4">
      <div class="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
        <h4 class="text-xs uppercase tracking-laura-mono text-slate-900 dark:text-white font-bold">RECORDED AUDITS</h4>
        <span class="px-2.5 py-0.5 text-xs uppercase tracking-laura-mono border border-slate-300 dark:border-white/30 text-slate-700 dark:text-white">
          {{ filteredEntries.length }} {{ filteredEntries.length === 1 ? 'ENTRY' : 'ENTRIES' }}
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-white/20 text-slate-500 dark:text-[#999999] uppercase tracking-laura-mono text-[10px]">
              <th class="p-3">Recorded</th>
              <th class="p-3">Target URL</th>
              <th class="p-3">Device</th>
              <th class="p-3">Source</th>
              <th class="p-3">Status</th>
              <th class="p-3">Perf</th>
              <th class="p-3">A11Y</th>
              <th class="p-3">B.Practices</th>
              <th class="p-3">SEO</th>
              <th class="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(entry, idx) in filteredEntries"
              :key="idx"
              class="border-b border-slate-100 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
            >
              <td class="p-3 text-slate-600 dark:text-[#999999] whitespace-nowrap">{{ formatDate(entry.fetchTime) }}</td>
              <td class="p-3 text-slate-900 dark:text-white max-w-xs truncate" :title="entry.url">{{ entry.url }}</td>
              <td class="p-3 text-slate-600 dark:text-[#999999] uppercase">{{ entry.formFactor || '—' }}</td>
              <td class="p-3">
                <span class="px-2 py-0.5 border border-slate-300 dark:border-white/30 text-slate-700 dark:text-white text-[10px] uppercase tracking-wider">
                  {{ entry.source === 'mcp' ? 'MCP TOOL' : 'SPA' }}
                </span>
              </td>
              <td class="p-3">
                <span
                  class="px-2 py-0.5 text-[10px] uppercase tracking-wider border"
                  :class="entry.isLive === false ? 'border-amber-500/50 text-amber-700 dark:text-amber-400' : 'border-emerald-600/40 text-emerald-700 dark:text-emerald-400'"
                >
                  {{ entry.isLive === false ? 'FALLBACK' : 'LIVE' }}
                </span>
              </td>
              <td class="p-3"><span :class="badgeClass(entry.scores?.performance)">{{ entry.scores?.performance ?? '—' }}</span></td>
              <td class="p-3"><span :class="badgeClass(entry.scores?.accessibility)">{{ entry.scores?.accessibility ?? '—' }}</span></td>
              <td class="p-3"><span :class="badgeClass(entry.scores?.bestPractices)">{{ entry.scores?.bestPractices ?? '—' }}</span></td>
              <td class="p-3"><span :class="badgeClass(entry.scores?.seo)">{{ entry.scores?.seo ?? '—' }}</span></td>
              <td class="p-3">
                <button @click="reAudit(entry)" class="btn-laura-secondary !px-2.5 !py-1 text-[10px]">
                  AUDIT AGAIN
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useLighthouseStore } from '../stores/lighthouseStore';

const store = useLighthouseStore();

const entries = ref([]);
const loading = ref(false);
const error = ref(null);
const urlFilter = ref('');

async function fetchHistory() {
  loading.value = true;
  error.value = null;
  try {
    const res = await fetch('/api/audit-history');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    entries.value = await res.json();
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

const filteredEntries = computed(() => {
  const needle = urlFilter.value.trim().toLowerCase();
  if (!needle) return entries.value;
  return entries.value.filter((entry) => entry.url?.toLowerCase().includes(needle));
});

function formatDate(fetchTime) {
  if (!fetchTime) return '—';
  const date = new Date(fetchTime);
  if (Number.isNaN(date.getTime())) return fetchTime;
  return date.toLocaleString();
}

function badgeClass(score) {
  if (typeof score !== 'number') return 'text-slate-400 dark:text-white/40';
  if (score >= 90) return 'badge-laura-good';
  if (score >= 50) return 'badge-laura-average';
  return 'badge-laura-poor';
}

function reAudit(entry) {
  store.runAudit(entry.url, entry.formFactor || 'desktop');
  store.setActiveTab('studio');
}

onMounted(fetchHistory);
watch(
  () => store.activeTab,
  (tab) => {
    if (tab === 'history') fetchHistory();
  },
);
</script>
