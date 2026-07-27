<template>
  <div class="flex flex-col gap-5 font-mono">
    <!-- Header -->
    <div class="laura-panel p-5 flex items-center justify-between flex-wrap gap-3">
      <div>
        <h3 class="text-sm font-normal uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">MULTI-URL ROUTE TELEMETRY MONITORING</h3>
        <p class="text-xs text-slate-600 dark:text-[#999999]">Track historical Lighthouse score trends, LCP shifts, and regression alerts across tracked routes — computed from real recorded audit history.</p>
      </div>
      <div class="flex gap-2 text-xs">
        <button
          v-for="range in ['7D', '30D', '90D']"
          :key="range"
          @click="selectedRange = range"
          class="btn-laura-secondary text-[11px]"
          :class="{ 'btn-laura-secondary-active': selectedRange === range }"
          :aria-pressed="selectedRange === range"
        >
          {{ range }}
        </button>
      </div>
    </div>

    <!-- Error state: history endpoint unreachable -->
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

    <!-- Routes Table -->
    <div class="laura-panel p-5 flex flex-col gap-4">
      <div class="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3 flex-wrap gap-3">
        <h4 class="text-xs uppercase tracking-laura-mono text-slate-900 dark:text-white font-bold">MONITORED ROUTES & RECENT AUDITS</h4>
        <div class="flex items-center gap-2">
          <span class="px-2.5 py-0.5 text-xs uppercase tracking-laura-mono border border-slate-300 dark:border-white/30 text-slate-900 dark:text-white">
            {{ store.trackedRoutes.length }} ACTIVE TRACKER{{ store.trackedRoutes.length === 1 ? '' : 'S' }}
          </span>

          <form v-if="showAddRoute" @submit.prevent="confirmAddRoute" class="flex items-center gap-1.5">
            <input
              v-model="newRouteUrl"
              ref="newRouteInputEl"
              type="text"
              class="w-40 bg-slate-50 dark:bg-black text-slate-900 dark:text-white text-[11px] font-mono px-2.5 py-1.5 border border-slate-300 dark:border-white/30 outline-none focus:border-slate-900 dark:focus:border-white"
              placeholder="www.example.com"
              aria-label="New tracked route URL"
            />
            <button type="submit" class="btn-laura-secondary text-[11px]" aria-label="Confirm add route">✓</button>
            <button type="button" class="btn-laura-secondary text-[11px]" @click="cancelAddRoute" aria-label="Cancel add route">✕</button>
          </form>
          <button v-else type="button" class="btn-laura-secondary text-[11px]" @click="startAddRoute" aria-label="Add a new tracked route">
            + ADD ROUTE
          </button>
        </div>
      </div>

      <!-- No tracked routes yet -->
      <div v-if="!store.trackedRoutes.length" class="p-8 text-center flex flex-col items-center gap-3">
        <span class="text-2xl">🗺️</span>
        <h3 class="text-sm font-bold font-sans uppercase tracking-wider text-slate-900 dark:text-white">NO ROUTES TRACKED YET</h3>
        <p class="text-xs text-slate-500 dark:text-[#999999] max-w-md">Click "+ ADD ROUTE" above to start monitoring a URL's Lighthouse score over time.</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-white/20 text-slate-500 dark:text-[#999999] uppercase tracking-laura-mono text-[10px]">
              <th class="p-3">Target Route</th>
              <th class="p-3">Category</th>
              <th class="p-3">Perf Score</th>
              <th class="p-3">LCP</th>
              <th class="p-3">CLS</th>
              <th class="p-3">Trend ({{ selectedRange }})</th>
              <th class="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="route in routeStats"
              :key="route.url"
              @click="selectedUrl = route.url"
              class="border-b border-slate-100 dark:border-white/10 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/5"
              :class="{ 'bg-slate-100 border-l-2 border-slate-900 dark:bg-white/10 dark:border-white': selectedRouteData?.url === route.url }"
            >
              <td class="p-3">
                <div class="flex items-center gap-2">
                  <div class="flex flex-col">
                    <span class="font-normal text-slate-900 dark:text-white font-sans text-sm tracking-wider uppercase">{{ route.name }}</span>
                    <span class="text-[10px] text-slate-500 dark:text-[#999999]">{{ route.url }}</span>
                  </div>
                  <button
                    type="button"
                    @click.stop="store.removeTrackedRoute(route.url)"
                    class="w-5 h-5 shrink-0 flex items-center justify-center rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 dark:text-white/30 dark:hover:text-red-400 dark:hover:bg-red-500/10"
                    :aria-label="`Stop tracking ${route.name}`"
                  >
                    ✕
                  </button>
                </div>
              </td>
              <td class="p-3">
                <span class="px-2 py-0.5 border border-slate-300 dark:border-white/30 text-slate-900 dark:text-white text-[10px] uppercase tracking-wider">
                  {{ route.category }}
                </span>
              </td>

              <template v-if="route.latest">
                <td class="p-3">
                  <span class="px-2.5 py-1 border border-slate-400 dark:border-white/40 text-slate-900 dark:text-white text-xs font-bold">
                    {{ route.latest.scores?.performance ?? '—' }}/100
                  </span>
                </td>
                <td class="p-3 text-slate-900 dark:text-white font-bold">{{ formatVital(route.latest.lcp) }}</td>
                <td class="p-3 text-slate-900 dark:text-white font-bold">{{ formatVital(route.latest.cls) }}</td>
                <td class="p-3">
                  <div v-if="route.trendEntries.length" class="flex items-end gap-1 h-5 w-16">
                    <div
                      v-for="(e, hIdx) in sparkEntries(route)"
                      :key="hIdx"
                      class="flex-1 bg-slate-900 dark:bg-white"
                      :style="{ height: sparkHeight(e.scores?.performance) + '%', opacity: (e.scores?.performance ?? 0) >= 90 ? 1 : 0.4 }"
                    ></div>
                  </div>
                  <span v-else class="text-slate-400 dark:text-white/40 text-[10px]">NO DATA IN RANGE</span>
                </td>
              </template>
              <template v-else>
                <td class="p-3 text-slate-400 dark:text-white/40" colspan="3">NO AUDITS RECORDED YET</td>
              </template>

              <td class="p-3">
                <button @click.stop="inspectRoute(route.url)" class="btn-laura-secondary !px-2.5 !py-1 text-[10px]">
                  AUDIT NOW
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Trend Detail Graph -->
    <div class="laura-panel p-5 flex flex-col gap-4" v-if="selectedRouteData">
      <div class="flex items-center justify-between flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
        <div>
          <h4 class="text-sm uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">HISTORICAL TELEMETRY SHIFT: {{ selectedRouteData.name }}</h4>
          <span class="text-xs text-slate-500 dark:text-[#999999]">{{ selectedRouteData.url }}</span>
        </div>
        <span
          v-if="trendBadge"
          class="px-3 py-1 border border-slate-900 dark:border-white text-slate-900 dark:text-white text-xs font-bold uppercase tracking-laura-mono"
        >
          {{ trendBadge }}
        </span>
      </div>

      <div v-if="chartPoints.length" class="p-4 bg-black border border-white/20">
        <svg viewBox="0 0 600 180" class="w-full h-44">
          <line x1="40" y1="30" x2="580" y2="30" stroke="rgba(255,255,255,0.1)" />
          <line x1="40" y1="80" x2="580" y2="80" stroke="rgba(255,255,255,0.1)" />
          <line x1="40" y1="130" x2="580" y2="130" stroke="rgba(255,255,255,0.1)" />

          <text x="10" y="34" fill="#999999" font-size="10">100</text>
          <text x="15" y="84" fill="#999999" font-size="10">80</text>
          <text x="15" y="134" fill="#999999" font-size="10">60</text>

          <polyline :points="svgLinePoints" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="square" />

          <g v-for="(pt, idx) in chartPoints" :key="idx">
            <circle :cx="pt.x" :cy="pt.y" r="4" fill="#000000" stroke="#ffffff" stroke-width="2" />
            <text :x="pt.x - 10" :y="pt.y - 10" fill="#ffffff" font-size="10" font-weight="700">{{ pt.perf }}</text>
            <text :x="pt.x - 14" y="165" fill="#999999" font-size="10">{{ pt.date }}</text>
          </g>
        </svg>
      </div>
      <div v-else class="p-8 text-center text-xs text-slate-500 dark:text-[#999999]">
        No recorded audits for this route in the last {{ selectedRange }}. Click "AUDIT NOW" above to generate one.
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { useLighthouseStore } from '../stores/lighthouseStore';

