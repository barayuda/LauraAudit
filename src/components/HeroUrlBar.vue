<template>
  <section class="bugatti-panel flex flex-col gap-6 relative overflow-hidden" aria-labelledby="hero-title">
    <!-- Hero Header -->
    <div class="flex items-start justify-between flex-wrap gap-4">
      <div class="flex flex-col gap-2 max-w-4xl">
        <div class="text-xs font-mono uppercase tracking-bugatti-hero text-slate-600 dark:text-[#999999] font-medium">
          LIGHTHOUSE PERFORMANCE DOSSIER • ENGINE V11.4.0
        </div>
        <h2 id="hero-title" class="text-3xl md:text-5xl font-normal tracking-bugatti-hero uppercase text-slate-900 dark:text-white font-sans leading-none">
          INSPECT WEB TELEMETRY
        </h2>
        <p class="text-xs md:text-sm text-slate-600 dark:text-[#999999] font-mono leading-relaxed max-w-2xl pt-1">
          Execute automated Google Lighthouse audits, Core Web Vitals diagnostic telemetry (LCP, INP, CLS), and issue AI optimization patches.
        </p>
      </div>

      <!-- Active Inspected Target Badge -->
      <div v-if="store.currentUrl" class="hidden sm:flex items-center gap-2 px-4 py-2 border border-slate-300 dark:border-white/20 font-mono text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-black">
        <span class="w-2 h-2 rounded-full bg-emerald-600 dark:bg-white animate-pulse" aria-hidden="true"></span>
        <span class="text-slate-600 dark:text-[#999999] uppercase tracking-bugatti-mono">TARGET:</span>
        <span class="font-normal uppercase tracking-wider truncate max-w-xs">{{ store.currentUrl }}</span>
        <span class="text-slate-600 dark:text-[#999999] font-bold text-[10px]">[{{ store.formFactor.toUpperCase() }}]</span>
      </div>
    </div>

    <!-- URL Input Form Bar -->
    <form @submit.prevent="handleRun" class="grid grid-cols-1 lg:grid-cols-[1fr_auto_auto] gap-4 items-center" role="search" aria-label="Website URL audit search">
      <!-- Input Hairline Box -->
      <div class="flex items-center bg-slate-50 dark:bg-black border border-slate-300 dark:border-white/30 focus-within:border-slate-900 dark:focus-within:border-white px-4 py-3 transition-colors">
        <label htmlFor="target-url-input" class="text-xs font-bold text-slate-900 dark:text-white font-mono select-none pr-1 uppercase tracking-wider">https://</label>
        <input
          id="target-url-input"
          v-model="inputUrl"
          type="text"
          class="flex-1 bg-transparent text-slate-900 dark:text-white font-mono text-sm font-normal outline-none placeholder-slate-400 dark:placeholder-[#666666] tracking-wider"
          placeholder="www.sentineltech.com/en"
          aria-label="Website URL to audit"
          required
        />
        <button
          v-if="inputUrl"
          type="button"
          class="text-slate-500 hover:text-slate-900 dark:text-[#999999] dark:hover:text-white px-2 font-mono text-xs focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white rounded"
          @click="inputUrl = ''"
          aria-label="Clear URL input text"
        >
          ✕
        </button>
      </div>

      <!-- Device Switcher -->
      <div class="flex border border-slate-300 dark:border-white/20 p-1 font-mono text-xs bg-slate-50 dark:bg-black" role="group" aria-label="Device form factor selection">
        <button
          type="button"
          @click="store.setFormFactor('desktop')"
          :aria-pressed="store.formFactor === 'desktop'"
          class="px-4 py-2 uppercase tracking-bugatti-mono transition-all focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
          :class="store.formFactor === 'desktop'
            ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-bold'
            : 'text-slate-600 hover:text-slate-900 dark:text-[#999999] dark:hover:text-white'"
        >
          DESKTOP
        </button>
        <button
          type="button"
          @click="store.setFormFactor('mobile')"
          :aria-pressed="store.formFactor === 'mobile'"
          class="px-4 py-2 uppercase tracking-bugatti-mono transition-all focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
          :class="store.formFactor === 'mobile'
            ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-bold'
            : 'text-slate-600 hover:text-slate-900 dark:text-[#999999] dark:hover:text-white'"
        >
          MOBILE 4G
        </button>
      </div>

      <!-- Pill Audit Button -->
      <button
        type="submit"
        :disabled="store.isAuditing"
        :aria-busy="store.isAuditing"
        class="btn-bugatti-pill focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white focus-visible:ring-offset-2"
      >
        <span v-if="store.isAuditing" class="animate-spin mr-1" aria-hidden="true">⏳</span>
        <span>{{ store.isAuditing ? 'EXECUTING AUDIT...' : 'RUN AUDIT TELEMETRY' }}</span>
      </button>
    </form>

    <!-- Quick Presets Row -->
    <div class="flex items-center gap-3 flex-wrap pt-3 border-t border-slate-200 dark:border-white/10 text-xs font-mono">
      <span class="text-slate-600 dark:text-[#999999] uppercase tracking-bugatti-mono font-normal">PRESET TARGETS:</span>
      <div class="flex items-center gap-2 flex-wrap">
        <button
          v-for="preset in presets"
          :key="preset.url"
          type="button"
          @click="selectPreset(preset.url)"
          class="btn-bugatti-secondary text-[11px] focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
          :class="{ '!text-slate-900 !border-slate-900 bg-slate-100 dark:!text-white dark:!border-white dark:bg-white/10': store.currentUrl === preset.url }"
          :aria-label="`Audit preset target ${preset.label}`"
        >
          <span>{{ preset.label }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { useLighthouseStore } from '../stores/lighthouseStore';

const store = useLighthouseStore();
const inputUrl = ref('www.sentineltech.com/en');

const presets = [
  { label: 'SENTINEL MAIN', domain: 'sentineltech.com/en', url: 'https://www.sentineltech.com/en' },
  { label: 'SOLUTIONS PORTAL', domain: 'sentineltech.com/en/solutions', url: 'https://www.sentineltech.com/en/solutions' },
  { label: 'CHECKOUT FLOW', domain: 'example.com/checkout', url: 'https://example.com/checkout' }
];

function selectPreset(url) {
  inputUrl.value = url.replace('https://', '').replace('http://', '');
  handleRun();
}

function handleRun() {
  let finalUrl = inputUrl.value.trim();
  if (!finalUrl) return;
  if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
    finalUrl = 'https://' + finalUrl;
  }
  store.runAudit(finalUrl, store.formFactor);
}
</script>
