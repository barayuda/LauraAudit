<template>
  <header class="bg-white border-b border-slate-200 dark:bg-black dark:border-white/15 px-4 md:px-8 py-4 transition-colors duration-200">
    <div class="max-w-7xl mx-auto flex flex-col gap-4">
      <!-- Top Row: Monumental Branding, Active Target Badge, Theme Toggle & Telemetry Status -->
      <div class="flex items-center justify-between flex-wrap gap-4">
        <!-- Brand Header Logo -->
        <router-link
          :to="{ name: 'studio' }"
          class="flex items-center gap-3.5 group rounded-md p-1 focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black"
          aria-label="LauraAudit - Home"
        >
          <div class="w-10 h-10 border border-slate-900 dark:border-white text-slate-900 dark:text-white flex items-center justify-center font-mono text-lg font-bold select-none">
            ⚡
          </div>
          <div>
            <h1 class="text-xl font-normal tracking-laura-hero uppercase text-slate-900 dark:text-white font-sans">
              LAURA<span class="font-mono text-xs text-slate-600 dark:text-[#999999] tracking-laura-caps font-semibold">AUDIT</span>
            </h1>
            <span class="text-[10px] font-mono text-slate-600 dark:text-[#999999] uppercase tracking-laura-mono block">
              AUTOMATED AUDITING • CORE WEB VITALS • AI AGENT ENGINE
            </span>
          </div>
        </router-link>

        <!-- Active Inspected Target Badge -->
        <div v-if="store.currentUrl" class="hidden lg:flex items-center gap-2.5 px-4 py-1.5 border border-slate-300 dark:border-white/20 font-mono text-xs bg-slate-50 dark:bg-black">
          <span class="w-2 h-2 rounded-full bg-emerald-600 dark:bg-white animate-pulse" aria-hidden="true"></span>
          <span class="text-slate-600 dark:text-[#999999] uppercase tracking-laura-mono">TARGET:</span>
          <span class="font-normal text-slate-900 dark:text-white uppercase tracking-wider truncate max-w-xs">{{ store.currentUrl }}</span>
          <span class="text-slate-600 dark:text-[#999999] text-[10px]">[{{ store.formFactor.toUpperCase() }}]</span>
        </div>

        <div class="flex items-center gap-3">
          <!-- Light / Dark Mode Toggle Button -->
          <button
            @click="store.toggleTheme()"
            class="btn-laura-secondary flex items-center gap-2 focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black"
            :aria-label="`Switch to ${store.isDarkMode ? 'Light' : 'Dark'} mode`"
          >
            <span aria-hidden="true">{{ store.isDarkMode ? '☀️' : '🌙' }}</span>
            <span>{{ store.isDarkMode ? 'LIGHT MODE' : 'DARK MODE' }}</span>
          </button>

          <!-- AI Agent Telemetry Button -->
          <button
            @click="store.setActiveTab('ai-agent')"
            class="btn-laura-secondary flex items-center gap-2 hidden sm:flex focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black"
            aria-label="Navigate to AI Agent Telemetry Suite"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-white" aria-hidden="true"></span>
            <span>AI AGENT: READY</span>
          </button>
        </div>
      </div>

      <!-- Navigation Tabs with Arrow Key Keyboard Access -->
      <nav
        role="tablist"
        aria-label="Telemetry studio sections"
        class="flex items-center gap-2 overflow-x-auto pt-3 border-t border-slate-200 dark:border-white/10 font-mono text-xs"
        @keydown="handleTabKeydown"
      >
        <router-link
          v-for="(tab, index) in tabs"
          :key="tab.id"
          v-slot="{ href, navigate, isExactActive }"
          :to="{ name: tab.id }"
          custom
        >
          <a
            :href="href"
            role="tab"
            :id="`tab-${tab.id}`"
            :tabindex="isExactActive ? 0 : -1"
            :aria-selected="isExactActive"
            :aria-controls="`panel-${tab.id}`"
            @click="navigate"
            class="px-4 py-2 uppercase tracking-laura-mono transition-all font-normal whitespace-nowrap focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black rounded-sm"
            :class="isExactActive
              ? 'border-b-2 border-slate-900 text-slate-900 font-bold bg-slate-100 dark:border-white dark:text-white dark:bg-white/5'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-[#999999] dark:hover:text-white dark:hover:bg-white/5'"
          >
            <span>{{ tab.label }}</span>
            <span v-if="tab.badge" class="ml-2 px-1.5 py-0.5 text-[9px] border border-slate-300 dark:border-white/30 text-slate-700 dark:text-white">
              {{ tab.badge }}
            </span>
          </a>
        </router-link>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { useLighthouseStore } from '../stores/lighthouseStore';

const store = useLighthouseStore();

const tabs = [
  { id: 'studio', label: 'EXPLORE AUDIT & TELEMETRY', icon: '⚡' },
  { id: 'monitoring', label: 'MULTI-URL ROUTE TRACKER', icon: '📊', badge: '3 ROUTES' },
  { id: 'ai-agent', label: 'AI AGENT HUB & API', icon: '🤖', badge: 'API' },
  { id: 'benchmark', label: 'BENCHMARK COMPARATOR', icon: '⚔️' },
  { id: 'history', label: 'AUDIT HISTORY', icon: '🗂️' }
];

function handleTabKeydown(e) {
  const currentIndex = tabs.findIndex(t => t.id === store.activeTab);
  if (currentIndex === -1) return;

  let nextIndex = -1;
  if (e.key === 'ArrowRight') {
    nextIndex = (currentIndex + 1) % tabs.length;
  } else if (e.key === 'ArrowLeft') {
    nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
  } else if (e.key === 'Home') {
    nextIndex = 0;
  } else if (e.key === 'End') {
    nextIndex = tabs.length - 1;
  }

  if (nextIndex !== -1) {
    e.preventDefault();
    store.setActiveTab(tabs[nextIndex].id);
    const targetButton = document.getElementById(`tab-${tabs[nextIndex].id}`);
    targetButton?.focus();
  }
}
</script>
