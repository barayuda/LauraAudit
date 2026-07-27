# @lauraaudit/mcp-server

A local MCP server that lets an AI agent pair with LauraAudit to improve a
**real** website's Lighthouse score — not the demo data the SPA falls back to.

It runs actual headless-Chrome Lighthouse audits, hands the agent raw
diagnostics (culprit resources, wasted bytes/ms), and gives it a guarded way
to write the resulting fix to a real repo on disk. The server deliberately
does **not** generate code patches itself — the calling agent reads the
opportunities and decides what to change, the same way it would reading any
other tool output.

## Tools

- **`run_lighthouse_audit(url, formFactor)`** — launches headless Chrome,
  runs a real Lighthouse audit, and returns scores, Core Web Vitals,
  improvement opportunities, and an **Agentic Browsing** readout (real
  `llms.txt` / agent-accessibility-tree / layout-stability / WebMCP checks —
  see [Chrome's docs](https://developer.chrome.com/docs/lighthouse/agentic-browsing/scoring))
  in the same shape as `src/services/lighthouseEngine.js`. Every run is
  appended to a local history file. Note: INP is intentionally omitted —
  it's a CrUX field metric with no lab-run equivalent, so it's never
  fabricated here. The WebMCP-specific checks report as not applicable
  rather than failing unless Chrome 150+ with the WebMCP origin trial is
  used.
- **`list_audit_history(url?, limit?)`** — reads back previously recorded
  local audit runs, most recent first.
- **`apply_patch(repoPath, filePath, content, confirm?)`** — previews (or,
  with `confirm: true`, writes) a single file inside `repoPath`. Defaults to
  a dry run that returns a unified diff. `filePath` is rejected if it would
  resolve outside `repoPath`.
- **`compare_audits(before, after)`** — takes the two full result objects
  returned by two `run_lighthouse_audit` calls and computes the score and
  Core Web Vitals delta between them. Purely arithmetic, no re-auditing.

## Closed-loop workflow

These tools are designed to be chained by the calling agent into a full
audit → fix → verify loop, entirely against a real running site:

1. **`run_lighthouse_audit(url, formFactor)`** — get real scores and ranked
   opportunities for the target (e.g. a local dev server URL).
2. Read the opportunities yourself and decide what to change — the server
   deliberately does not invent the fix for you.
3. **`apply_patch(repoPath, filePath, content)`** (dry run) to preview the
   diff, then again with `confirm: true` to write it.
4. **`run_lighthouse_audit(url, formFactor)`** again on the same target to
   capture the post-fix result.
5. **`compare_audits(before, after)`** with the two audit results from steps
   1 and 4 to get a concrete score/vitals delta to report back to the user.

## Prerequisites

- A real Chrome or Chromium install. If `chrome-launcher` can't auto-detect
  it (common in minimal/WSL environments with no desktop entry), set:
  ```bash
  export CHROME_PATH=/opt/google/chrome/google-chrome
  ```

## Running it

```bash
pnpm --filter @lauraaudit/mcp-server start
```

## Registering with Claude Code

```bash
claude mcp add lauraaudit -- node /absolute/path/to/LauraAudit/mcp-server/src/server.js
```

Or add it directly to a project's `.mcp.json`:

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

## Scope

This is the local, single-user version. Hosting it for others to call
remotely would additionally need: an HTTP/SSE transport, auth, rate
limiting, a concurrency-limited queue (headless Chrome runs are heavy), and
SSRF guarding on `run_lighthouse_audit`'s `url` input — none of that exists
here yet.
