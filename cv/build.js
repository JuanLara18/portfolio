#!/usr/bin/env node
'use strict';

/**
 * build.js: compiles the CV documents with XeLaTeX into cv/build/.
 *
 *   node cv/build.js                       # English and Spanish CV
 *   node cv/build.js cv                    # one document, by file name
 *   node cv/build.js "cover letter"
 *
 * Documents compile in parallel. Each one repeats until its .aux file settles,
 * so the "page/total" footer is always right. Any LaTeX error fails the build.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'build');
const DEFAULT_DOCS = ['cv-applied-ai', 'juan-lara-cv-ESP'];
const MAX_PASSES = 4;

const MIKTEX = path.join(os.homedir(), 'AppData/Local/Programs/MiKTeX/miktex/bin/x64/xelatex.exe');
const XELATEX = fs.existsSync(MIKTEX) ? MIKTEX : 'xelatex';

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');

function xelatex(tex) {
  const args = ['-interaction=nonstopmode', '-no-shell-escape', `-output-directory=${OUT}`, tex];
  return new Promise((resolve, reject) => {
    // Sources use paths relative to cv/ (Util/header, Util/Fonts).
    const child = spawn(XELATEX, args, { cwd: ROOT, stdio: 'ignore' });
    child.on('error', reject);
    child.on('close', resolve);
  });
}

async function build(doc) {
  const tex = `${doc.replace(/\.tex$/, '')}.tex`;
  if (!fs.existsSync(path.join(ROOT, tex))) throw new Error(`${tex}: no such document`);
  if (read(path.join(ROOT, tex)).includes('Util/header') && !fs.existsSync(path.join(ROOT, 'Util/Fonts/Fontin-Regular.otf'))) {
    throw new Error(`${tex}: Fontin is missing from cv/Util/Fonts/. See "On a new machine" in cv/README.md.`);
  }
  const base = path.join(OUT, path.basename(tex, '.tex'));

  for (let pass = 1; pass <= MAX_PASSES; pass++) {
    const before = read(`${base}.aux`);
    const code = await xelatex(tex);
    if (code !== 0) {
      const errors = read(`${base}.log`).split(/\r?\n/).filter((l) => /^(!|l\.\d+)/.test(l));
      throw new Error(`${tex}: XeLaTeX failed, see ${base}.log\n  ${errors.slice(0, 6).join('\n  ')}`);
    }
    if (read(`${base}.aux`) === before) break;
  }
  console.log(`${tex} -> ${path.relative(process.cwd(), `${base}.pdf`)}`);
}

async function main() {
  const docs = process.argv.slice(2);
  fs.mkdirSync(OUT, { recursive: true });
  const results = await Promise.allSettled((docs.length ? docs : DEFAULT_DOCS).map(build));
  for (const r of results.filter((x) => x.status === 'rejected')) {
    console.error(r.reason.message);
    process.exitCode = 1;
  }
}

main();
