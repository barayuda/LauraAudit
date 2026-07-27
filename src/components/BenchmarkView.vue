<template>
  <div class="flex flex-col gap-6 font-mono">
    <!-- Header -->
    <div class="laura-panel p-5 flex flex-col gap-1">
      <h3 class="text-sm font-normal uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">SIDE-BY-SIDE BENCHMARK COMPARATOR</h3>
      <p class="text-xs text-slate-600 dark:text-[#999999]">Runs a real audit against both URLs (live Google PageSpeed Insights, falling back to simulated telemetry) and computes the actual score/vitals delta.</p>
    </div>

    <!-- Dual URL Controls -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <!-- Target A -->
      <div class="laura-panel-interactive p-4 flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2 flex-wrap gap-2">
          <span class="text-xs font-bold uppercase tracking-laura-mono text-slate-900 dark:text-white">TARGET A [PRIMARY]</span>
          <FormFactorToggle v-model="store.benchmarkUrls.formFactorA" />
        </div>
        <input
          v-model="store.benchmarkUrls.urlA"
          type="text"
          class="p-3 bg-slate-50 dark:bg-black text-slate-900 dark:text-white font-mono text-xs border border-slate-300 dark:border-white/30 outline-none focus:border-slate-900 dark:focus:border-white"
          placeholder="https://www.nvidia.com"
        />
        <div v-if="store.benchmarkUrls.resultA" class="flex items-center justify-between flex-wrap gap-2 text-[10px]">
          <div class="flex items-center gap-2">
            <span v-if="store.benchmarkUrls.resultA.metadata?.isLive" class="chip-laura-live !text-[9px] !px-2 !py-0.5">
              <span class="w-1 h-1 rounded-full bg-emerald-500"></span> LIVE
            </span>
            <span v-else class="chip-laura-fallback !text-[9px] !px-2 !py-0.5">
              <span class="w-1 h-1 rounded-full bg-amber-500"></span> FALLBACK
            </span>
            <span class="text-slate-400 dark:text-white/40">{{ formatFetchTime(store.benchmarkUrls.resultA.metadata?.fetchTime) }}</span>
          </div>
          <span class="text-slate-500 dark:text-[#999999] uppercase tracking-laura-mono">
            PERF {{ store.benchmarkUrls.resultA.scores?.performance ?? '—' }} · A11Y {{ store.benchmarkUrls.resultA.scores?.accessibility ?? '—' }} · BP {{ store.benchmarkUrls.resultA.scores?.bestPractices ?? '—' }} · SEO {{ store.benchmarkUrls.resultA.scores?.seo ?? '—' }}
          </span>
        </div>
      </div>

      <!-- Target B -->
      <div class="laura-panel-interactive p-4 flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2 flex-wrap gap-2">
          <span class="text-xs font-bold uppercase tracking-laura-mono text-slate-900 dark:text-white">TARGET B [BENCHMARK]</span>
          <FormFactorToggle v-model="store.benchmarkUrls.formFactorB" />
        </div>
        <input
          v-model="store.benchmarkUrls.urlB"
          type="text"
          class="p-3 bg-slate-50 dark:bg-black text-slate-900 dark:text-white font-mono text-xs border border-slate-300 dark:border-white/30 outline-none focus:border-slate-900 dark:focus:border-white"
          placeholder="https://www.google.com"
        />
        <div v-if="store.benchmarkUrls.resultB" class="flex items-center justify-between flex-wrap gap-2 text-[10px]">
          <div class="flex items-center gap-2">
            <span v-if="store.benchmarkUrls.resultB.metadata?.isLive" class="chip-laura-live !text-[9px] !px-2 !py-0.5">
              <span class="w-1 h-1 rounded-full bg-emerald-500"></span> LIVE
            </span>
            <span v-else class="chip-laura-fallback !text-[9px] !px-2 !py-0.5">
              <span class="w-1 h-1 rounded-full bg-amber-500"></span> FALLBACK
            </span>
            <span class="text-slate-400 dark:text-white/40">{{ formatFetchTime(store.benchmarkUrls.resultB.metadata?.fetchTime) }}</span>
          </div>
          <span class="text-slate-500 dark:text-[#999999] uppercase tracking-laura-mono">
            PERF {{ store.benchmarkUrls.resultB.scores?.performance ?? '—' }} · A11Y {{ store.benchmarkUrls.resultB.scores?.accessibility ?? '—' }} · BP {{ store.benchmarkUrls.resultB.scores?.bestPractices ?? '—' }} · SEO {{ store.benchmarkUrls.resultB.scores?.seo ?? '—' }}
          </span>
        </div>
      </div>
    </div>

    <!-- Execute Action -->
    <div class="flex justify-center">
      <button
        @click="runBenchmark"
        :disabled="store.isBenchmarking || !canCompare"
        :aria-busy="store.isBenchmarking"
        class="btn-laura-pill"
      >
        <span v-if="store.isBenchmarking" class="animate-spin mr-1" aria-hidden="true">⏳</span>
        <span>{{ store.isBenchmarking ? 'AUDITING BOTH TARGETS...' : '⚔️ EXECUTE COMPARISON' }}</span>
      </button>
    </div>

    <!-- Comparison Table -->
    <div class="laura-panel p-5 flex flex-col gap-4">
      <div class="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3 flex-wrap gap-2">
        <h4 class="text-xs uppercase tracking-laura-mono text-slate-900 dark:text-white font-bold">TELEMETRY DELTA MATRIX</h4>
        <span v-if="winnerSummary" class="px-2.5 py-0.5 text-xs uppercase tracking-laura-mono border border-slate-300 dark:border-white/30 text-slate-900 dark:text-white">
          WINNER: {{ winnerSummary }}
        </span>
      </div>

      <div v-if="hasResults && mixedFormFactors" class="chip-laura-fallback self-start !text-[10px]">
        <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
        MIXED FORM FACTORS — A: {{ store.benchmarkUrls.formFactorA.toUpperCase() }}, B: {{ store.benchmarkUrls.formFactorB.toUpperCase() }}. Deltas reflect device differences too, not URL alone.
      </div>

      <!-- Loading state -->
      <div v-if="store.isBenchmarking" class="flex flex-col gap-2">
        <div v-for="i in 5" :key="i" class="h-9 bg-slate-100 dark:bg-white/5 animate-pulse"></div>
      </div>

      <!-- Empty state -->
      <div v-else-if="!hasResults" class="p-10 text-center flex flex-col items-center gap-3">
        <span class="text-2xl">⚔️</span>
        <h5 class="text-sm font-bold font-sans uppercase tracking-wider text-slate-900 dark:text-white">NO COMPARISON RUN YET</h5>
        <p class="text-xs text-slate-500 dark:text-[#999999] max-w-md">Enter two URLs above and click "EXECUTE COMPARISON" to run a real audit against both and see the actual delta — nothing here is simulated or hard-coded.</p>
      </div>

      <!-- Results -->
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-white/20 text-slate-500 dark:text-[#999999] uppercase tracking-laura-mono text-[10px]">
              <th class="p-3">Telemetry Metric</th>
              <th class="p-3">Target A ({{ store.benchmarkUrls.formFactorA }})</th>
              <th class="p-3">Target B ({{ store.benchmarkUrls.formFactorB }})</th>
              <th class="p-3">Delta</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(metric, idx) in comparisonRows" :key="idx" class="border-b border-slate-100 dark:border-white/10">
              <td class="p-3 font-normal text-slate-900 dark:text-white font-sans text-sm">{{ metric.name }}</td>
              <td
                class="p-3"
                :class="metric.winner === 'a' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-500 dark:text-[#999999]'"
              >
                {{ metric.valA }}
              </td>
              <td
                class="p-3"
                :class="metric.winner === 'b' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-500 dark:text-[#999999]'"
              >
                {{ metric.valB }}
              </td>
              <td class="p-3">
                <span :class="metric.winner ? 'badge-laura-good' : 'badge-laura-average'">
                  {{ metric.delta }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useLighthouseStore } from '../stores/lighthouseStore';
import FormFactorToggle from './FormFactorToggle.vue';

const store = useLighthouseStore();

const canCompare = computed(() => store.benchmarkUrls.urlA.trim() && store.benchmarkUrls.urlB.trim());
const hasResults = computed(() => !!(store.benchmarkUrls.resultA && store.benchmarkUrls.resultB));
const mixedFormFactors = computed(() => store.benchmarkUrls.formFactorA !== store.benchmarkUrls.formFactorB);

async function runBenchmark() {
  if (!canCompare.value) return;
  await store.runBenchmark(
    store.benchmarkUrls.urlA,
    store.benchmarkUrls.urlB,
    store.benchmarkUrls.formFactorA,
    store.benchmarkUrls.formFactorB
  );
}

function formatFetchTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString();
  } catch {
    return '';
  }
}

