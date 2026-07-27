<template>
  <div class="flex flex-col gap-6 font-mono">
    <!-- Header Banner -->
    <div class="laura-panel p-6 flex items-center justify-between flex-wrap gap-4 bg-black border border-white/30">
      <div class="flex items-center gap-4">
        <div class="px-3 py-1.5 border border-white text-white text-xs font-bold uppercase tracking-laura-mono">
          🤖 AGENT-API V1.0
        </div>
        <div>
          <h2 class="text-xl md:text-2xl font-normal uppercase tracking-laura-hero text-white font-sans">
            AI AGENT INTEGRATION & AUTOMATION STUDIO
          </h2>
          <p class="text-xs text-[#999999] font-mono">
            Expose your web app's Lighthouse scores, Core Web Vitals, and auto-remediation tools to LLMs & Autonomous Agents.
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2 px-3.5 py-1.5 border border-white/30 text-white text-xs uppercase tracking-laura-mono font-bold">
        <span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
        <span>AGENT API LISTENER READY</span>
      </div>
    </div>

    <!-- 3 Cards Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Tool Schema -->
      <div class="laura-panel flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <h4 class="text-xs font-bold uppercase tracking-laura-mono text-white">1. AGENT TOOL SCHEMA</h4>
          <span class="px-2 py-0.5 text-[9px] border border-white/30 text-white">OPENAI / GEMINI</span>
        </div>
        <p class="text-xs text-[#999999] font-sans">JSON schema ready to register as a custom tool in Function Calling or Agentic Workflows.</p>
        <div class="relative border border-white/20 overflow-hidden">
          <button @click="copyText(toolSchemaJson, 'schema')" class="absolute top-2 right-2 btn-laura-secondary !px-2 !py-0.5 text-[9px]">
            {{ copyStatus.schema ? 'COPIED!' : 'COPY SCHEMA' }}
          </button>
          <pre class="p-3 text-xs bg-black text-white max-h-56 overflow-y-auto"><code>{{ toolSchemaJson }}</code></pre>
        </div>
      </div>

      <!-- cURL / CLI -->
      <div class="laura-panel flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <h4 class="text-xs font-bold uppercase tracking-laura-mono text-white">2. AGENT CURL COMMAND</h4>
          <span class="px-2 py-0.5 text-[9px] border border-white/30 text-white">CI/CD PIPELINE</span>
        </div>
        <p class="text-xs text-[#999999] font-sans">Trigger automated Lighthouse audits directly from GitHub Actions, AI scripts, or CLI agents.</p>
        <div class="relative border border-white/20 overflow-hidden">
          <button @click="copyText(cliCommand, 'cli')" class="absolute top-2 right-2 btn-laura-secondary !px-2 !py-0.5 text-[9px]">
            {{ copyStatus.cli ? 'COPIED!' : 'COPY CURL' }}
          </button>
          <pre class="p-3 text-xs bg-black text-white max-h-40 overflow-y-auto"><code>{{ cliCommand }}</code></pre>
        </div>

        <div class="p-2.5 bg-black border border-white/20 flex flex-col gap-1 text-xs">
          <span class="text-[9px] text-[#999999] uppercase tracking-laura-mono">WEBHOOK ENDPOINT:</span>
          <code class="text-white truncate">{{ store.aiAgent.webhookUrl }}</code>
        </div>
      </div>

      <!-- Autonomous Agent -->
      <div class="laura-panel flex flex-col gap-3">
        <div class="flex items-center justify-between border-b border-white/10 pb-2">
          <h4 class="text-xs font-bold uppercase tracking-laura-mono text-white">3. AUTONOMOUS AGENT</h4>
          <span class="px-2 py-0.5 text-[9px] border border-white/30 text-white">LIVE CLAUDE ANALYSIS</span>
        </div>
        <p class="text-xs text-[#999999] font-sans">Sends the current audit's real scores & opportunities to Claude via a local proxy, and gets back genuine remediation patches.</p>

        <button @click="runAgent" :disabled="isSimulating" class="btn-laura-pill w-full">
          <span>{{ isSimulating ? 'AGENT ANALYZING REAL AUDIT DATA...' : '🚀 LAUNCH AUTONOMOUS AGENT' }}</span>
        </button>

        <div class="p-3 bg-black border border-white/20 text-xs h-48 flex flex-col gap-2">
          <div class="text-[9px] text-[#999999] border-b border-white/10 pb-1 uppercase tracking-laura-mono">AGENT LOG STREAM:</div>
          <div class="flex-1 overflow-y-auto flex flex-col gap-1.5 text-[10px]">
            <div v-if="!agentLogs.length" class="text-[#999999]">
              Idle. Run an audit in the Studio tab, then launch the agent for a real Claude-powered analysis of your results.
            </div>
            <div v-for="(log, idx) in agentLogs" :key="idx" class="leading-relaxed" :class="log.type === 'warn' ? 'text-amber-400' : 'text-white'">
              <span class="text-[#999999]">[{{ log.time }}]</span> {{ log.text }}
            </div>
            <div v-if="isSimulating" class="text-white animate-pulse">
              <span class="text-[#999999]">[{{ currentTime }}]</span> ⏳ AGENT PROCESSING...
            </div>
          </div>
        </div>

        <div v-if="agentPatches.length" class="flex flex-col gap-2 max-h-72 overflow-y-auto">
          <div class="text-[9px] text-[#999999] uppercase tracking-laura-mono">AGENT-GENERATED PATCHES:</div>
          <div v-for="(patch, idx) in agentPatches" :key="idx" class="p-3 bg-black border border-white/20 flex flex-col gap-2 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="text-white font-bold">{{ patch.title }}</span>
              <button @click="copyText(patch.codeSnippet, `patch-${idx}`)" class="btn-laura-secondary !px-2 !py-0.5 text-[9px] shrink-0">
                {{ copyStatus[`patch-${idx}`] ? 'COPIED!' : 'COPY' }}
              </button>
            </div>
            <p class="text-[#999999] font-sans">{{ patch.rationale }}</p>
            <pre class="p-2 bg-black text-white border border-white/10 overflow-x-auto"><code>{{ patch.codeSnippet }}</code></pre>
            <span v-if="patch.projectedImpact" class="text-[10px] text-[#999999]">PROJECTED IMPACT: {{ patch.projectedImpact }}</span>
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

