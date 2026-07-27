<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 dark:bg-black dark:text-white font-sans antialiased transition-colors duration-200">
    <!-- Navbar -->
    <Navbar />

    <!-- Main Content Stage -->
    <main class="max-w-7xl mx-auto px-4 md:px-8 py-8 flex flex-col gap-8" id="main-content">
      <!-- Prominent Hero URL Bar -->
      <HeroUrlBar />

      <!-- Tab Panels -->
      <div class="relative min-h-[400px]">
        <!-- 1. Audit & Telemetry Tab -->
        <section
          v-show="store.activeTab === 'studio'"
          id="panel-studio"
          role="tabpanel"
          aria-labelledby="tab-studio"
          class="flex flex-col gap-8 transition-opacity duration-200"
        >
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
        </section>

        <!-- 2. Multi-URL Route Tracker Tab -->
        <section
          v-show="store.activeTab === 'monitoring'"
          id="panel-monitoring"
          role="tabpanel"
          aria-labelledby="tab-monitoring"
        >
          <MonitoringHistory />
        </section>

        <!-- 3. AI Agent Hub Tab -->
        <section
          v-show="store.activeTab === 'ai-agent'"
          id="panel-ai-agent"
          role="tabpanel"
          aria-labelledby="tab-ai-agent"
        >
          <AIAgentHub />
        </section>

        <!-- 4. Benchmark Comparator Tab -->
        <section
          v-show="store.activeTab === 'benchmark'"
          id="panel-benchmark"
          role="tabpanel"
          aria-labelledby="tab-benchmark"
        >
          <BenchmarkView />
        </section>

        <!-- 5. Audit History Tab -->
        <section
          v-show="store.activeTab === 'history'"
          id="panel-history"
          role="tabpanel"
          aria-labelledby="tab-history"
        >
          <AuditHistoryView />
        </section>
      </div>
    </main>

    <!-- Footer -->
    <footer class="border-t border-slate-200 dark:border-white/10 mt-16 py-8 px-4 md:px-8 text-center text-xs font-mono text-slate-500 dark:text-[#999999] bg-white dark:bg-black transition-colors duration-200">
      <div class="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-slate-900 dark:bg-white"></span>
          <span class="text-slate-900 dark:text-white font-bold tracking-laura-mono uppercase">LAURAAUDIT</span>
        </div>
        <span>AUTOMATED GOOGLE LIGHTHOUSE ENGINE V11.4.0 • AI AGENT SYSTEM</span>
        <div class="flex items-center gap-4 text-[11px]">
          <a href="#panel-studio" @click.prevent="store.setActiveTab('studio')" class="hover:text-slate-900 dark:hover:text-white uppercase tracking-wider">AUDIT</a>
          <a href="#panel-ai-agent" @click.prevent="store.setActiveTab('ai-agent')" class="hover:text-slate-900 dark:hover:text-white uppercase tracking-wider">AI API</a>
          <a href="https://github.com/GoogleChrome/lighthouse" target="_blank" rel="noopener" class="hover:text-slate-900 dark:hover:text-white uppercase tracking-wider">GITHUB ↗</a>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { useLighthouseStore } from './stores/lighthouseStore';
import Navbar from './components/Navbar.vue';
import HeroUrlBar from './components/HeroUrlBar.vue';
import ScoreGauge from './components/ScoreGauge.vue';
import WebVitalsGrid from './components/WebVitalsGrid.vue';
import FilmstripView from './components/FilmstripView.vue';
import OpportunitiesList from './components/OpportunitiesList.vue';
import AgenticBrowsingPanel from './components/AgenticBrowsingPanel.vue';
import AIAgentHub from './components/AIAgentHub.vue';
import MonitoringHistory from './components/MonitoringHistory.vue';
import BenchmarkView from './components/BenchmarkView.vue';
import AuditHistoryView from './components/AuditHistoryView.vue';
import SkeletonLoader from './components/SkeletonLoader.vue';

const store = useLighthouseStore();

onMounted(() => {
  store.applyTheme();
  if (!store.auditResult) {
    store.runAudit('https://www.sentineltech.com/en', 'desktop');
  }
});
</script>
