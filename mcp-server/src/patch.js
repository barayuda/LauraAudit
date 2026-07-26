import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { createTwoFilesPatch } from 'diff';

// Applies (or, by default, only previews) a single-file patch against a real
// target repo. Defaults to dry-run: callers must pass confirm=true to write.
export async function applyPatch({ repoPath, filePath, content, confirm = false }) {
  const resolvedRepo = path.resolve(repoPath);
  const resolvedTarget = path.resolve(resolvedRepo, filePath);

  const repoStat = await stat(resolvedRepo).catch(() => null);
  if (!repoStat || !repoStat.isDirectory()) {
    throw new Error(`repoPath does not exist or is not a directory: ${resolvedRepo}`);
  }

  const relative = path.relative(resolvedRepo, resolvedTarget);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`filePath escapes repoPath: ${filePath}`);
  }

  const existing = await readFile(resolvedTarget, 'utf-8').catch((err) => {
    if (err.code === 'ENOENT') return '';
    throw err;
  });

  const diff = createTwoFilesPatch(
    path.join('a', relative),
    path.join('b', relative),
    existing,
    content,
  );

  if (!confirm) {
    return { dryRun: true, applied: false, filePath: relative, diff };
  }

  await mkdir(path.dirname(resolvedTarget), { recursive: true });
  await writeFile(resolvedTarget, content);

  return { dryRun: false, applied: true, filePath: relative, diff };
}
