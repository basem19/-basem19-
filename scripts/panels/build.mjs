// Builds every panel: node scripts/panels/build.mjs (run from the repo root, Node >= 18, no dependencies).
//
// Each scripts/panels/sections/*.mjs default-exports render({ theme, variant }) returning
// { name, svg } or an array of them. Output: assets/panels/<name>-<theme>.svg (desktop) and
// assets/panels/<name>-<theme>-mobile.svg (mobile), for every theme and variant.
import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { THEMES, VARIANTS } from './theme.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const sectionsDir = join(here, 'sections');
const outDir = join(root, 'assets', 'panels');

const MAX_BYTES = 350 * 1024; // project panels embed screenshots (~170-190 KB by design)

/** Reject markup GitHub would strip or block, so a broken panel fails the build instead of the README. */
function check(file, svg) {
  const problems = [];
  if (!svg.startsWith('<svg')) problems.push('does not start with <svg');
  if (/<script/i.test(svg)) problems.push('contains <script');
  if (/foreignObject/i.test(svg)) problems.push('contains foreignObject');
  const urls = svg.match(/https?:\/\/[^\s"'<>)]+/g) || [];
  const external = urls.filter((u) => u !== 'http://www.w3.org/2000/svg');
  if (external.length) problems.push(`external references: ${external.join(', ')}`);
  if (/\son[a-z]+\s*=/i.test(svg)) problems.push('contains an event handler attribute');
  if (!/prefers-reduced-motion/.test(svg)) problems.push('missing the reduced-motion rule');
  if (problems.length) throw new Error(`${file}: ${problems.join('; ')}`);
}

const files = (await readdir(sectionsDir)).filter((f) => f.endsWith('.mjs')).sort();
if (!files.length) throw new Error(`No sections found in ${sectionsDir}`);
await mkdir(outDir, { recursive: true });

const written = new Map();
let total = 0;
let oversized = 0;
for (const file of files) {
  const mod = await import(pathToFileURL(join(sectionsDir, file)).href);
  if (typeof mod.default !== 'function') throw new Error(`${file}: default export must be render({ theme, variant })`);
  for (const theme of THEMES) {
    for (const variant of VARIANTS) {
      const result = await mod.default({ theme, variant });
      for (const { name, svg } of [].concat(result)) {
        if (!/^[a-z0-9][a-z0-9-]*$/.test(name || '')) throw new Error(`${file}: invalid panel name "${name}"`);
        const out = `${name}-${theme}${variant === 'mobile' ? '-mobile' : ''}.svg`;
        if (written.has(out)) throw new Error(`${file}: ${out} was already written by ${written.get(out)}`);
        check(out, svg);
        const path = join(outDir, out);
        await writeFile(path, svg, 'utf8');
        written.set(out, file);
        const bytes = Buffer.byteLength(svg, 'utf8');
        total += bytes;
        const warn = bytes > MAX_BYTES ? '  (over 350 KB)' : '';
        if (warn) oversized += 1;
        console.log(`${relative(root, path).replace(/\\/g, '/').padEnd(44)} ${String(bytes).padStart(7)} bytes  (${(bytes / 1024).toFixed(1)} KB)${warn}`);
      }
    }
  }
}
console.log(`${written.size} files, ${(total / 1024).toFixed(1)} KB total${oversized ? `, ${oversized} over 350 KB` : ''}`);
if (oversized) process.exitCode = 1;
