<template>
  <section class="laura-panel flex flex-col gap-6 relative overflow-hidden" aria-labelledby="hero-title">
    <!-- Hero Header -->
    <div class="flex items-start justify-between flex-wrap gap-4">
      <div class="flex flex-col gap-2 max-w-4xl">
        <div class="text-xs font-mono uppercase tracking-laura-hero text-slate-600 dark:text-[#999999] font-medium">
          LIGHTHOUSE PERFORMANCE DOSSIER • ENGINE V11.4.0
        </div>
        <h2 id="hero-title" class="text-3xl md:text-5xl font-normal tracking-laura-hero uppercase text-slate-900 dark:text-white font-sans leading-none">
          INSPECT WEB TELEMETRY
        </h2>
        <p class="text-xs md:text-sm text-slate-600 dark:text-[#999999] font-mono leading-relaxed max-w-2xl pt-1">
          Execute automated Google Lighthouse audits, Core Web Vitals diagnostic telemetry (LCP, INP, CLS), and issue AI optimization patches.
        </p>
      </div>

      <!-- Active Inspected Target Badge -->
      <div v-if="store.currentUrl" class="hidden sm:flex items-center gap-2 px-4 py-2 border border-slate-300 dark:border-white/20 font-mono text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-black">
        <span class="w-2 h-2 rounded-full bg-emerald-600 dark:bg-white animate-pulse" aria-hidden="true"></span>
        <span class="text-slate-600 dark:text-[#999999] uppercase tracking-laura-mono">TARGET:</span>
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
          placeholder="www.nvidia.com"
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
          class="px-4 py-2 uppercase tracking-laura-mono transition-all focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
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
          class="px-4 py-2 uppercase tracking-laura-mono transition-all focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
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
        class="btn-laura-pill focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white focus-visible:ring-offset-2"
      >
        <span v-if="store.isAuditing" class="animate-spin mr-1" aria-hidden="true">⏳</span>
        <span>{{ store.isAuditing ? 'EXECUTING AUDIT...' : 'RUN AUDIT TELEMETRY' }}</span>
      </button>
    </form>

    <!-- Quick Presets Row -->
    <div class="flex items-center gap-3 flex-wrap pt-3 border-t border-slate-200 dark:border-white/10 text-xs font-mono">
      <span class="text-slate-600 dark:text-[#999999] uppercase tracking-laura-mono font-normal">PRESET TARGETS:</span>
      <div class="flex items-center gap-2 flex-wrap">
        <div
          v-for="preset in store.presetTargets"
          :key="preset.url"
          class="group flex items-center gap-1 rounded-full border border-slate-300 dark:border-[#999999]/40 pl-4 pr-1 py-1 transition-all duration-200"
          :class="{ 'btn-laura-secondary-active': store.currentUrl === preset.url }"
        >
          <button
            type="button"
            @click="selectPreset(preset.url)"
            class="bg-transparent text-[11px] uppercase tracking-[0.15em] text-slate-600 hover:text-slate-900 dark:text-[#999999] dark:hover:text-white focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white rounded"
            :class="{ '!text-slate-900 dark:!text-white': store.currentUrl === preset.url }"
            :aria-pressed="store.currentUrl === preset.url"
            :aria-label="`Audit preset target ${preset.label}`"
          >
            {{ preset.label }}
          </button>
          <button
            type="button"
            @click="store.removePresetTarget(preset.url)"
            class="w-5 h-5 flex items-center justify-center rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 dark:text-white/30 dark:hover:text-red-400 dark:hover:bg-red-500/10 focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
            :aria-label="`Remove preset target ${preset.label}`"
          >
            ✕
          </button>
        </div>

        <!-- Add Preset -->
        <form v-if="showAddPreset" @submit.prevent="confirmAddPreset" class="flex items-center gap-1.5">
          <input
            v-model="newPresetUrl"
            ref="newPresetInputEl"
            type="text"
            class="w-40 bg-slate-50 dark:bg-black text-slate-900 dark:text-white text-[11px] font-mono px-3 py-2 border border-slate-300 dark:border-white/30 outline-none focus:border-slate-900 dark:focus:border-white rounded-full"
            placeholder="www.example.com"
            aria-label="New preset target URL"
          />
          <button type="submit" class="btn-laura-secondary text-[11px]" aria-label="Confirm add preset">✓</button>
          <button type="button" class="btn-laura-secondary text-[11px]" @click="cancelAddPreset" aria-label="Cancel add preset">✕</button>
        </form>
        <button
          v-else
          type="button"
          @click="startAddPreset"
          class="btn-laura-secondary text-[11px] focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
          aria-label="Add a new preset target"
        >
          + ADD
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { nextTick, ref } from 'vue';
import { useLighthouseStore } from '../stores/lighthouseStore';

const store = useLighthouseStore();
const inputUrl = ref('www.nvidia.com');

const showAddPreset = ref(false);
const newPresetUrl = ref('');
const newPresetInputEl = ref(null);

function startAddPreset() {
  showAddPreset.value = true;
  nextTick(() => newPresetInputEl.value?.focus());
}

function cancelAddPreset() {
  showAddPreset.value = false;
  newPresetUrl.value = '';
}

function confirmAddPreset() {
  if (!newPresetUrl.value.trim()) return;
  store.addPresetTarget(newPresetUrl.value);
  cancelAddPreset();
}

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
