<template>
  <div class="flex flex-col gap-4 font-mono">
    <!-- Header -->
    <div class="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 dark:border-white/10 pb-3">
      <div>
        <h3 class="text-sm font-normal uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">
          AGENTIC BROWSING <span class="text-slate-500 dark:text-[#999999]">[EXPERIMENTAL]</span>
        </h3>
        <p class="text-xs text-slate-600 dark:text-[#999999]">How well this page can be read and operated by an AI browsing agent (WebMCP, agent-accessibility, llms.txt).</p>
      </div>
      <span class="text-[10px] uppercase tracking-laura-mono px-2.5 py-0.5 border border-slate-300 dark:border-white/30 text-slate-900 dark:text-white">
        {{ data.summary }}
      </span>
    </div>

    <!-- Unavailable state -->
    <div v-if="!data.available" class="laura-panel p-6 flex flex-col gap-2 bg-black border border-white/15">
      <span class="text-xs uppercase tracking-laura-mono text-white">NOT AVAILABLE FROM THIS AUDIT SOURCE</span>
      <p class="text-xs text-[#999999] leading-relaxed font-sans">{{ data.note }}</p>
    </div>

    <!-- Checks grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div
        v-for="check in data.checks"
        :key="check.id"
        class="laura-panel flex flex-col gap-2 bg-black border border-white/15"
      >
        <div class="flex items-center justify-between">
          <span class="text-[10px] text-[#999999] uppercase tracking-laura-mono">{{ check.group }}</span>
          <span
            class="text-[10px] uppercase tracking-laura-mono px-2 py-0.5 border"
            :class="statusBadgeClass(check.status)"
          >
            {{ statusLabel(check.status) }}
          </span>
        </div>
        <span class="text-xs font-bold uppercase tracking-wider text-white font-sans">{{ check.title }}</span>
        <p class="text-xs text-[#999999] leading-relaxed font-sans">{{ check.description }}</p>
      </div>
    </div>

    <p v-if="data.available" class="text-[11px] text-[#999999] leading-relaxed font-sans">{{ data.note }}</p>
  </div>
</template>

<script setup>
const props = defineProps({
  data: {
    type: Object,
    default: () => ({ available: false, summary: 'NO DATA', checks: [], note: '' })
  }
});

function statusLabel(status) {
  if (status === 'passed') return 'PASSED';
  if (status === 'failed') return 'FAILED';
  if (status === 'not_applicable') return 'N/A';
  return 'UNKNOWN';
}

function statusBadgeClass(status) {
  if (status === 'passed') return 'border-white text-white';
  if (status === 'failed') return 'border-white/30 text-[#999999]';
  return 'border-white/15 text-[#999999]/60';
}
</script>
