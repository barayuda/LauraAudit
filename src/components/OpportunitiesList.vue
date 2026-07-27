<template>
  <div class="flex flex-col gap-4 font-mono">
    <!-- Header & Category Filter -->
    <div class="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 dark:border-white/10 pb-3">
      <div>
        <h3 class="text-sm font-normal uppercase tracking-laura-caps text-slate-900 dark:text-white font-sans">OPPORTUNITIES & DIAGNOSTIC RECOMMENDATIONS</h3>
        <p class="text-xs text-slate-600 dark:text-[#999999]">Technical optimizations to elevate page load speed and Core Web Vitals telemetry.</p>
      </div>
      <div class="flex gap-2 text-xs">
        <button
          v-for="cat in ['All', 'Performance', 'Visual Stability']"
          :key="cat"
          @click="selectedCategory = cat"
          class="btn-laura-secondary text-[11px]"
          :class="{ 'btn-laura-secondary-active': selectedCategory === cat }"
          :aria-pressed="selectedCategory === cat"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <!-- Opportunities Accordion List -->
    <div class="flex flex-col gap-3">
      <div
        v-for="opp in filteredOpportunities"
        :key="opp.id"
        class="laura-panel p-0 overflow-hidden bg-black border border-white/20"
      >
        <div
          @click="toggleOpp(opp.id)"
          class="p-4 flex items-center justify-between cursor-pointer select-none hover:bg-white/5 transition-colors"
        >
          <div class="flex items-center gap-3">
            <span class="w-1.5 h-1.5 bg-white"></span>
            <span class="text-xs uppercase tracking-laura-mono font-bold text-white font-sans">{{ opp.title }}</span>
          </div>

          <div class="flex items-center gap-3 text-xs">
            <span v-if="opp.savingsMs" class="px-2.5 py-0.5 border border-white/30 text-white font-normal">
              ⚡ {{ opp.savingsMs }} MS
            </span>
            <span v-if="opp.savingsKb" class="px-2.5 py-0.5 border border-[#999999]/40 text-[#999999] font-normal">
              📦 {{ opp.savingsKb }} KB
            </span>
            <span class="text-[11px] text-[#999999]">
              {{ activeOppId === opp.id ? '[COLLAPSE ▲]' : '[INSPECT ▼]' }}
            </span>
          </div>
        </div>

        <!-- Expanded Details -->
        <div v-if="activeOppId === opp.id" class="p-4 pt-3 border-t border-white/15 bg-black flex flex-col gap-4">
          <p class="text-xs text-[#999999] leading-relaxed font-sans">{{ opp.description }}</p>

          <!-- Culprits -->
          <div v-if="opp.culpritNodes && opp.culpritNodes.length" class="flex flex-col gap-2">
            <h5 class="text-[10px] uppercase tracking-laura-mono text-[#999999]">CULPRIT DOM NODES & ASSETS:</h5>
            <div class="flex flex-col gap-2 font-mono">
              <div
                v-for="(node, idx) in opp.culpritNodes"
                :key="idx"
                class="p-3 bg-black border border-white/20 text-xs flex items-center justify-between flex-wrap gap-2 text-white"
              >
                <code class="break-all font-normal">{{ node.snippet }}</code>
                <span class="text-[10px] text-[#999999]">SIZE: {{ node.size }} | WASTED: {{ node.wastedMs }}MS</span>
              </div>
            </div>
          </div>

          <!-- AI Patch -->
          <div v-if="opp.aiPatch" class="p-4 border border-white/30 bg-black flex flex-col gap-3">
            <div class="flex items-center justify-between">
              <span class="text-xs uppercase tracking-laura-mono font-bold text-white">🤖 AI AGENT REMEDIATION PATCH</span>
              <button
                @click="copyCode(opp.aiPatch.codeSnippet)"
                class="btn-laura-pill text-[10px] py-1 px-4"
              >
                {{ copied ? 'COPIED TO CLIPBOARD ✓' : 'COPY PATCH CODE' }}
              </button>
            </div>
            <p class="text-xs text-[#999999] font-sans">{{ opp.aiPatch.title }}</p>
            <pre class="p-3 bg-black text-xs text-white border border-white/20 overflow-x-auto"><code>{{ opp.aiPatch.codeSnippet }}</code></pre>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  opportunities: { type: Array, default: () => [] }
});

const selectedCategory = ref('All');
const activeOppId = ref(null);
const copied = ref(false);

const filteredOpportunities = computed(() => {
  const opps = props.opportunities || [];
  if (selectedCategory.value === 'All') return opps;
  return opps.filter(o => o && o.category === selectedCategory.value);
});

function toggleOpp(id) {
  activeOppId.value = activeOppId.value === id ? null : id;
}

function copyCode(text) {
  navigator.clipboard.writeText(text);
  copied.value = true;
  setTimeout(() => { copied.value = false; }, 2000);
}
</script>
