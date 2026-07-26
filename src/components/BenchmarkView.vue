<template>
  <div class="flex flex-col gap-6 font-mono">
    <!-- Header -->
    <div class="bugatti-panel p-5 flex items-center justify-between flex-wrap gap-3">
      <div>
        <h3 class="text-sm font-normal uppercase tracking-bugatti-caps text-white font-sans">SIDE-BY-SIDE BENCHMARK COMPARATOR</h3>
        <p class="text-xs text-[#999999]">Compare performance telemetry scores, Web Vitals, and load timing deltas across competing URLs.</p>
      </div>
      <button @click="runBenchmark" :disabled="isComparing" class="btn-bugatti-pill">
        <span>{{ isComparing ? 'COMPARING TELEMETRY...' : '⚔️ EXECUTE COMPARISON' }}</span>
      </button>
    </div>

    <!-- Dual URL Controls -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <!-- Target A -->
      <div class="bugatti-panel p-4 flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <span class="text-xs font-bold uppercase tracking-bugatti-mono text-white">TARGET A [PRIMARY]</span>
          <span class="px-2 py-0.5 text-[10px] border border-white text-white">FORM FACTOR: DESKTOP</span>
        </div>
        <input
          v-model="urlA"
          type="text"
          class="p-3 bg-black text-white font-mono text-xs border border-white/30 outline-none focus:border-white"
          placeholder="https://www.sentineltech.com/en"
        />
      </div>

      <!-- Target B -->
      <div class="bugatti-panel p-4 flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <span class="text-xs font-bold uppercase tracking-bugatti-mono text-white">TARGET B [BENCHMARK]</span>
          <span class="px-2 py-0.5 text-[10px] border border-white/30 text-white">FORM FACTOR: DESKTOP</span>
        </div>
        <input
          v-model="urlB"
          type="text"
          class="p-3 bg-black text-white font-mono text-xs border border-white/30 outline-none focus:border-white"
          placeholder="https://www.sentineltech.com/en/solutions"
        />
      </div>
    </div>

    <!-- Comparison Table -->
    <div class="bugatti-panel p-5 flex flex-col gap-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <h4 class="text-xs uppercase tracking-bugatti-mono text-white font-bold">TELEMETRY DELTA MATRIX</h4>
        <span class="px-2.5 py-0.5 text-xs uppercase tracking-bugatti-mono border border-white/30 text-white">
          WINNER: TARGET A (+6 PERF PTS)
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-white/20 text-[#999999] uppercase tracking-bugatti-mono text-[10px]">
              <th class="p-3">Telemetry Metric</th>
              <th class="p-3">Target A Score</th>
              <th class="p-3">Target B Score</th>
              <th class="p-3">Performance Delta</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(metric, idx) in comparisonData" :key="idx" class="border-b border-white/10">
              <td class="p-3 font-normal text-white font-sans text-sm uppercase tracking-wider">{{ metric.name }}</td>
              <td class="p-3 font-bold text-white">{{ metric.valA }}</td>
              <td class="p-3 font-bold text-[#999999]">{{ metric.valB }}</td>
              <td class="p-3">
                <span class="px-2 py-0.5 border border-white/40 text-white text-[11px] font-bold">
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
import { ref } from 'vue';

const urlA = ref('https://www.sentineltech.com/en');
const urlB = ref('https://www.sentineltech.com/en/solutions');
const isComparing = ref(false);

const comparisonData = ref([
  { name: 'Performance Overall', valA: '94 / 100', valB: '88 / 100', delta: '+6 PTS (A WINS)' },
  { name: 'Largest Contentful Paint (LCP)', valA: '1.2s', valB: '1.9s', delta: '-0.7s (A 36% FASTER)' },
  { name: 'Cumulative Layout Shift (CLS)', valA: '0.01', valB: '0.04', delta: '-0.03 (A STABLE)' },
  { name: 'Interaction to Next Paint (INP)', valA: '45ms', valB: '82ms', delta: '-37ms (A RESPONSIVE)' },
  { name: 'Accessibility', valA: '98 / 100', valB: '95 / 100', delta: '+3 PTS' },
  { name: 'Best Practices', valA: '100 / 100', valB: '96 / 100', delta: '+4 PTS' },
  { name: 'SEO Indexing', valA: '100 / 100', valB: '100 / 100', delta: 'PARITY (TIED)' }
]);

async function runBenchmark() {
  isComparing.value = true;
  await new Promise(r => setTimeout(r, 1200));
  isComparing.value = false;
}
</script>
