<template>
  <div class="flex flex-col gap-6 font-mono">
    <!-- Header Banner -->
    <div class="bugatti-panel p-6 flex items-center justify-between flex-wrap gap-4 bg-black border border-white/30">
      <div class="flex items-center gap-4">
        <div class="px-3 py-1.5 border border-white text-white text-xs font-bold uppercase tracking-bugatti-mono">
          🤖 AGENT-API V1.0
        </div>
        <div>
          <h2 class="text-xl md:text-2xl font-normal uppercase tracking-bugatti-hero text-white font-sans">
            AI AGENT INTEGRATION & AUTOMATION STUDIO
          </h2>
          <p class="text-xs text-[#999999] font-mono">
            Expose your web app's Lighthouse scores, Core Web Vitals, and auto-remediation tools to LLMs & Autonomous Agents.
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2 px-3.5 py-1.5 border border-white/30 text-white text-xs uppercase tracking-bugatti-mono font-bold">
        <span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
        <span>AGENT API LISTENER READY</span>
      </div>
    </div>

    <!-- 3 Cards Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Tool Schema -->
      <div class="bugatti-panel flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <h4 class="text-xs font-bold uppercase tracking-bugatti-mono text-white">1. AGENT TOOL SCHEMA</h4>
          <span class="px-2 py-0.5 text-[9px] border border-white/30 text-white">OPENAI / GEMINI</span>
        </div>
        <p class="text-xs text-[#999999] font-sans">JSON schema ready to register as a custom tool in Function Calling or Agentic Workflows.</p>
        <div class="relative border border-white/20 overflow-hidden">
          <button @click="copyText(toolSchemaJson, 'schema')" class="absolute top-2 right-2 btn-bugatti-secondary !px-2 !py-0.5 text-[9px]">
            {{ copyStatus.schema ? 'COPIED!' : 'COPY SCHEMA' }}
          </button>
          <pre class="p-3 text-xs bg-black text-white max-h-56 overflow-y-auto"><code>{{ toolSchemaJson }}</code></pre>
        </div>
      </div>

      <!-- cURL / CLI -->
      <div class="bugatti-panel flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <h4 class="text-xs font-bold uppercase tracking-bugatti-mono text-white">2. AGENT CURL COMMAND</h4>
          <span class="px-2 py-0.5 text-[9px] border border-white/30 text-white">CI/CD PIPELINE</span>
        </div>
        <p class="text-xs text-[#999999] font-sans">Trigger automated Lighthouse audits directly from GitHub Actions, AI scripts, or CLI agents.</p>
        <div class="relative border border-white/20 overflow-hidden">
          <button @click="copyText(cliCommand, 'cli')" class="absolute top-2 right-2 btn-bugatti-secondary !px-2 !py-0.5 text-[9px]">
            {{ copyStatus.cli ? 'COPIED!' : 'COPY CURL' }}
          </button>
          <pre class="p-3 text-xs bg-black text-white max-h-40 overflow-y-auto"><code>{{ cliCommand }}</code></pre>
        </div>

        <div class="p-2.5 bg-black border border-white/20 flex flex-col gap-1 text-xs">
          <span class="text-[9px] text-[#999999] uppercase tracking-bugatti-mono">WEBHOOK ENDPOINT:</span>
          <code class="text-white truncate">{{ store.aiAgent.webhookUrl }}</code>
        </div>
      </div>

      <!-- Synthetic Agent Simulator -->
      <div class="bugatti-panel flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <h4 class="text-xs font-bold uppercase tracking-bugatti-mono text-white">3. AGENT SIMULATOR</h4>
          <span class="px-2 py-0.5 text-[9px] border border-white/30 text-white">INTERACTIVE SIM</span>
        </div>
        <p class="text-xs text-[#999999] font-sans">Simulate an autonomous agent inspecting your app routes, evaluating scores, and issuing patches.</p>

        <button @click="runSimulation" :disabled="isSimulating" class="btn-bugatti-pill w-full">
          <span>{{ isSimulating ? 'AGENT INSPECTING ROUTE...' : '🚀 LAUNCH AUTONOMOUS AGENT' }}</span>
        </button>

        <div class="p-3 bg-black border border-white/20 text-xs h-48 flex flex-col gap-2">
          <div class="text-[9px] text-[#999999] border-b border-white/10 pb-1 uppercase tracking-bugatti-mono">AGENT LOG STREAM:</div>
          <div class="flex-1 overflow-y-auto flex flex-col gap-1.5 text-[10px]">
            <div v-for="(log, idx) in agentLogs" :key="idx" class="leading-relaxed text-white">
              <span class="text-[#999999]">[{{ log.time }}]</span> {{ log.text }}
            </div>
            <div v-if="isSimulating" class="text-white animate-pulse">
              <span class="text-[#999999]">[{{ currentTime }}]</span> ⏳ AGENT PROCESSING DOM NODES...
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useLighthouseStore } from '../stores/lighthouseStore';
import { LighthouseEngine } from '../services/lighthouseEngine';

const store = useLighthouseStore();

const toolSchemaJson = computed(() => {
  return JSON.stringify(LighthouseEngine.getAgentToolSchema(), null, 2);
});

const cliCommand = computed(() => {
  return `curl -X POST "${store.aiAgent.webhookUrl}" \\\n  -H "Authorization: Bearer agy_sk_8f93a21" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "url": "${store.currentUrl}",\n    "formFactor": "${store.formFactor}",\n    "autoRemediate": true\n  }'`;
});

const isSimulating = ref(false);
const copyStatus = ref({ schema: false, cli: false });
const currentTime = ref(new Date().toLocaleTimeString());

const agentLogs = ref([
  { time: '14:50:02', text: 'Agent initialized on target: https://www.sentineltech.com/en', type: 'info' },
  { time: '14:50:03', text: 'Audit payload received. Performance: 94/100, LCP: 1.2s', type: 'success' },
  { time: '14:50:04', text: 'Detected 2 minor render-blocking CSS files.', type: 'warn' },
  { time: '14:50:05', text: 'Optimization patch generated: preload stylesheet & defer scripts.', type: 'success' }
]);

function copyText(txt, key) {
  navigator.clipboard.writeText(txt);
  copyStatus.value[key] = true;
  setTimeout(() => { copyStatus.value[key] = false; }, 2000);
}

async function runSimulation() {
  isSimulating.value = true;
  const now = () => new Date().toLocaleTimeString();

  agentLogs.value.push({ time: now(), text: `🤖 AGENT TRIGGERED: Initiating deep inspection for ${store.currentUrl}`, type: 'info' });

  await new Promise(r => setTimeout(r, 1000));
  agentLogs.value.push({ time: now(), text: `🔍 Running synthetic headless Chrome audit (${store.formFactor.toUpperCase()})...`, type: 'info' });

  await new Promise(r => setTimeout(r, 1200));
  agentLogs.value.push({ time: now(), text: `📊 Metrics captured: LCP=1.4s, CLS=0.01, INP=95ms. Overall Performance: 92/100`, type: 'success' });

  await new Promise(r => setTimeout(r, 1000));
  agentLogs.value.push({ time: now(), text: `💡 Agent identifying code optimization candidate: Image loading="lazy" missing on 3 product cards.`, type: 'warn' });

  await new Promise(r => setTimeout(r, 1200));
  agentLogs.value.push({ time: now(), text: `✅ Agent generated Pull Request patch #402 with score boost projection +6 points.`, type: 'success' });

  isSimulating.value = false;
}
</script>
