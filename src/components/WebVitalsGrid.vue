<template>
  <div class="flex flex-col gap-4 font-mono">
    <!-- Header -->
    <div class="flex items-center justify-between flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
      <div>
        <h3 class="text-sm font-normal uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">CORE WEB VITALS TELEMETRY INSTRUMENTS</h3>
        <p class="text-xs text-slate-600 dark:text-[#999999]">Standard PageSpeed metrics evaluated for desktop & mobile form factors.</p>
      </div>
      <div class="flex items-center gap-4 text-xs text-slate-600 dark:text-[#999999] uppercase tracking-laura-mono">
        <span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 bg-slate-900 dark:bg-white"></span> OPTIMAL</span>
        <span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 bg-slate-400 dark:bg-[#999999]"></span> MARGINAL</span>
        <span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 bg-slate-200 dark:bg-white/40"></span> CRITICAL</span>
      </div>
    </div>

    <!-- Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="vital in metrics"
        :key="vital.id"
        class="laura-panel flex flex-col gap-3 relative overflow-hidden bg-black border border-white/15"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold px-2 py-0.5 border border-white/30 text-white">
              {{ vital.abbr }}
            </span>
            <span class="text-[10px] text-[#999999]">WEIGHT: {{ vital.weight }}</span>
          </div>
          <span class="text-[10px] uppercase tracking-laura-mono px-2 py-0.5 border border-white/30 text-white">
            {{ vital.score }}
          </span>
        </div>

        <div class="text-3xl font-normal text-white">
          {{ vital.value }}
        </div>

        <div class="flex flex-col gap-1 font-sans">
          <span class="text-xs font-bold uppercase tracking-wider text-white">{{ vital.title }}</span>
          <p class="text-xs text-[#999999] leading-relaxed font-mono">{{ vital.description }}</p>
        </div>

        <!-- Monochrome Distribution Bar -->
        <div class="flex flex-col gap-1.5 pt-2 border-t border-white/10" v-if="vital.distribution">
          <div class="h-1.5 w-full bg-[#222222] overflow-hidden flex">
            <div class="h-full bg-white" :style="{ width: vital.distribution.good + '%' }"></div>
            <div class="h-full bg-[#999999]" :style="{ width: vital.distribution.average + '%' }"></div>
            <div class="h-full bg-white/30" :style="{ width: vital.distribution.poor + '%' }"></div>
          </div>
          <div class="flex justify-between text-[10px] text-[#999999] tracking-wider">
            <span>{{ vital.distribution.good }}% GOOD</span>
            <span>{{ vital.distribution.poor }}% POOR</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  metrics: { type: Array, required: true }
});
</script>
