---
name: lauraaudit-agent
description: Use when the user wants an AI agent to pair with LauraAudit to actually improve a real project's Lighthouse score, Core Web Vitals, or Agentic Browsing readiness — not just read a report. Covers registering mcp-server against a target project, the audit-fix-reaudit-verify loop, an opportunity-id-to-code-fix cheat sheet, Agentic Browsing remediation, and safety guardrails. Trigger phrases: "improve my Lighthouse score", "use LauraAudit to speed up this site", "fix my Core Web Vitals", "make this page agent-friendly".
---

# Co-working with LauraAudit to improve a real project

LauraAudit is two things:

1. **`mcp-server/`** — real headless-Chrome Lighthouse audits + a guarded
   file-patch tool, exposed as MCP tools. This is the surface you use when
   you (the agent) have filesystem access to the project being improved —
   the normal case for Claude Code.
2. **The SPA's "AI Agent Hub" tab** — a browser-only surface for a human to
   get a real Claude-generated analysis of the *current* audit without
   involving an agent's filesystem access. You won't typically touch this
   surface yourself; mention it exists if the user wants a no-agent option.

This skill is about **mode 1**: closing the loop from "here's a slow site"
to "here's the fix, verified with real numbers."

## Prerequisites

- The target project has a local dev server the agent can point Lighthouse
  at (e.g. `npm run dev` on `http://localhost:5173`). **Always audit a
  locally running instance of the project you can edit** — auditing a
  production URL (nvidia.com, the user's live site, a competitor) is fine
  for a one-off read, but you cannot verify a fix against code you can't
  redeploy. If the user only gives you a production URL and no local repo,
  say so and stick to read-only analysis.
- Chrome/Chromium is installed. If `chrome-launcher` can't find it, the user
  needs `CHROME_PATH` set (see `mcp-server/README.md`).
- The `lauraaudit` MCP server is registered for this session. If a call to
  `run_lighthouse_audit` isn't available, register it first:
  ```bash
  claude mcp add lauraaudit -- node /absolute/path/to/LauraAudit/mcp-server/src/server.js
  ```
  or add it to the target project's `.mcp.json` (see the root README's
  "Pairing with a target project" section for the full snippet).

## The loop

1. **`run_lighthouse_audit(url, formFactor)`** against the local dev URL.
   Keep the full JSON result — you need it later for `compare_audits`.
2. **Read the opportunities yourself.** The tool deliberately does not
   invent a fix; that's your job. Each opportunity has `id`, `title`,
   `description`, `savingsMs`/`savingsKb`, and `culpritNodes` (real
   snippets/URLs/wasted bytes). Use the cheat sheet below to go from `id`
   to a concrete code change, then open the actual culprit file with your
   normal Read tool — don't guess at file paths from the audit alone.
3. **Make the change directly with your own file tools** (Read/Edit) —
   that's simpler and more natural for Claude Code than round-tripping
   through `apply_patch`. Reach for `apply_patch`'s dry-run/confirm flow
   instead when: the calling agent has no native filesystem access, or the
   user explicitly wants a diff-preview-before-write safety net.
4. **`run_lighthouse_audit`** again on the same URL to capture the post-fix
   result.
5. **`compare_audits(before, after)`** with the two results from steps 1
   and 4. Report its `summary` and the per-category/per-vital deltas to the
   user — never eyeball or estimate the improvement yourself, the tool
   computes it exactly.
6. If a fix didn't help (or regressed something), say so plainly. Don't
   keep the change if it made things worse without telling the user why.

Repeat steps 1–5 per opportunity, or batch a few related ones (e.g. all
image-related fixes) between audits — re-auditing after every single
one-line change is wasteful; re-audit after a coherent batch.

## Opportunity-ID → fix cheat sheet

Lighthouse's own audit IDs (not exhaustive — treat `description` on the
opportunity as the ground truth when an ID isn't listed here):

