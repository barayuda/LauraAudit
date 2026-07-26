import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

// Known lab-metric audits, in the same order the LauraAudit UI displays them.
// INP is deliberately excluded: it is a CrUX field metric with no lab-run equivalent,
// so we never fabricate a value for it here (unlike the SPA's demo fallback data).
const WEB_VITAL_AUDITS = [
  { id: 'lcp', auditId: 'largest-contentful-paint', title: 'Largest Contentful Paint', abbr: 'LCP', weight: '25%' },
  { id: 'cls', auditId: 'cumulative-layout-shift', title: 'Cumulative Layout Shift', abbr: 'CLS', weight: '15%' },
  { id: 'fcp', auditId: 'first-contentful-paint', title: 'First Contentful Paint', abbr: 'FCP', weight: '10%' },
  { id: 'tbt', auditId: 'total-blocking-time', title: 'Total Blocking Time', abbr: 'TBT', weight: '30%' },
  { id: 'ttfb', auditId: 'server-response-time', title: 'Time to First Byte', abbr: 'TTFB', weight: '10%' },
];

function scoreLabel(score) {
  if (score === null || score === undefined) return 'unknown';
  if (score >= 0.9) return 'good';
  if (score >= 0.5) return 'average';
  return 'poor';
}

function extractWebVitals(audits) {
  return WEB_VITAL_AUDITS
    .filter(({ auditId }) => audits[auditId])
    .map(({ id, auditId, title, abbr, weight }) => {
      const audit = audits[auditId];
      return {
        id,
        title,
        abbr,
        value: audit.displayValue ?? String(audit.numericValue ?? ''),
        rawValue: audit.numericValue ?? null,
        unit: audit.numericUnit ?? '',
        score: scoreLabel(audit.score),
        weight,
        description: audit.description ?? '',
      };
    });
}

function extractOpportunities(audits) {
  return Object.values(audits)
    .filter((audit) => audit.details?.type === 'opportunity' && (audit.score ?? 1) < 1)
    .map((audit) => {
      const items = audit.details.items ?? [];
      return {
        id: audit.id,
        title: audit.title,
        description: audit.description,
        score: scoreLabel(audit.score),
        savingsMs: audit.details.overallSavingsMs ?? null,
        savingsKb: audit.details.overallSavingsBytes
          ? Math.round(audit.details.overallSavingsBytes / 1024)
          : null,
        culpritNodes: items.slice(0, 5).map((item) => ({
          snippet: item.node?.snippet ?? item.url ?? '',
          wastedMs: item.wastedMs ?? null,
          wastedBytes: item.wastedBytes ?? null,
        })),
      };
    })
    .sort((a, b) => (b.savingsMs ?? 0) - (a.savingsMs ?? 0));
}

// Runs a real, local headless-Chrome Lighthouse audit and maps the result into
// the same shape LauraAudit's src/services/lighthouseEngine.js already produces,
// minus `aiPatch` fields — generating the fix is the calling agent's job, not this server's.
export async function runLighthouseAudit(url, formFactor = 'desktop') {
  const isMobile = formFactor === 'mobile';

  const chrome = await chromeLauncher.launch({
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
  });

  try {
    const runnerResult = await lighthouse(url, {
      port: chrome.port,
      logLevel: 'error',
      output: 'json',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      formFactor: isMobile ? 'mobile' : 'desktop',
      screenEmulation: isMobile
        ? { mobile: true, width: 412, height: 823, deviceScaleFactor: 2.625 }
        : { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1 },
    });

    if (!runnerResult) {
      throw new Error(`Lighthouse produced no result for ${url}`);
    }

    const { lhr } = runnerResult;
    const categories = lhr.categories ?? {};
    const audits = lhr.audits ?? {};

    const scores = {
      performance: Math.round((categories.performance?.score ?? 0) * 100),
      accessibility: Math.round((categories.accessibility?.score ?? 0) * 100),
      bestPractices: Math.round((categories['best-practices']?.score ?? 0) * 100),
      seo: Math.round((categories.seo?.score ?? 0) * 100),
    };

    return {
      metadata: {
        url,
        formFactor,
        fetchTime: lhr.fetchTime ?? new Date().toISOString(),
        lighthouseVersion: lhr.lighthouseVersion ?? 'unknown',
        isLive: true,
        engineMode: 'Local Headless Chrome Lighthouse Audit',
      },
      scores,
      categories: scores,
      webVitals: extractWebVitals(audits),
      opportunities: extractOpportunities(audits),
    };
  } finally {
    await chrome.kill();
  }
}
