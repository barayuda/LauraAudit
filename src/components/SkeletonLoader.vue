<template>
  <div class="flex flex-col gap-6 font-mono bugatti-scanning relative" role="status" aria-busy="true" aria-label="Executing LauraAudit Lighthouse Audit Telemetry">
    <span class="sr-only">Running LauraAudit Lighthouse audit telemetry...</span>

    <!-- Top Status Banner -->
    <div class="p-4 bg-black border border-white/30 flex items-center justify-between flex-wrap gap-2 text-xs">
      <div class="flex items-center gap-3">
        <span class="w-2 h-2 rounded-full bg-white animate-ping"></span>
        <span class="text-white font-bold uppercase tracking-bugatti-mono">EXECUTING LAURAAUDIT LIGHTHOUSE AUDIT TELEMETRY...</span>
      </div>
      <span class="text-[#999999]">FORM FACTOR: {{ formFactor.toUpperCase() }} | STAGE: EXTRACTING DOM METRICS</span>
    </div>

    <!-- 4 Radial Gauges Skeletons -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div v-for="i in 4" :key="i" class="bugatti-panel flex flex-col items-center gap-3 bg-black border border-white/15 animate-pulse p-5">
        <div class="w-20 h-20 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
        <div class="h-3 w-20 bg-white/20"></div>
        <div class="h-2 w-16 bg-white/10"></div>
      </div>
    </div>

    <!-- Web Vitals Grid Skeletons -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div v-for="i in 6" :key="i" class="bugatti-panel flex flex-col gap-3 bg-black border border-white/15 animate-pulse p-4">
        <div class="flex justify-between">
          <div class="h-4 w-12 bg-white/20"></div>
          <div class="h-4 w-16 bg-white/20"></div>
        </div>
        <div class="h-8 w-24 bg-white/30"></div>
        <div class="h-3 w-3/4 bg-white/10"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  formFactor: { type: String, default: 'desktop' }
});
</script>
