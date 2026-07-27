import { defineStore } from 'pinia';
import { LighthouseEngine } from '../services/lighthouseEngine';
import { router } from '../router';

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

const TRACKED_ROUTES_KEY = 'lighthouse_tracked_routes';

const DEFAULT_TRACKED_ROUTES = [
  { url: 'https://www.nvidia.com', name: 'NVIDIA.COM', category: 'Production' },
  { url: 'https://www.google.com', name: 'GOOGLE.COM', category: 'Search' },
  { url: 'https://www.microsoft.com', name: 'MICROSOFT.COM', category: 'Production' }
];

// Routes under long-term regression monitoring (distinct from presetTargets,
// which are just quick-audit shortcuts) — persisted in localStorage, seeded
// with defaults on first run. The Monitoring tab derives every score/trend it
// shows from real recorded audit history for these URLs, not from stored
// fake numbers, so this list only ever holds *which* URLs to track.
function getInitialTrackedRoutes() {
  try {
    const saved = JSON.parse(localStorage.getItem(TRACKED_ROUTES_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    // fall through to defaults on malformed/missing localStorage data
  }
  return DEFAULT_TRACKED_ROUTES;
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
    isBenchmarking: false,
    auditResult: null,

    // Persistent Theme Mode (Persisted in localStorage)
    isDarkMode: getInitialTheme(),

    // User-managed preset audit targets (Persisted in localStorage)
    presetTargets: getInitialPresetTargets(),

    // User-managed routes under long-term monitoring (Persisted in localStorage).
    // Their scores/trends are computed live from real audit history, not stored here.
    trackedRoutes: getInitialTrackedRoutes(),

    // Benchmark comparison URLs — each target has its own independent form
    // factor so e.g. Target A/desktop can be compared against Target B/mobile.
    benchmarkUrls: {
      urlA: 'https://www.nvidia.com',
      urlB: 'https://www.google.com',
      formFactorA: 'desktop',
      formFactorB: 'desktop',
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
    currentAudit: (state) => state.auditResult,
    // Derived from the router's current route rather than stored state, so
    // the URL is the single source of truth for which tab is active — the
    // browser back/forward buttons, a shared link, and a hard refresh all
    // land on the right tab for free.
    activeTab: () => router.currentRoute.value.name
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

    // Runs two real (or gracefully-fallback) audits in parallel — each against
    // its own form factor — and stores both full results, so BenchmarkView can
    // compute a genuine delta instead of showing static mock numbers regardless
    // of which URLs/form factors were selected. Uses its own isBenchmarking flag
    // (not isAuditing) so a benchmark run in progress doesn't paint the
    // unrelated Studio tab's skeleton loader.
    async runBenchmark(
      urlA = this.benchmarkUrls.urlA,
      urlB = this.benchmarkUrls.urlB,
      formFactorA = this.benchmarkUrls.formFactorA,
      formFactorB = this.benchmarkUrls.formFactorB
    ) {
      this.isBenchmarking = true;
      this.benchmarkUrls.urlA = urlA;
      this.benchmarkUrls.urlB = urlB;
      this.benchmarkUrls.formFactorA = formFactorA;
      this.benchmarkUrls.formFactorB = formFactorB;
      try {
        const [resA, resB] = await Promise.all([
          LighthouseEngine.runAudit(urlA, formFactorA, this.networkPreset),
          LighthouseEngine.runAudit(urlB, formFactorB, this.networkPreset)
        ]);
        this.benchmarkUrls.resultA = resA;
        this.benchmarkUrls.resultB = resB;
        this.recordAuditHistory(resA);
        this.recordAuditHistory(resB);
      } finally {
        this.isBenchmarking = false;
      }
    },

    // Best-effort local persistence: every SPA-run audit (live or fallback) is
    // POSTed to the Vite dev/preview middleware, which appends it to
    // .data-laura/history.json in the same shape mcp-server uses for its own
    // history file. Silently no-ops if there's no server behind the request
    // (e.g. a static production host with no dev/preview middleware).
    recordAuditHistory(result) {
      const vital = (id) => result.webVitals?.find((v) => v.id === id)?.value ?? null;
      fetch('/api/audit-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: result.metadata.url,
          formFactor: result.metadata.formFactor,
          fetchTime: result.metadata.fetchTime,
          scores: result.scores,
          lcp: vital('lcp'),
          cls: vital('cls'),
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
      if (router.currentRoute.value.name !== tab) {
        router.push({ name: tab });
      }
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
    },

    addTrackedRoute(rawUrl, category = 'Uncategorized') {
      let url = rawUrl.trim();
      if (!url) return;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }
      if (this.trackedRoutes.some((r) => r.url === url)) return;

      this.trackedRoutes.push({ url, name: labelFromUrl(url), category });
      localStorage.setItem(TRACKED_ROUTES_KEY, JSON.stringify(this.trackedRoutes));
    },

    removeTrackedRoute(url) {
      this.trackedRoutes = this.trackedRoutes.filter((r) => r.url !== url);
      localStorage.setItem(TRACKED_ROUTES_KEY, JSON.stringify(this.trackedRoutes));
    }
  }
});
