const SCORE_CATEGORIES = ['performance', 'accessibility', 'bestPractices', 'seo'];

function compareScores(before, after) {
  return SCORE_CATEGORIES.reduce((acc, key) => {
    const b = before?.scores?.[key] ?? null;
    const a = after?.scores?.[key] ?? null;
    acc[key] = { before: b, after: a, delta: b !== null && a !== null ? a - b : null };
    return acc;
  }, {});
}

function compareWebVitals(before, after) {
  const beforeById = Object.fromEntries((before?.webVitals ?? []).map((v) => [v.id, v]));
  const afterById = Object.fromEntries((after?.webVitals ?? []).map((v) => [v.id, v]));
  const ids = [...new Set([...Object.keys(beforeById), ...Object.keys(afterById)])];

  return ids.map((id) => {
    const b = beforeById[id];
    const a = afterById[id];
    const rawDelta = b?.rawValue != null && a?.rawValue != null ? +(a.rawValue - b.rawValue).toFixed(3) : null;
    return {
      id,
      title: a?.title ?? b?.title ?? id,
      before: b ? { value: b.value, rawValue: b.rawValue, score: b.score } : null,
      after: a ? { value: a.value, rawValue: a.rawValue, score: a.score } : null,
      rawDelta,
    };
  });
}

// Purely arithmetic comparison of two run_lighthouse_audit results (e.g. a
// before/after pair around an apply_patch call) — no re-auditing, no invented
// numbers. Closes the audit -> patch -> re-audit loop with a single readout
// the calling agent can report back to the user.
export function compareAudits(before, after) {
  const scores = compareScores(before, after);
  const webVitals = compareWebVitals(before, after);

  const deltas = Object.values(scores).map((s) => s.delta).filter((d) => d !== null);
  const improved = deltas.filter((d) => d > 0).length;
  const regressed = deltas.filter((d) => d < 0).length;
  const unchanged = deltas.length - improved - regressed;

  return {
    url: after?.metadata?.url ?? before?.metadata?.url ?? null,
    before: { fetchTime: before?.metadata?.fetchTime ?? null, formFactor: before?.metadata?.formFactor ?? null },
    after: { fetchTime: after?.metadata?.fetchTime ?? null, formFactor: after?.metadata?.formFactor ?? null },
    scores,
    webVitals,
    summary: `${improved} categor${improved === 1 ? 'y' : 'ies'} improved, ${regressed} regressed, ${unchanged} unchanged`,
  };
}
