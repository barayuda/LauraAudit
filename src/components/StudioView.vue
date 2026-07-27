<template>
  <div class="flex flex-col gap-8 transition-opacity duration-200">
    <!-- Skeleton Pulse Loader during Audit -->
    <SkeletonLoader v-if="store.isAuditing" :formFactor="store.formFactor" />

    <!-- Audit Results -->
    <template v-else-if="store.auditResult">
      <!-- Data Source Indicator: real live API vs simulated fallback telemetry -->
      <div
        v-if="store.auditResult.metadata?.isLive"
        class="chip-laura-live self-start"
        role="status"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
        LIVE — REAL-TIME GOOGLE PAGESPEED INSIGHTS DATA
      </div>
      <div
        v-else
        class="laura-panel p-4 flex items-center gap-3 border-amber-500/50 dark:border-amber-500/40"
        role="status"
      >
        <span class="chip-laura-fallback shrink-0">
          <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
          FALLBACK DATA
        </span>
        <p class="text-xs font-mono text-slate-600 dark:text-[#999999]">
          Live PageSpeed Insights API unavailable — showing simulated local telemetry, not a real audit of this URL.
          <span class="block text-slate-400 dark:text-white/40 mt-0.5">Reason: {{ store.auditResult.metadata?.fallbackReason || 'unknown' }}</span>
        </p>
      </div>

      <!-- 4 Radial Category Gauges -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <ScoreGauge
          title="PERFORMANCE"
          :score="store.auditResult.categories?.performance || store.auditResult.scores?.performance || 0"
        />
        <ScoreGauge
          title="ACCESSIBILITY"
          :score="store.auditResult.categories?.accessibility || store.auditResult.scores?.accessibility || 0"
        />
        <ScoreGauge
          title="BEST PRACTICES"
          :score="store.auditResult.categories?.bestPractices || store.auditResult.scores?.bestPractices || 0"
        />
        <ScoreGauge
          title="SEO INDEXING"
          :score="store.auditResult.categories?.seo || store.auditResult.scores?.seo || 0"
        />
      </div>

      <!-- Core Web Vitals Telemetry Grid -->
      <WebVitalsGrid :metrics="store.auditResult.webVitals || []" />

      <!-- Loading Filmstrip Timeline -->
      <FilmstripView :filmstrip="store.auditResult.filmstrip || []" />

      <!-- Opportunities & Diagnostics Accordion -->
      <OpportunitiesList :opportunities="store.auditResult.opportunities || []" />

      <!-- Agentic Browsing (experimental) -->
      <AgenticBrowsingPanel :data="store.auditResult.agenticBrowsing" />
    </template>

    <!-- Fallback if no audit result yet -->
    <div v-else class="laura-panel p-12 text-center flex flex-col items-center gap-4">
      <span class="text-3xl">🚨</span>
      <h3 class="text-lg font-bold font-sans uppercase tracking-wider text-slate-900 dark:text-white">NO AUDIT TELEMETRY GENERATED YET</h3>
      <p class="text-xs text-slate-500 dark:text-[#999999] font-mono max-w-md">Click "RUN AUDIT TELEMETRY" above to execute an automated audit on your target URL.</p>
    </div>
  </div>
</template>

<script setup>
import { useLighthouseStore } from '../stores/lighthouseStore';
import ScoreGauge from './ScoreGauge.vue';
import WebVitalsGrid from './WebVitalsGrid.vue';
import FilmstripView from './FilmstripView.vue';
import OpportunitiesList from './OpportunitiesList.vue';
import AgenticBrowsingPanel from './AgenticBrowsingPanel.vue';
import SkeletonLoader from './SkeletonLoader.vue';

const store = useLighthouseStore();
</script>