| `id` | What it means | Typical concrete fix |
|---|---|---|
| `render-blocking-resources` | CSS/JS in `<head>` blocks first paint | Add `defer`/`async` to non-critical `<script>`, inline critical CSS, `<link rel="preload">` for the rest |
| `unused-css-rules` / `unused-javascript` | Shipping code the page doesn't use | Code-split, remove dead imports, check bundler tree-shaking config |
| `unminified-css` / `unminified-javascript` | Dev-mode or misconfigured build output | Fix the build config (e.g. ensure `mode: 'production'`, minifier plugin enabled) |
| `modern-image-formats` | JPEG/PNG where WebP/AVIF would be smaller | Convert source images or add `<picture>` with WebP/AVIF sources |
| `uses-responsive-images` / `uses-optimized-images` | Images larger than their rendered size | Add `srcset`/`sizes`, serve properly-sized variants |
| `offscreen-images` | Below-the-fold images loaded eagerly | Add `loading="lazy"` |
| `uses-text-compression` | Server not gzip/brotli-compressing responses | Enable compression in the dev/prod server config |
| `uses-rel-preconnect` | Slow cross-origin connection setup | Add `<link rel="preconnect">` for third-party origins (fonts, analytics, CDNs) |
| `duplicated-javascript` | Same library bundled more than once | Dedupe via bundler aliasing or a shared chunk |
| `legacy-javascript` | Shipping polyfills/transpiled code modern browsers don't need | Adjust the build target (e.g. `browserslist`/`target` config) |
| `preload-lcp-image` | The LCP image isn't discoverable early | Add `<link rel="preload" as="image">` for it, avoid `background-image` for LCP content |
| `non-composited-animations` | Animations forcing layout/paint instead of compositor-only | Animate `transform`/`opacity` instead of layout-triggering properties |
| `layout-shift-elements` / high CLS | Elements shifting after load | Reserve space (explicit `width`/`height`, `aspect-ratio`), avoid injecting content above existing content |

For **accessibility**, **best-practices**, and **SEO** category regressions,
there's no equivalent "opportunity" list in the audit result the way there
is for performance — read the specific failing audit's `description` (from
a `run_lighthouse_audit` call, not this table) and fix precisely what it
names; don't apply generic a11y/SEO boilerplate that isn't tied to a real
finding.

## Agentic Browsing remediation

`agenticBrowsing.checks[]` entries are `passed` / `failed` / `not_applicable`:

- **`llms-txt`** — add/fix a `/llms.txt` at the site root per
  [Chrome's recommendations](https://developer.chrome.com/docs/lighthouse/agentic-browsing/scoring).
- **`agent-accessibility-tree`** — same fix class as standard a11y: real
  semantic HTML and ARIA roles, not decorative-only markup.
- **`cumulative-layout-shift`** (agent variant) — same fixes as CLS above.
- **`webmcp-*`** checks — only actionable on Chrome 150+ with the WebMCP
  origin trial enabled. If they report `not_applicable`, that's expected on
  most Chrome versions today; don't spend effort "fixing" a not-applicable
  check.

## Reporting back to the user

Always close with: what you changed (files touched, one line each), the
`compare_audits` delta (concrete numbers, not vibes), and anything you
deliberately left alone (e.g. a `not_applicable` WebMCP check, or an
opportunity you judged not worth the risk/complexity — say why).

## Guardrails

- Never run `apply_patch` with `confirm: true` against a path outside a
  repo the user is actively working in — the tool already rejects paths
  that escape `repoPath`, but pick the right `repoPath` in the first place.
- Don't fabricate savings numbers, score projections, or "estimated"
  improvements — every number you report should trace back to an actual
  `run_lighthouse_audit`/`compare_audits` call.
- If `ANTHROPIC_API_KEY`/live PageSpeed quota issues surface via the SPA's
  Agent Hub instead of your own MCP calls, that's a separate, human-facing
  surface — don't try to drive it programmatically; use your own MCP tools.
