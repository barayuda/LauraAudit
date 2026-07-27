<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 dark:bg-black dark:text-white font-sans antialiased transition-colors duration-200">
    <!-- Navbar -->
    <Navbar />

    <!-- Main Content Stage -->
    <main class="max-w-7xl mx-auto px-4 md:px-8 py-8 flex flex-col gap-8" id="main-content">
      <!-- Prominent Hero URL Bar -->
      <HeroUrlBar />

      <!-- Tab Panels — each tab is a real routed page (see src/router), so the
           URL, browser back/forward, and a hard refresh all stay in sync with
           the active tab instead of it being purely in-memory UI state. -->
      <div class="relative min-h-[400px]">
        <router-view v-slot="{ Component, route }">
          <section
            :id="`panel-${route.name}`"
            role="tabpanel"
            :aria-labelledby="`tab-${route.name}`"
            class="transition-opacity duration-200"
          >
            <component :is="Component" />
          </section>
        </router-view>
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
          <router-link :to="{ name: 'studio' }" class="hover:text-slate-900 dark:hover:text-white uppercase tracking-wider">AUDIT</router-link>
          <router-link :to="{ name: 'ai-agent' }" class="hover:text-slate-900 dark:hover:text-white uppercase tracking-wider">AI API</router-link>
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

const store = useLighthouseStore();

onMounted(() => {
  store.applyTheme();
  if (!store.auditResult) {
    store.runAudit(store.currentUrl, 'desktop');
  }
});
</script>