const store = useLighthouseStore();
const selectedRange = ref('7D');
const selectedUrl = ref(null);

const allHistory = ref([]);
const loading = ref(false);
const error = ref(null);

async function fetchHistory() {
  loading.value = true;
  error.value = null;
  try {
    const res = await fetch('/api/audit-history');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allHistory.value = await res.json();
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

onMounted(fetchHistory);

const RANGE_DAYS = { '7D': 7, '30D': 30, '90D': 90 };
const rangeCutoff = computed(() => Date.now() - RANGE_DAYS[selectedRange.value] * 86400000);

// For each tracked route, pull its real recorded audits out of the merged
// SPA + MCP history, sorted oldest-to-newest, and derive the latest score,
// the in-range trend series, and a real score delta — no stored mock numbers.
const routeStats = computed(() => {
  return store.trackedRoutes.map((route) => {
    const entries = allHistory.value
      .filter((e) => e.url === route.url)
      .slice()
      .sort((a, b) => new Date(a.fetchTime) - new Date(b.fetchTime));
    const rangeEntries = entries.filter((e) => new Date(e.fetchTime).getTime() >= rangeCutoff.value);
    const trendEntries = rangeEntries.length ? rangeEntries : entries.slice(-10);
    const latest = entries[entries.length - 1] || null;
    const delta = trendEntries.length >= 2
      ? (trendEntries[trendEntries.length - 1].scores?.performance ?? 0) - (trendEntries[0].scores?.performance ?? 0)
      : null;
    return { ...route, entries, latest, trendEntries, delta };
  });
});

const selectedRouteData = computed(
  () => routeStats.value.find((r) => r.url === selectedUrl.value) || routeStats.value[0] || null
);

function inspectRoute(url) {
  store.runAudit(url, 'desktop');
  store.setActiveTab('studio');
}

function formatVital(raw) {
  return raw ?? '—';
}

function sparkHeight(perf) {
  return Math.max(8, Math.min(100, Math.round(perf ?? 0)));
}

// The mini table sparkline is a fixed-width flexbox — with gap-1 between
// bars, more than ~8-10 entries makes the gaps alone exceed the container
// width and every bar collapses to near-zero. Cap to the most recent few
// regardless of how many audits actually fall in the selected range.
function sparkEntries(route) {
  return route.trendEntries.slice(-8);
}

const trendBadge = computed(() => {
  const route = selectedRouteData.value;
  if (!route || route.delta === null) return null;
  const arrow = route.delta > 0 ? '📈' : route.delta < 0 ? '📉' : '➡️';
  const sign = route.delta > 0 ? '+' : '';
  const word = route.delta > 0 ? 'BOOST' : route.delta < 0 ? 'DROP' : 'CHANGE';
  return `${arrow} ${sign}${route.delta} SCORE ${word} (LAST ${selectedRange.value})`;
});

const chartPoints = computed(() => {
  const route = selectedRouteData.value;
  if (!route || !route.trendEntries.length) return [];
  const entries = route.trendEntries;
  const startX = 60;
  const endX = 560;
  const stepX = (endX - startX) / (entries.length - 1 || 1);

  return entries.map((e, i) => {
    const perf = e.scores?.performance ?? 0;
    const x = startX + i * stepX;
    const y = Math.min(160, Math.max(20, 140 - ((perf - 50) / 50) * 110));
    const date = new Date(e.fetchTime);
    const label = Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return { x, y, perf, date: label };
  });
});

const svgLinePoints = computed(() => chartPoints.value.map((p) => `${p.x},${p.y}`).join(' '));

const showAddRoute = ref(false);
const newRouteUrl = ref('');
const newRouteInputEl = ref(null);

function startAddRoute() {
  showAddRoute.value = true;
  nextTick(() => newRouteInputEl.value?.focus());
}

function cancelAddRoute() {
  showAddRoute.value = false;
  newRouteUrl.value = '';
}

function confirmAddRoute() {
  if (!newRouteUrl.value.trim()) return;
  store.addTrackedRoute(newRouteUrl.value);
  cancelAddRoute();
}
</script>