const SCORE_CATEGORIES = [
  { key: 'performance', label: 'Performance Overall' },
  { key: 'accessibility', label: 'Accessibility' },
  { key: 'bestPractices', label: 'Best Practices' },
  { key: 'seo', label: 'SEO Indexing' }
];

// Canonical vitals order to render in, matching the Studio tab's grid.
const VITAL_ORDER = ['lcp', 'inp', 'cls', 'fcp', 'tbt', 'ttfb'];

// Web vitals display values are always a number optionally trailed by a unit
// ("0.01", "45 ms", "2.3 s"), sometimes with a leading label from Lighthouse's
// own formatter (real TTFB reads "Root document took 10 ms"). Matching the
// trailing "<number><unit>" rather than trusting a raw numeric field that
// isn't always present is a unit-safe way to diff two independently-fetched
// results regardless of which engine (live or fallback) produced them.
function parseMetricValue(raw) {
  const match = String(raw ?? '').trim().match(/(-?[\d.]+)\s*(ms|s)?$/);
  if (!match) return null;
  return { num: parseFloat(match[1]), unit: match[2] || '' };
}

function formatSignedNumber(n) {
  const rounded = Math.round(n * 1000) / 1000;
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

const comparisonRows = computed(() => {
  const a = store.benchmarkUrls.resultA;
  const b = store.benchmarkUrls.resultB;
  if (!a || !b) return [];

  const rows = [];

  for (const { key, label } of SCORE_CATEGORIES) {
    const scoreA = a.scores?.[key];
    const scoreB = b.scores?.[key];
    if (scoreA == null || scoreB == null) continue;

    const delta = scoreA - scoreB;
    rows.push({
      name: label,
      valA: `${scoreA} / 100`,
      valB: `${scoreB} / 100`,
      delta: delta === 0 ? 'PARITY (TIED)' : `${formatSignedNumber(delta)} PTS (${delta > 0 ? 'A' : 'B'} WINS)`,
      winner: delta === 0 ? null : delta > 0 ? 'a' : 'b'
    });
  }

  const vitalsA = Object.fromEntries((a.webVitals || []).map((v) => [v.id, v]));
  const vitalsB = Object.fromEntries((b.webVitals || []).map((v) => [v.id, v]));

  for (const id of VITAL_ORDER) {
    const vA = vitalsA[id];
    const vB = vitalsB[id];
    if (!vA || !vB) continue;

    const name = `${vA.title || vB.title} (${(vA.abbr || id).toUpperCase()})`;
    const pa = parseMetricValue(vA.value);
    const pb = parseMetricValue(vB.value);

    if (!pa || !pb) {
      rows.push({ name, valA: vA.value, valB: vB.value, delta: '—', winner: null });
      continue;
    }

    // Every current Core Web Vital is "lower is better" (a smaller LCP,
    // INP, CLS, FCP, TBT, or TTFB is always the win) — no need to branch
    // per-metric on directionality.
    const delta = +(pa.num - pb.num).toFixed(3);
    rows.push({
      name,
      valA: vA.value,
      valB: vB.value,
      delta: delta === 0 ? 'PARITY (TIED)' : `${formatSignedNumber(delta)}${pa.unit} (${delta < 0 ? 'A' : 'B'} FASTER)`,
      winner: delta === 0 ? null : delta < 0 ? 'a' : 'b'
    });
  }

  return rows;
});

const winnerSummary = computed(() => {
  const a = store.benchmarkUrls.resultA;
  const b = store.benchmarkUrls.resultB;
  if (!a || !b) return null;

  const delta = (a.scores?.performance ?? 0) - (b.scores?.performance ?? 0);
  if (delta === 0) return 'PARITY (TIED ON PERFORMANCE)';
  return delta > 0 ? `TARGET A (+${delta} PERF PTS)` : `TARGET B (+${Math.abs(delta)} PERF PTS)`;
});
</script>
