const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function buildPrompt({ url, formFactor, scores, webVitals, opportunities, agenticBrowsing }) {
  return `You are an autonomous web performance agent pairing with a developer inside LauraAudit, a Lighthouse-style web auditing tool. You have just been handed the REAL results of an audit — analyze them and propose concrete fixes.

Target: ${url} (${formFactor})

Scores: ${JSON.stringify(scores)}
Core Web Vitals: ${JSON.stringify(webVitals)}
Opportunities (raw diagnostics, ranked by savings): ${JSON.stringify(opportunities)}
Agentic Browsing readiness: ${JSON.stringify(agenticBrowsing)}

Respond with ONLY valid JSON (no markdown fences, no commentary outside the JSON) matching exactly this shape:
{
  "logs": [ { "text": string, "type": "info" | "warn" | "success" } ],
  "patches": [ { "opportunityId": string, "title": string, "codeSnippet": string, "rationale": string, "projectedImpact": string } ],
  "summary": string
}

"logs" should read like a terminal trace of your reasoning (4-8 entries): what you inspected, what you found, what you decided to do. "patches" should cover the highest-impact opportunities above with real, specific code referencing the actual culprit nodes/assets given — not generic advice. If there are no real opportunities to fix, say so honestly in "summary" rather than inventing problems.`;
}

function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  return JSON.parse(raw.trim());
}

async function handleAgentAnalyze(req, res, { apiKey, model }) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end();
    return;
  }

  if (!apiKey) {
    res.statusCode = 501;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'ANTHROPIC_API_KEY is not configured on the dev server. Set it in .env to enable real AI Agent analysis.',
    }));
    return;
  }

  try {
    const payload = JSON.parse((await readBody(req)) || '{}');
    const prompt = buildPrompt(payload);

    const response = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Anthropic API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const text = (data.content ?? []).map((block) => block.text ?? '').join('');
    const parsed = extractJson(text);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(parsed));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
  }
}

// Local-only dev/preview middleware: proxies the SPA's "AI Agent Hub" simulator to a
// real Anthropic Claude call, so its log stream and patches reflect genuine analysis
// of the current audit's real data instead of scripted demo text. The API key is read
// server-side only (via vite.config.js's loadEnv) and never reaches the client bundle.
export function agentProxyPlugin({ apiKey, model = 'claude-sonnet-4-5-20250929' } = {}) {
  const handler = (req, res) => handleAgentAnalyze(req, res, { apiKey, model });
  return {
    name: 'laura-agent-proxy',
    configureServer(server) {
      server.middlewares.use('/api/agent/analyze', handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/agent/analyze', handler);
    },
  };
}
