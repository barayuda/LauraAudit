<template>
  <div class="laura-panel flex flex-col gap-4 font-mono">
    <div class="flex items-center justify-between flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
      <div>
        <h4 class="text-sm font-normal uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">VISUAL FILMSTRIP TELEMETRY</h4>
        <span class="text-xs text-slate-600 dark:text-[#999999]">Page rendering progression captured during LauraAudit Lighthouse execution</span>
      </div>
      <span class="px-3 py-1 text-xs uppercase tracking-laura-mono border border-slate-300 dark:border-white/30 text-slate-900 dark:text-white">
        100% VISUAL COMPLETE @ 3.1S
      </span>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
      <div
        v-for="(frame, idx) in filmstrip"
        :key="idx"
        class="flex flex-col items-center gap-2 group"
      >
        <div
          class="w-full aspect-[9/14] border border-white/20 relative overflow-hidden flex items-center justify-center bg-black group-hover:border-white transition-all"
        >
          <div class="w-[90%] h-[90%] flex flex-col gap-1">
            <div class="h-1.5 bg-white/40" v-if="frame.percent >= 25"></div>
            <div class="flex-1 flex gap-1 border border-white/20 p-1" v-if="frame.percent >= 60">
              <div class="flex-1 bg-white/20"></div>
              <div class="w-2/5 bg-white/40"></div>
            </div>
            <div class="flex gap-1" v-if="frame.percent >= 85">
              <div class="flex-1 h-4 bg-white/10"></div>
              <div class="flex-1 h-4 bg-white/10"></div>
            </div>
            <div class="h-1 bg-white/30" v-if="frame.percent >= 98"></div>
          </div>
          <span class="absolute top-1 right-1 bg-black text-[9px] px-1.5 py-0.5 border border-white/30 text-white">
            {{ frame.percent }}%
          </span>
        </div>
        <span class="px-3 py-0.5 border border-slate-300 dark:border-white/20 text-xs text-slate-900 dark:text-white">
          {{ frame.time }}
        </span>
        <span class="text-[10px] text-slate-500 dark:text-[#999999] text-center font-sans tracking-wide line-clamp-1">
          {{ frame.label }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  filmstrip: { type: Array, required: true }
});
</script>