const agentLogs = ref([]);
const agentPatches = ref([]);

function nowStr() {
  return new Date().toLocaleTimeString();
}

function copyText(txt, key) {
  navigator.clipboard.writeText(txt);
  copyStatus.value[key] = true;
  setTimeout(() => { copyStatus.value[key] = false; }, 2000);
}

// Calls the local dev/preview proxy (vite-plugins/laura-agent-proxy.js), which forwards
// the CURRENT audit's real scores/opportunities to Anthropic's API and returns genuine
// analysis + patches — replacing what used to be a scripted setTimeout demo.
async function runAgent() {
  if (!store.auditResult) {
    agentLogs.value = [{ time: nowStr(), text: '⚠️ Run an audit in the Studio tab first — the agent needs real data to analyze.', type: 'warn' }];
    return;
  }

  isSimulating.value = true;
  agentPatches.value = [];
  agentLogs.value = [{ time: nowStr(), text: `🤖 AGENT TRIGGERED: Requesting real analysis for ${store.currentUrl}`, type: 'info' }];

  try {
    const res = await fetch('/api/agent/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: store.currentUrl,
        formFactor: store.formFactor,
        scores: store.auditResult.scores,
        webVitals: store.auditResult.webVitals,
        opportunities: store.auditResult.opportunities,
        agenticBrowsing: store.auditResult.agenticBrowsing
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }

    for (const log of data.logs || []) {
      agentLogs.value.push({ time: nowStr(), text: log.text, type: log.type });
      await new Promise(r => setTimeout(r, 350));
    }
    agentPatches.value = data.patches || [];
    if (data.summary) {
      agentLogs.value.push({ time: nowStr(), text: `📋 ${data.summary}`, type: 'success' });
    }
  } catch (err) {
    agentLogs.value.push({ time: nowStr(), text: `❌ ${err.message || err}`, type: 'warn' });
  } finally {
    isSimulating.value = false;
  }
}
</script>
