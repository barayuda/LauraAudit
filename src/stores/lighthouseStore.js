import { defineStore } from 'pinia';
import { LighthouseEngine } from '../services/lighthouseEngine';

// Get initial theme preference from localStorage or OS preference
function getInitialTheme() {
  const saved = localStorage.getItem('lighthouse_theme');
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  // Default fallback to system preference or dark mode
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return true;
}

const PRESET_TARGETS_KEY = 'lighthouse_preset_targets';

const DEFAULT_PRESET_TARGETS = [
  { label: 'NVIDIA.COM', url: 'https://www.nvidia.com' },
  { label: 'GOOGLE.COM', url: 'https://www.google.com' },
  { label: 'MICROSOFT.COM', url: 'https://www.microsoft.com' }
];

// User-managed quick-audit shortcuts (persisted in localStorage so the
// user's own preset list survives reloads, seeded with defaults on first run).
function getInitialPresetTargets() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRESET_TARGETS_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    // fall through to defaults on malformed/missing localStorage data
  }
  return DEFAULT_PRESET_TARGETS;
}

function labelFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toUpperCase();
  } catch {
    return url.toUpperCase();
  }
}

export const useLighthouseStore = defineStore('lighthouse', {
  state: () => ({
    currentUrl: 'https://www.nvidia.com',
    formFactor: 'desktop', // 'desktop' | 'mobile'
    networkPreset: '4g',
    isAuditing: false,
    activeTab: 'studio', // 'studio' | 'monitoring' | 'ai-agent' | 'benchmark'
    auditResult: null,

    // Persistent Theme Mode (Persisted in localStorage)
    isDarkMode: getInitialTheme(),

    // User-managed preset audit targets (Persisted in localStorage)
    presetTargets: getInitialPresetTargets(),

    // Monitored URLs with historical trend metrics
    monitoredUrls: [
      {
        url: 'https://www.nvidia.com',
        name: 'NVIDIA.COM',
        category: 'Production',
        currentScores: { performance: 94, accessibility: 96, bestPractices: 100, seo: 98, lcp: '1.2s', cls: '0.01' },
        history: [
          { date: 'Jul 20', perf: 88, lcp: 1.8, cls: 0.04 },
          { date: 'Jul 21', perf: 90, lcp: 1.6, cls: 0.03 },
          { date: 'Jul 22', perf: 91, lcp: 1.5, cls: 0.02 },
          { date: 'Jul 23', perf: 89, lcp: 1.7, cls: 0.03 },
          { date: 'Jul 24', perf: 93, lcp: 1.3, cls: 0.01 },
          { date: 'Jul 25', perf: 94, lcp: 1.2, cls: 0.01 },
          { date: 'Jul 26', perf: 94, lcp: 1.2, cls: 0.01 }
        ]
      },
      {
        url: 'https://www.google.com',
        name: 'GOOGLE.COM',
        category: 'Search',
        currentScores: { performance: 90, accessibility: 94, bestPractices: 96, seo: 96, lcp: '1.5s', cls: '0.02' },
        history: [
          { date: 'Jul 20', perf: 84, lcp: 2.1, cls: 0.05 },
          { date: 'Jul 22', perf: 87, lcp: 1.9, cls: 0.03 },
          { date: 'Jul 24', perf: 89, lcp: 1.6, cls: 0.02 },
          { date: 'Jul 26', perf: 90, lcp: 1.5, cls: 0.02 }
        ]
      },
      {
        url: 'https://example.com/checkout',
        name: 'E-Commerce Checkout Flow',
        category: 'Funnel',
        currentScores: { performance: 76, accessibility: 88, bestPractices: 90, seo: 92, lcp: '2.8s', cls: '0.12' },
        history: [
          { date: 'Jul 20', perf: 70, lcp: 3.4, cls: 0.18 },
          { date: 'Jul 22', perf: 72, lcp: 3.1, cls: 0.15 },
          { date: 'Jul 24', perf: 74, lcp: 2.9, cls: 0.14 },
          { date: 'Jul 26', perf: 76, lcp: 2.8, cls: 0.12 }
        ]
      }
    ],

    // Benchmark comparison URLs
    benchmarkUrls: {
      urlA: 'https://www.nvidia.com',
      urlB: 'https://www.google.com',
      resultA: null,
      resultB: null
    },

    // AI Agent State
    aiAgent: {
      activeModel: 'Gemini 3.6 Flash (High)',
      autoFixMode: true,
      lastAgentAction: 'Generated 3 optimization patches for LCP & CLS',
      apiCallCount: 142,
      webhookUrl: 'https://api.example.com/v1/lighthouse-agent/webhook'
    }
  }),

  getters: {
    currentAudit: (state) => state.auditResult
  },

  actions: {
    toggleTheme() {
      this.isDarkMode = !this.isDarkMode;
      localStorage.setItem('lighthouse_theme', this.isDarkMode ? 'dark' : 'light');
      this.applyTheme();
    },

    applyTheme() {
      if (this.isDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    },

    async runAudit(url = this.currentUrl, formFactor = this.formFactor) {
      this.isAuditing = true;
      this.currentUrl = url;
      this.formFactor = formFactor;

      try {
        const result = await LighthouseEngine.runAudit(url, formFactor, this.networkPreset);
        this.auditResult = result;
        this.recordAuditHistory(result);
      } finally {
        this.isAuditing = false;
      }
    },

    async runBenchmark() {
      this.isAuditing = true;
      try {
        const [resA, resB] = await Promise.all([
          LighthouseEngine.runAudit(this.benchmarkUrls.urlA, 'desktop'),
          LighthouseEngine.runAudit(this.benchmarkUrls.urlB, 'desktop')
        ]);
        this.benchmarkUrls.resultA = resA;
        this.benchmarkUrls.resultB = resB;
        this.recordAuditHistory(resA);
        this.recordAuditHistory(resB);
      } finally {
        this.isAuditing = false;
      }
    },

    // Best-effort local persistence: every SPA-run audit (live or fallback) is
    // POSTed to the Vite dev/preview middleware, which appends it to
    // .data-laura/history.json in the same shape mcp-server uses for its own
    // history file. Silently no-ops if there's no server behind the request
    // (e.g. a static production host with no dev/preview middleware).
    recordAuditHistory(result) {
      fetch('/api/audit-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: result.metadata.url,
          formFactor: result.metadata.formFactor,
          fetchTime: result.metadata.fetchTime,
          scores: result.scores,
          isLive: result.metadata.isLive,
          fallbackReason: result.metadata.fallbackReason || null,
          source: 'spa'
        })
      }).catch(() => {});
    },

    setFormFactor(ff) {
      this.formFactor = ff;
      if (this.auditResult) {
        this.runAudit(this.currentUrl, ff);
      }
    },

    setActiveTab(tab) {
      this.activeTab = tab;
    },

    addPresetTarget(rawUrl) {
      let url = rawUrl.trim();
      if (!url) return;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }
      if (this.presetTargets.some((p) => p.url === url)) return;

      this.presetTargets.push({ label: labelFromUrl(url), url });
      localStorage.setItem(PRESET_TARGETS_KEY, JSON.stringify(this.presetTargets));
    },

    removePresetTarget(url) {
      this.presetTargets = this.presetTargets.filter((p) => p.url !== url);
      localStorage.setItem(PRESET_TARGETS_KEY, JSON.stringify(this.presetTargets));
    }
  }
});
