#!/usr/bin/env node
/**
 * Parallel zero-dependency JavaScript/ESM syntax validator (`node --check`).
 *
 * CLI Usage:
 *   code-skills check-syntax [dirs...] [--root <path>]
 *   node scripts/check-syntax.mjs [dirs...] [--root <path>]
 *
 * Programmatic Usage:
 *   import { checkSyntax } from 'code-skills/check-syntax';
 *   const { ok, checkedCount, errors } = await checkSyntax({ root: process.cwd() });
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const DEFAULT_SCAN_DIRS = [
  'index.mjs',
  'bin',
  'backend',
  'frontend/js',
  'frontend/sdk',
  'web/js',
  'admin/js',
  'design-system/js',
  'templates/backend',
  'scripts',
  'mcp',
  'tests'
];

const EXTS = new Set(['.js', '.mjs', '.cjs']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'vendor', '.terraform', '.local-s3']);
const DEFAULT_CONCURRENCY = Math.max(2, Math.min(8, os.cpus()?.length || 4));

function isMainModule(metaUrl) {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

export function collectJsFiles(targetPath) {
  const files = [];
  if (!fs.existsSync(targetPath)) return files;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    const name = path.basename(targetPath);
    if (EXTS.has(path.extname(name)) && !name.endsWith('.min.js')) {
      files.push(targetPath);
    }
    return files;
  }
  const entries = fs.readdirSync(targetPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) {
        files.push(...collectJsFiles(full));
      }
    } else if (EXTS.has(path.extname(entry.name)) && !entry.name.endsWith('.min.js')) {
      files.push(full);
    }
  }
  return files;
}

export async function checkSyntax({
  root = process.cwd(),
  dirs = DEFAULT_SCAN_DIRS,
  concurrency = DEFAULT_CONCURRENCY,
  silent = false
} = {}) {
  const rootDir = path.resolve(root);
  const scanList = Array.isArray(dirs) && dirs.length > 0 ? dirs : DEFAULT_SCAN_DIRS;
  const allFiles = Array.from(
    new Set(scanList.flatMap((rel) => collectJsFiles(path.resolve(rootDir, rel))))
  ).sort();

  const errors = [];
  if (!silent) {
    console.log(`[Syntax Check] Validating ${allFiles.length} file(s) (concurrency=${concurrency})...`);
  }

  for (let i = 0; i < allFiles.length; i += concurrency) {
    const batch = allFiles.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (file) => {
        try {
          await execFileAsync(process.execPath, ['--check', file]);
        } catch (err) {
          const relPath = path.relative(rootDir, file);
          const message = err.stderr?.toString() || err.message;
          errors.push({ file, relPath, message });
          if (!silent) {
            console.error(`\n[Syntax Check] ERROR in ${relPath}:\n${message}`);
          }
        }
      })
    );
  }

  if (!silent) {
    if (errors.length > 0) {
      console.error('\n[Syntax Check] FAILED: One or more JavaScript files contain syntax errors.');
    } else {
      console.log(`[Syntax Check] PASSED: All ${allFiles.length} file(s) are syntactically valid.`);
    }
  }

  return {
    ok: errors.length === 0,
    checkedCount: allFiles.length,
    files: allFiles,
    errors
  };
}

export async function runCheckSyntaxCli(argv = process.argv.slice(2)) {
  let root = process.cwd();
  const dirs = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--root' && argv[i + 1]) {
      root = argv[i + 1];
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      console.log('Usage: code-skills check-syntax [dirs...] [--root <path>]');
      return { ok: true, checkedCount: 0, files: [], errors: [] };
    } else if (!arg.startsWith('-')) {
      dirs.push(arg);
    }
  }

  const result = await checkSyntax({
    root,
    dirs: dirs.length > 0 ? dirs : DEFAULT_SCAN_DIRS
  });
  if (!result.ok) {
    process.exitCode = 1;
  }
  return result;
}

if (isMainModule(import.meta.url)) {
  await runCheckSyntaxCli(process.argv.slice(2));
}
