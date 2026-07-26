<template>
  <div
    class="bugatti-panel flex flex-col items-center gap-3 relative overflow-hidden"
    role="region"
    :aria-label="`${title} telemetry score: ${displayScore} out of 100`"
  >
    <div class="w-24 h-24 relative flex items-center justify-center" role="img" :aria-label="`${title} score gauge ${displayScore} percent`">
      <svg viewBox="0 0 120 120" class="w-full h-full -rotate-90">
        <!-- Background Track -->
        <circle
          cx="60"
          cy="60"
          r="50"
          class="fill-none stroke-slate-200 dark:stroke-[#222222] stroke-[6]"
        />
        <!-- Progress Ring -->
        <circle
          cx="60"
          cy="60"
          r="50"
          class="fill-none stroke-[6] stroke-linecap-square transition-all duration-700 ease-out stroke-slate-900 dark:stroke-white"
          :style="progressStyle"
        />
      </svg>
      <div class="absolute inset-0 flex items-center justify-center">
        <span class="text-2xl font-mono tracking-tight text-slate-900 dark:text-white font-normal">
          {{ displayScore }}
        </span>
      </div>
    </div>

    <div class="flex flex-col items-center gap-1.5 text-center">
      <span class="text-xs font-mono uppercase tracking-bugatti-mono text-slate-500 dark:text-[#999999]">{{ title }}</span>
      <span class="text-[10px] font-mono uppercase tracking-bugatti-mono px-2.5 py-0.5 border border-slate-300 dark:border-white/30 text-slate-900 dark:text-white">
        {{ scoreLabel }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';

const props = defineProps({
  score: { type: Number, default: 0 },
  title: { type: String, required: true }
});

const displayScore = ref(0);

const strokeDashoffset = computed(() => {
  const circumference = 2 * Math.PI * 50;
  return circumference - (props.score / 100) * circumference;
});

const scoreLabel = computed(() => {
  if (props.score >= 90) return 'OPTIMAL [90-100]';
  if (props.score >= 50) return 'MARGINAL [50-89]';
  return 'CRITICAL [0-49]';
});

const progressStyle = computed(() => ({
  strokeDasharray: `${2 * Math.PI * 50}`,
  strokeDashoffset: `${strokeDashoffset.value}`
}));

watch(() => props.score, (newVal) => {
  let start = 0;
  const duration = 800;
  const startTime = performance.now();

  function animate(time) {
    const elapsed = time - startTime;
    const progress = Math.min(elapsed / duration, 1);
    displayScore.value = Math.floor(progress * newVal);
    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      displayScore.value = newVal;
    }
  }
  requestAnimationFrame(animate);
}, { immediate: true });
</script>
