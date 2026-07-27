#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { runLighthouseAudit } from './lighthouseRunner.js';
import { recordAudit, listAuditHistory } from './history.js';
import { applyPatch } from './patch.js';
import { compareAudits } from './compare.js';

const server = new McpServer({
  name: 'lauraaudit-mcp',
  version: '1.0.0',
});

function jsonResult(value) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}

function errorResult(error) {
  return {
    content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : String(error)}` }],
    isError: true,
  };
}

server.tool(
  'run_lighthouse_audit',
  'Run a real headless-Chrome Lighthouse audit against a URL and return scores, ' +
    'Core Web Vitals, and improvement opportunities (raw diagnostics only — no ' +
    'invented code patches; read the opportunities and write the fix yourself).',
  {
    url: z.string().url().describe('The target website URL to audit'),
    formFactor: z.enum(['desktop', 'mobile']).default('desktop').describe('Emulated device type'),
  },
  async ({ url, formFactor }) => {
    try {
      const result = await runLighthouseAudit(url, formFactor);
      await recordAudit(result);
      return jsonResult(result);
    } catch (error) {
      return errorResult(error);
    }
  },
);

server.tool(
  'list_audit_history',
  'List previously recorded local Lighthouse audit runs, most recent first.',
  {
    url: z.string().url().optional().describe('Filter to a single URL'),
    limit: z.number().int().positive().max(200).default(20).describe('Max entries to return'),
  },
  async ({ url, limit }) => {
    try {
      return jsonResult(await listAuditHistory(url, limit));
    } catch (error) {
      return errorResult(error);
    }
  },
);

server.tool(
  'apply_patch',
  'Preview or apply a single-file change to a real target repo on disk. Defaults ' +
    'to a dry run that returns a unified diff; pass confirm=true to actually write ' +
    'the file. filePath must resolve inside repoPath.',
  {
    repoPath: z.string().describe('Absolute path to the target repo root'),
    filePath: z.string().describe('File path relative to repoPath to create or overwrite'),
    content: z.string().describe('The full new content of the file'),
    confirm: z.boolean().default(false).describe('Set true to actually write the file'),
  },
  async ({ repoPath, filePath, content, confirm }) => {
    try {
      return jsonResult(await applyPatch({ repoPath, filePath, content, confirm }));
    } catch (error) {
      return errorResult(error);
    }
  },
);

server.tool(
  'compare_audits',
  'Compute the score and Core Web Vitals delta between two run_lighthouse_audit results ' +
    '(e.g. a before/after pair around an apply_patch call). Purely arithmetic — does not ' +
    're-run Lighthouse. Use this to close the audit -> patch -> re-audit loop and report ' +
    'the real score impact of a fix.',
  {
    before: z.record(z.any()).describe('The full result object an earlier run_lighthouse_audit call returned'),
    after: z.record(z.any()).describe('The full result object a later run_lighthouse_audit call returned'),
  },
  async ({ before, after }) => {
    try {
      return jsonResult(compareAudits(before, after));
    } catch (error) {
      return errorResult(error);
    }
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('lauraaudit-mcp server running on stdio');
}

main().catch((error) => {
  console.error(`Fatal error starting lauraaudit-mcp: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
