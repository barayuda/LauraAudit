# ⚡ LauraAudit

> A production-quality, AI-Agent-enabled Web Audit & Core Web Vitals Monitoring Studio built with **Vue 3**, **Pinia**, **Vite**, and **TailwindCSS**.

[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg?style=for-the-badge)](LICENSE)
[![Vue 3](https://img.shields.io/badge/Vue.js-3.4-black.svg?style=for-the-badge&logo=vuedotjs)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4-black.svg?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-black.svg?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)
[![Pinia](https://img.shields.io/badge/Pinia-2.1-black.svg?style=for-the-badge)](https://pinia.vuejs.org/)

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Design System & Theme Engine](#-design-system--theme-engine)
- [Accessibility & WCAG 21 AA](#-accessibility--wcag-21-aa)
- [AI Agent Hub & Tool Calling](#-ai-agent-hub--tool-calling)
- [Pairing an Agent With a Target Project](#-pairing-an-agent-with-a-target-project)
- [Project Architecture](#-project-architecture)
- [Getting Started](#-getting-started)
- [Local Lighthouse CLI Integration](#-local-lighthouse-cli-integration)
- [License](#-license)

---

## 🔬 Overview

**LauraAudit** is an interactive, autonomous web performance studio designed for developers, engineering teams, and AI Coding Agents. Inspired by **Google PageSpeed Insights** and **[GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse)**, it provides official audit scoring, deep Core Web Vitals telemetry, loading filmstrips, 1-click AI code remediation patches, historical route tracking, and side-by-side URL benchmarks.

---

## ✨ Key Features

### 1. 🚨 Google Lighthouse Audit Suite
- **4 Category Readouts**: Computes official 0–100 scores for **Performance**, **Accessibility**, **Best Practices**, and **SEO Indexing**.
- **Radial Score Gauges**: SVG radial gauges with smooth number animations and explicit status markers (`OPTIMAL [90-100]`, `MARGINAL [50-89]`, `CRITICAL [0-49]`).

### 2. ⚡ Core Web Vitals Telemetry Instruments
- Detailed score distribution bars and threshold metrics for:
  - **LCP** (Largest Contentful Paint)
  - **INP** (Interaction to Next Paint)
  - **CLS** (Cumulative Layout Shift)
  - **FCP** (First Contentful Paint)
  - **TBT** (Total Blocking Time)
  - **TTFB** (Time to First Byte)

### 3. 🎬 Visual Loading Filmstrip Timeline
- 6-frame rendering progression timeline showing visual completion percentages from initial connection (`0.2s`) to fully interactive (`3.1s`).

### 4. 💡 PageSpeed Opportunities & 1-Click AI Code Patches
- Diagnostic accordion detailing culprit DOM nodes, wasted transfer sizes, and 1-click copyable **AI Remediation Code Snippets**.

### 5. 🤖 AI Agent Integration Hub
- **Tool Schema Exporter**: Pre-formatted JSON function calling schemas for **OpenAI GPT-4o / Gemini 1.5 Pro / Anthropic Claude**.
- **cURL & CLI Command Generator**: Copy-pasteable cURL scripts for CI/CD automation.
- **Autonomous Agent**: Sends the current audit's real scores and opportunities to the Anthropic API via a local proxy, streaming back genuine analysis and remediation patches (requires `ANTHROPIC_API_KEY`, see below).

### 6. 📊 Multi-URL Route Performance Tracker
- Track historical performance shifts and LCP regression across production routes with 7-day SVG trend graphs.

### 7. ⚔️ Side-by-Side Benchmark Comparator
- Dual URL input matrix comparing performance scores, load timing deltas, and Web Vitals metrics across competitor sites.

### 8. 🕵️ Agentic Browsing Readiness *(Experimental)*
- Mirrors Lighthouse's new [Agentic Browsing category](https://developer.chrome.com/docs/lighthouse/agentic-browsing/scoring): pass/fail checks for `llms.txt`, agent-accessibility-tree well-formedness, layout stability, and WebMCP tool/schema/form registration — scored as a pass ratio, not 0–100.
- WebMCP-specific checks require Chrome 150+ with the WebMCP origin trial; on other Chrome versions they correctly report as not applicable rather than failing.
- The SPA mocks this section like the rest of its demo data; **`mcp-server/`** runs it for real via genuine headless-Chrome Lighthouse.

---

## 🎨 Design System & Theme Engine

- **Laura-Inspired Monochrome Austerity**: Minimalist cinema-black (`#000000`) and showroom white (`#ffffff`) typography tokens.
- **Adaptive Light Mode ☀️ & Dark Mode 🌙**: Full support for dynamic theme switching with zero flash on page load.
- **`localStorage` Persistence**: Your theme selection is automatically saved in `localStorage` and persists across browser refreshes.

---

## ♿ Accessibility & WCAG 2.1 AA

- **WAI-ARIA Keyboard Navigation**: Arrow keys (`ArrowLeft`, `ArrowRight`, `Home`, `End`) supported across tablists (`role="tablist"`).
- **Universal Focus Visible Rings**: Explicit `focus-visible:ring-2 focus-visible:ring-offset-2` styling on every button, link, and input.
- **Non-Color Indicators**: All status indicators combine text labels (`OPTIMAL`, `MARGINAL`, `CRITICAL`) with numerical scores for screen reader clarity.
- **Content-Matching Skeletons**: Pulse skeleton loader (`SkeletonLoader.vue`) rendered with `role="status"` and `aria-busy="true"`.

---

## 🤖 AI Agent Hub & Tool Calling

External LLM agents can inspect websites using the included `get_lighthouse_score` tool schema:

```json
{
  "name": "get_lighthouse_score",
  "description": "Automated Google Lighthouse and Core Web Vitals auditor tool. Analyzes performance, LCP, INP, CLS, accessibility, and generates actionable optimization patches.",
  "parameters": {
    "type": "object",
    "properties": {
      "url": {
        "type": "string",
        "description": "The target website URL to audit (e.g. https://www.nvidia.com)"
      },
      "formFactor": {
        "type": "string",
        "enum": ["desktop", "mobile"]
      }
    },
    "required": ["url"]
  }
}
```

### Two ways to pair a real agent with LauraAudit

**1. MCP closed loop (audit → patch → re-audit → verify)** — see
**[`mcp-server/`](mcp-server/README.md)**, a local MCP server exposing
`run_lighthouse_audit`, `apply_patch`, and `compare_audits` to Claude Code or
any other MCP-aware agent. The agent reads real Lighthouse diagnostics,
writes the fix itself, applies it to a real repo on disk, re-audits, and
reports a concrete before/after score delta — no invented patches, no
guessed numbers.

**2. Real analysis in the AI Agent Hub tab** — the "🚀 LAUNCH AUTONOMOUS
AGENT" button sends the *current* audit's real scores/opportunities to a
small local proxy (`vite-plugins/laura-agent-proxy.js`), which forwards them
to the Anthropic API and streams back genuine analysis and remediation
patches (not scripted demo text). Requires `ANTHROPIC_API_KEY` in `.env` (see
`.env.example`) and only works behind `pnpm dev`/`pnpm preview` — like the
audit history feature, a static `dist/` deploy has no server to proxy
through, so the button will report the analysis endpoint as unavailable.

---

## 🤝 Pairing an Agent With a Target Project

The MCP closed loop above is for improving **some other project you're
actively working on** — LauraAudit's own repo isn't the thing being fixed.
To use it there:

### 1. Register the MCP server for that project

From inside the target project (or anywhere, using an absolute path), add
`lauraaudit` to its `.mcp.json`:

```json
{
  "mcpServers": {
    "lauraaudit": {
      "command": "node",
      "args": ["/absolute/path/to/LauraAudit/mcp-server/src/server.js"],
      "env": {
        "CHROME_PATH": "/opt/google/chrome/google-chrome"
      }
    }
  }
}
```

or run `claude mcp add lauraaudit -- node /absolute/path/to/LauraAudit/mcp-server/src/server.js`.
See [`mcp-server/README.md`](mcp-server/README.md) for prerequisites (a real
Chrome/Chromium install).

### 2. Install the co-working skill

Copy `.claude/skills/lauraaudit-agent/` from this repo into the target
project's `.claude/skills/` directory (or into `~/.claude/skills/` to make
it available everywhere):

```bash
cp -r /absolute/path/to/LauraAudit/.claude/skills/lauraaudit-agent \
      /absolute/path/to/target-project/.claude/skills/
```

This teaches the agent the full audit → fix → re-audit → verify loop, an
opportunity-ID-to-code-fix cheat sheet, Agentic Browsing remediation, and
the guardrails around `apply_patch` — see the skill file itself for the
complete playbook.

### 3. Ask the agent to improve the project

With the target project's own dev server running (e.g. `npm run dev` on
`http://localhost:5173`), just ask: *"Use LauraAudit to improve this
project's Lighthouse score."* The agent will audit the local URL, read the
real opportunities, make the code changes itself, re-audit, and report a
concrete before/after delta via `compare_audits` — no invented numbers.

---

## 📁 Project Architecture

```
LauraAudit/
├── .claude/
│   └── skills/
│       └── lauraaudit-agent/    # SKILL.md: comprehensive agent playbook for pairing
│                                 # with a target project (copy into that project's
│                                 # .claude/skills/ or ~/.claude/skills/ to install it there)
├── public/
├── src/
│   ├── components/
│   │   ├── Navbar.vue              # Accessible header with theme toggle & tablist
│   │   ├── HeroUrlBar.vue          # URL input hero section with device switchers
│   │   ├── ScoreGauge.vue          # Radial SVG score gauge component
│   │   ├── WebVitalsGrid.vue       # Core Web Vitals metric cards
│   │   ├── FilmstripView.vue       # Loading progression filmstrip
│   │   ├── OpportunitiesList.vue   # PageSpeed opportunities & AI code patches
│   │   ├── AIAgentHub.vue          # AI Agent tool schema & log stream simulator
│   │   ├── MonitoringHistory.vue   # Multi-route tracker table & SVG trend graph
│   │   ├── BenchmarkView.vue       # Side-by-side URL comparator
│   │   └── SkeletonLoader.vue      # Accessible pulse skeleton loader
│   ├── services/
│   │   └── lighthouseEngine.js     # Lighthouse API & diagnostic calculator
│   ├── stores/
│   │   └── lighthouseStore.js      # Pinia state store with localStorage theme engine
│   ├── App.vue                     # Main layout & tab panel views
│   ├── main.js                     # Vue app entrypoint
│   └── style.css                   # Tailwind directives & design system utilities
├── mcp-server/                     # Local MCP server: real Lighthouse audits + patch tool for AI agents
│   ├── src/
│   │   ├── server.js               # MCP tool registration & stdio transport
│   │   ├── lighthouseRunner.js     # Real headless-Chrome Lighthouse audit runner
│   │   ├── patch.js                # Guarded dry-run/confirm file patch tool
│   │   ├── compare.js              # Before/after score & Core Web Vitals delta calculator
│   │   └── history.js              # Local JSON audit history store (merges mcp + SPA history)
│   └── README.md                   # Setup & Claude Code registration instructions
├── vite-plugins/
│   ├── laura-audit-history.js      # Dev/preview middleware: SPA audits -> .data-laura/history.json
│   └── laura-agent-proxy.js        # Dev/preview middleware: proxies AI Agent Hub to the Anthropic API
├── .data-laura/                    # Auto-saved SPA audit history (gitignored, created on first audit)
├── LICENSE                         # MIT License
├── README.md                       # Comprehensive project documentation
├── package.json                    # Dependencies & build scripts
├── pnpm-workspace.yaml             # pnpm workspace (root app + mcp-server)
├── tailwind.config.js              # Tailwind CSS design tokens
└── vite.config.js                  # Vite configuration
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+ or v24+
- [pnpm](https://pnpm.io/) v10+

### 1. Installation
```bash
# Clone repository
git clone https://github.com/barayuda/LauraAudit.git
cd LauraAudit

# Install dependencies
pnpm install
```

### 2. Configure Live PageSpeed Insights (optional)
Without an API key, live audits share Google's small, global unauthenticated quota and fall back to simulated local telemetry once it's exhausted (you'll see a "FALLBACK DATA" banner in the UI). For reliable live audits, get a free key from the [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started) in Google Cloud Console, then set it as an env var:

```bash
cp .env.example .env
# edit .env and set VITE_PAGESPEED_API_KEY=your-key-here
```

### 3. Configure the AI Agent Hub (optional)
Without an `ANTHROPIC_API_KEY`, the "🚀 LAUNCH AUTONOMOUS AGENT" button in
the AI Agent Hub tab reports that server-side analysis isn't configured
rather than erroring. To enable real Claude-powered analysis of your
audits, add a key to the same `.env` file (get one from the
[Anthropic Console](https://console.anthropic.com/settings/keys)):

```bash
# in .env
ANTHROPIC_API_KEY=your-key-here
ANTHROPIC_MODEL=claude-sonnet-4-5-20250929
```

This key is read server-side only by the Vite dev/preview proxy — it is
never bundled into the browser (unlike `VITE_PAGESPEED_API_KEY` above,
notice it has no `VITE_` prefix on purpose).

### 4. Run Development Server
```bash
pnpm dev
```
Open **`http://127.0.0.1:14024`** in your browser.

### 5. Production Build
```bash
# Compile production bundle
pnpm build

# Preview production build
pnpm preview
```

---

## 🗂️ Shared Audit History

Every audit run from the Studio tab or the Benchmark comparator — live or fallback — is auto-saved to **`.data-laura/history.json`** at the project root, via a small Vite dev/preview middleware (`vite-plugins/laura-audit-history.js`) the browser SPA POSTs to after each run. Entries use the same shape as `mcp-server/.data/history.json` (`{ url, formFactor, fetchTime, scores }`), plus `isLive`/`fallbackReason`/`source` for provenance.

The MCP server's `list_audit_history` tool reads and merges **both** files (`mcp-server/.data/history.json` and `.data-laura/history.json`), sorted chronologically — so an AI agent asking for audit history sees runs from the SPA and from its own `run_lighthouse_audit` calls in one timeline. Both files are gitignored (local-only, machine-specific data).

> Persistence only works when a server is behind the request — `pnpm dev` or `pnpm preview`. A purely static deployment of the built `dist/` output has no middleware to write to, so history capture silently no-ops there.

## 💻 Local Lighthouse CLI Integration

The system natively supports executing audits via the local Chrome Lighthouse CLI:

```bash
# Run a local headless Chrome audit with official Lighthouse CLI v13.4.1:
npx lighthouse https://www.nvidia.com --output=json --output-path=./report.json --preset=desktop
```

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.
