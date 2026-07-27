<template>
  <div class="flex border border-slate-300 dark:border-white/20 p-0.5 font-mono text-[10px] bg-slate-50 dark:bg-black" role="group" aria-label="Device form factor selection">
    <button
      type="button"
      @click="$emit('update:modelValue', 'desktop')"
      :aria-pressed="modelValue === 'desktop'"
      class="px-2 py-0.5 uppercase tracking-laura-mono transition-all focus-visible:ring-1 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
      :class="modelValue === 'desktop'
        ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-bold'
        : 'text-slate-600 hover:text-slate-900 dark:text-[#999999] dark:hover:text-white'"
    >
      DESKTOP
    </button>
    <button
      type="button"
      @click="$emit('update:modelValue', 'mobile')"
      :aria-pressed="modelValue === 'mobile'"
      class="px-2 py-0.5 uppercase tracking-laura-mono transition-all focus-visible:ring-1 focus-visible:ring-slate-900 dark:focus-visible:ring-white"
      :class="modelValue === 'mobile'
        ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-bold'
        : 'text-slate-600 hover:text-slate-900 dark:text-[#999999] dark:hover:text-white'"
    >
      MOBILE
    </button>
  </div>
</template>

<script setup>
defineProps({
  modelValue: { type: String, required: true }
});
defineEmits(['update:modelValue']);
</script>
