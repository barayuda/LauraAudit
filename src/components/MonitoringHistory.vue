<template>
  <div class="flex flex-col gap-5 font-mono">
    <!-- Header -->
    <div class="laura-panel p-5 flex items-center justify-between flex-wrap gap-3">
      <div>
        <h3 class="text-sm font-normal uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">MULTI-URL ROUTE TELEMETRY MONITORING</h3>
        <p class="text-xs text-slate-600 dark:text-[#999999]">Track historical Lighthouse score trends, LCP shifts, and regression alerts across all project routes.</p>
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

    <!-- Routes Table -->
    <div class="laura-panel p-5 flex flex-col gap-4">
      <div class="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
        <h4 class="text-xs uppercase tracking-laura-mono text-slate-900 dark:text-white font-bold">MONITORED ROUTES & RECENT AUDITS</h4>
        <span class="px-2.5 py-0.5 text-xs uppercase tracking-laura-mono border border-slate-300 dark:border-white/30 text-slate-900 dark:text-white">
          3 ACTIVE TRACKERS
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-slate-200 dark:border-white/20 text-slate-500 dark:text-[#999999] uppercase tracking-laura-mono text-[10px]">
              <th class="p-3">Target Route</th>
              <th class="p-3">Category</th>
              <th class="p-3">Perf Score</th>
              <th class="p-3">LCP</th>
              <th class="p-3">CLS</th>
              <th class="p-3">Trend (7D)</th>
              <th class="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(item, idx) in store.monitoredUrls"
              :key="idx"
              @click="selectedUrlIndex = idx"
              class="border-b border-slate-100 dark:border-white/10 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/5"
              :class="{ 'bg-slate-100 border-l-2 border-slate-900 dark:bg-white/10 dark:border-white': selectedUrlIndex === idx }"
            >
              <td class="p-3">
                <div class="flex flex-col">
                  <span class="font-normal text-slate-900 dark:text-white font-sans text-sm tracking-wider uppercase">{{ item.name }}</span>
                  <span class="text-[10px] text-slate-500 dark:text-[#999999]">{{ item.url }}</span>
                </div>
              </td>
              <td class="p-3">
                <span class="px-2 py-0.5 border border-slate-300 dark:border-white/30 text-slate-900 dark:text-white text-[10px] uppercase tracking-wider">
                  {{ item.category }}
                </span>
              </td>
              <td class="p-3">
                <span class="px-2.5 py-1 border border-slate-400 dark:border-white/40 text-slate-900 dark:text-white text-xs font-bold">
                  {{ item.currentScores.performance }}/100
                </span>
              </td>
              <td class="p-3 text-slate-900 dark:text-white font-bold">{{ item.currentScores.lcp }}</td>
              <td class="p-3 text-slate-900 dark:text-white font-bold">{{ item.currentScores.cls }}</td>
              <td class="p-3">
                <div class="flex items-end gap-1 h-5 w-16">
                  <div
                    v-for="(h, hIdx) in item.history"
                    :key="hIdx"
                    class="flex-1 bg-slate-900 dark:bg-white"
                    :style="{ height: (h.perf - 50) * 2 + '%', opacity: h.perf >= 90 ? 1 : 0.4 }"
                  ></div>
                </div>
              </td>
              <td class="p-3">
                <button @click.stop="inspectRoute(item.url)" class="btn-laura-secondary !px-2.5 !py-1 text-[10px]">
                  AUDIT NOW
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Trend Detail Graph -->
    <div class="laura-panel p-5 flex flex-col gap-4" v-if="activeRouteData">
      <div class="flex items-center justify-between flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
        <div>
          <h4 class="text-sm uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">HISTORICAL TELEMETRY SHIFT: {{ activeRouteData.name }}</h4>
          <span class="text-xs text-slate-500 dark:text-[#999999]">{{ activeRouteData.url }}</span>
        </div>
        <span class="px-3 py-1 border border-slate-900 dark:border-white text-slate-900 dark:text-white text-xs font-bold uppercase tracking-laura-mono">
          📈 +6 SCORE BOOST (LAST 7 DAYS)
        </span>
      </div>

      <div class="p-4 bg-black border border-white/20">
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
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useLighthouseStore } from '../stores/lighthouseStore';

const store = useLighthouseStore();
const selectedRange = ref('7D');
const selectedUrlIndex = ref(0);

const activeRouteData = computed(() => store.monitoredUrls[selectedUrlIndex.value]);

function inspectRoute(url) {
  store.runAudit(url, 'desktop');
  store.setActiveTab('studio');
}

const chartPoints = computed(() => {
  if (!activeRouteData.value) return [];
  const history = activeRouteData.value.history;
  const startX = 60;
  const endX = 560;
  const stepX = (endX - startX) / (history.length - 1 || 1);

  return history.map((item, i) => {
    const x = startX + i * stepX;
    const y = 140 - ((item.perf - 50) / 50) * 110;
    return { x, y, perf: item.perf, date: item.date };
  });
});

const svgLinePoints = computed(() => chartPoints.value.map(p => `${p.x},${p.y}`).join(' '));
</script>
