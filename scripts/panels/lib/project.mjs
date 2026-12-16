// Shared "Selected work" case-study layout. Every project panel uses this one composition so the
// series reads as a set: header, numbers, live screenshot, what I solved, how it's built, stack.
// Lives under lib/ (not sections/) because build.mjs renders every file in sections/.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  panel,
  tokens,
  kicker,
  heading,
  text,
  hairline,
  chip,
  statStrip,
  statStripHeight,
  browserFrame,
  phoneFrame,
  measure,
  esc,
  LAYOUT,
  GRID,
  PALETTE,
  mix,
} from '../theme.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const r2 = (v) => Math.round(v * 100) / 100;
const up8 = (v) => Math.ceil(v / GRID) * GRID;

const shotCache = new Map();
/** Base64 data URI for a JPEG in lib/shots/. */
function shot(file) {
  if (!shotCache.has(file)) {
    shotCache.set(file, `data:image/jpeg;base64,${readFileSync(join(here, 'shots', file)).toString('base64')}`);
  }
  return shotCache.get(file);
}

// Every text line keeps 20% spare room (fonts differ per OS).
const SPARE = 1.2;

/** Greedy word wrap with theme measure(); width = available px. */
export function wrap(str, width, opts) {
  const lines = [];
  let cur = '';
  for (const word of String(str).split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && measure(next, opts) * SPARE > width) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Word wrap with the greedy line count but lines as even as possible (no one-word last line). */
export function balance(str, width, opts) {
  const n = wrap(str, width, opts).length;
  if (n < 2) return wrap(str, width, opts);
  let lo = 1;
  let hi = width;
  while (hi - lo > 2) {
    const mid = (lo + hi) / 2;
    if (wrap(str, mid, opts).length <= n) hi = mid;
    else lo = mid;
  }
  return wrap(str, hi, opts);
}

// Per-variant sizes in card px. Every text size derives from the LAYOUT minimums (body, label) so the
// panel follows theme.mjs when those change; display sizes (name, headline) only grow with them.
function sizes(v) {
  const { body: B, label: Lb, content } = LAYOUT[v];
  const lh = (size, k) => Math.round(size * k);
  if (v === 'desktop') {
    const head = Math.max(34, B + 12);
    const chipSize = Math.max(15, Lb + 1);
    return {
      label: Lb,
      kickerY: 80,
      name: { y: 176, size: 92 },
      headline: { gap: 64, size: head, lh: lh(head, 1.3) },
      role: { gap: 50, size: B, lh: lh(B, 1.5) },
      gap: { stats: 48, shot: 56, section: 104, sectionHead: 56 },
      shot: { bh: 552, pw: 216, ph: 468, pdy: 156, halo: 10, urlSize: B + 4, capGap: 52 },
      table: {
        // Problem / Approach / Outcome with 32px gaps, filling the content width. Widths chosen so every
        // outcome fits in two lines and no approach runs past four at the current body size.
        cols: (() => {
          const outcome = 304;
          const problem = 264;
          const approach = content - problem - outcome - 64;
          const x0 = LAYOUT[v].pad;
          return [
            { x: x0, w: problem },
            { x: x0 + problem + 32, w: approach },
            { x: x0 + problem + approach + 64, w: outcome },
          ];
        })(),
        padT: 34,
        padB: 38,
        problem: { size: B, lh: lh(B, 1.4) },
        approach: { size: B, lh: lh(B, 1.5) },
        outcome: { size: B, lh: lh(B, 1.4) },
      },
      node: { title: B, lhT: lh(B, 1.3), sub: Lb, lhS: lh(Lb, 1.6), minH: 72, padX: 24, minW: 232, gapY: 16, r: 12 },
      notes: { gap: 40, size: Lb },
      chips: { size: chipSize, gapX: 12, gapY: 12, gap: 56 },
      padBottom: 72,
    };
  }
  const head = Math.max(36, B + 10);
  const out = B + 2;
  return {
    label: Lb,
    kickerY: 72,
    name: { y: 160, size: 80 },
    headline: { gap: 64, size: head, lh: lh(head, 1.33) },
    role: { gap: 56, size: B, lh: lh(B, 1.46) },
    gap: { stats: 48, shot: 56, section: 104, sectionHead: 56 },
    shot: { bh: 408, pw: 192, ph: 416, pdy: 216, halo: 10, urlSize: B + 10, capGap: 64 },
    table: {
      content: { x: LAYOUT[v].pad + 64, w: content - 64 },
      padT: 40,
      padB: 44,
      problem: { size: B + 4, lh: lh(B + 4, 1.33) },
      approach: { size: B, lh: lh(B, 1.46) },
      outcome: { size: out, lh: lh(out, 1.36) },
      between: 22,
    },
    node: { title: B, lhT: lh(B, 1.3), sub: Lb, lhS: lh(Lb, 1.4), minH: 88, padX: 24, gapX: 24, gapY: 64, r: 14, single: 512 },
    notes: { gap: 48, size: Lb },
    chips: { size: Lb, gapX: 12, gapY: 12, gap: 56 },
    padBottom: 64,
  };
}
const V = { desktop: sizes('desktop'), mobile: sizes('mobile') };

/** "Role — rest": the "Role —" prefix in accent, the rest muted. */
function roleText({ x, y, lines, size, lh, theme }) {
  const t = tokens(theme);
  const spans = lines
    .map((line, i) => {
      const dy = i ? ` dy="${lh}"` : '';
      const m = i === 0 && /^(Role —)(.*)$/.exec(line);
      if (m) return `<tspan x="${x}"${dy} fill="${t.accent}">${esc(m[1])}</tspan><tspan>${esc(m[2])}</tspan>`;
      return `<tspan x="${x}"${dy}>${esc(line)}</tspan>`;
    })
    .join('');
  return `<text x="${x}" y="${y}" class="sans" font-size="${size}" fill="${t.muted}">${spans}</text>`;
}

/** Screenshot block: browser frame with the live URL, phone overlapping its lower right, caption under it. */
function screenshots({ p, v, theme, x, y, cw }) {
  const t = tokens(theme);
  const s = V[v].shot;
  const label = V[v].label;
  const pw = s.pw;
  const ph = s.ph;
  const px = x + cw - pw;
  const bw = v === 'desktop' ? cw - pw + 80 : cw; // desktop: the phone overlaps the browser's right edge by 80px
  const py = y + s.pdy;
  const halo = s.halo;
  const pr = Math.round(pw * 0.15);
  const parts = [
    `<g class="fade d4">`,
    browserFrame({ x, y, width: bw, height: s.bh, url: p.url, imageDataUri: shot(p.shots.desktop), theme, variant: v }),
    `<rect x="${px - halo}" y="${py - halo}" width="${pw + halo * 2}" height="${ph + halo * 2}" rx="${pr + halo}" fill="${t.bg}"/>`,
    phoneFrame({ x: px, y: py, width: pw, height: ph, imageDataUri: shot(p.shots.phone), theme }),
    `</g>`,
  ];
  // Caption in the space under the browser, left of the phone.
  const capY = y + s.bh + s.capGap;
  if (v === 'desktop') {
    const kw = Math.round(label * 1.7) + Math.round(label * 0.85) + measure('LIVE', { size: label, font: 'mono', letterSpacing: 0.18 });
    parts.push(`<g class="fade d5">${kicker({ x, y: capY, text: 'Live', theme, size: label })}`);
    parts.push(`${heading({ x: x + kw + 16, y: capY, text: p.url, size: s.urlSize, theme, italic: true })}</g>`);
  } else {
    parts.push(`<g class="fade d5">${kicker({ x, y: capY, text: 'Live', theme, size: label })}`);
    parts.push(`${heading({ x, y: capY + 56, text: p.url, size: s.urlSize, theme, italic: true })}</g>`);
  }
  return { svg: parts.join('\n'), bottom: Math.max(py + ph, capY + (v === 'desktop' ? 0 : 56)) };
}

/** "What I solved" as an editorial table (desktop) or stacked rows (mobile). */
function solvedTable({ p, v, theme, x, y, cw }) {
  const t = tokens(theme);
  const c = V[v].table;
  const label = V[v].label;
  const parts = [];
  let cy = y;
  if (v === 'desktop') {
    const heads = ['Problem', 'Approach', 'Outcome'];
    heads.forEach((h, i) => {
      parts.push(`<text x="${c.cols[i].x}" y="${cy}" class="mono caps" font-size="${label}" fill="${t.muted}">${esc(h.toUpperCase())}</text>`);
    });
    cy += 22;
    parts.push(hairline({ x1: x, y1: cy + 0.5, x2: x + cw, y2: cy + 0.5, theme, tone: 'line' }));
    p.solved.forEach((row, i) => {
      const top = cy;
      const base = top + c.padT + 18;
      const cells = [
        { lines: balance(row[0], c.cols[0].w, { size: c.problem.size, font: 'serif' }), ...c.problem, cls: 'serif', tone: 'text' },
        { lines: wrap(row[1], c.cols[1].w, { size: c.approach.size, font: 'sans' }), ...c.approach, cls: 'sans', tone: 'muted' },
        { lines: balance(row[2], c.cols[2].w, { size: c.outcome.size, font: 'serif' }), ...c.outcome, cls: 'serif it', tone: 'accent' },
      ];
      cells.forEach((cell, j) => {
        parts.push(
          text({ x: c.cols[j].x, y: base, lines: cell.lines, size: cell.size, theme, cls: cell.cls, tone: cell.tone, lineHeight: cell.lh / cell.size }),
        );
      });
      const last = Math.max(...cells.map((cell) => base + (cell.lines.length - 1) * cell.lh));
      cy = up8(last + c.padB);
      const isLast = i === p.solved.length - 1;
      parts.push(hairline({ x1: x, y1: cy + 0.5, x2: x + cw, y2: cy + 0.5, theme, tone: isLast ? 'line' : 'lineSoft' }));
    });
  } else {
    parts.push(`<text x="${x}" y="${cy}" class="mono caps" font-size="${label}" fill="${t.muted}">PROBLEM · APPROACH · OUTCOME</text>`);
    cy += 28;
    parts.push(hairline({ x1: x, y1: cy + 0.5, x2: x + cw, y2: cy + 0.5, theme, tone: 'line' }));
    const cx = c.content.x;
    const w = c.content.w;
    p.solved.forEach((row, i) => {
      let base = cy + c.padT + 24;
      parts.push(`<text x="${x}" y="${base}" class="mono" font-size="${label}" fill="${t.accent}" letter-spacing=".08em">${String(i + 1).padStart(2, '0')}</text>`);
      const prob = balance(row[0], w, { size: c.problem.size, font: 'serif' });
      parts.push(text({ x: cx, y: base, lines: prob, size: c.problem.size, theme, cls: 'serif', tone: 'text', lineHeight: c.problem.lh / c.problem.size }));
      base += (prob.length - 1) * c.problem.lh + c.between + c.approach.lh;
      const appr = wrap(row[1], w, { size: c.approach.size, font: 'sans' });
      parts.push(text({ x: cx, y: base, lines: appr, size: c.approach.size, theme, tone: 'muted', lineHeight: c.approach.lh / c.approach.size }));
      base += (appr.length - 1) * c.approach.lh + c.between + c.outcome.lh;
      const ruleW = 28;
      const outc = balance(row[2], w - ruleW - 16, { size: c.outcome.size, font: 'serif' });
      parts.push(`<rect x="${cx}" y="${r2(base - c.outcome.size * 0.32)}" width="${ruleW}" height="1.5" fill="${t.accent}"/>`);
      parts.push(text({ x: cx + ruleW + 16, y: base, lines: outc, size: c.outcome.size, theme, cls: 'serif it', tone: 'accent', lineHeight: c.outcome.lh / c.outcome.size }));
      base += (outc.length - 1) * c.outcome.lh;
      cy = up8(base + c.padB);
      const isLast = i === p.solved.length - 1;
      parts.push(hairline({ x1: x, y1: cy + 0.5, x2: x + cw, y2: cy + 0.5, theme, tone: isLast ? 'line' : 'lineSoft' }));
    });
  }
  return { svg: `<g class="fade d5">${parts.join('\n')}</g>`, bottom: cy };
}

/** Node content: wrapped title (sans) and optional sub line (mono); returns lines and natural height. */
function nodeContent(node, w, n) {
  const inner = w - n.padX * 2;
  const title = wrap(node.title, inner, { size: n.title, font: 'sans', weight: 500 });
  const sub = node.sub ? wrap(node.sub, inner, { size: n.sub, font: 'mono' }) : [];
  const block = title.length * n.lhT + (sub.length ? 4 + sub.length * n.lhS : 0);
  return { title, sub, block, h: Math.max(n.minH, up8(block + 40)) };
}

/**
 * Stroke for diagram wires, arrowheads, node borders and the dashed note pills. Dark uses the theme's
 * `line`; on cream `line` (slate at 28%) nearly disappears at 1px, so light uses a stronger slate mix
 * (about 3:1 on cream). theme.mjs has no such token yet.
 */
function wire(theme) {
  return theme === 'light' ? mix(PALETTE.cream, PALETTE.slate, 0.62) : tokens(theme).line;
}

/** Hairline box with centered text. */
function nodeBox({ x, y, w, h, content, n, theme, strong = false }) {
  const t = tokens(theme);
  const cx = r2(x + w / 2);
  let lineTop = y + (h - content.block) / 2;
  const out = [
    `<rect x="${r2(x + 0.5)}" y="${r2(y + 0.5)}" width="${w - 1}" height="${h - 1}" rx="${n.r}" fill="${t.surface}" stroke="${strong ? t.accent : theme === 'light' ? wire(theme) : t.lineSoft}"${strong ? ' stroke-opacity="0.7"' : ''}/>`,
  ];
  content.title.forEach((line) => {
    out.push(`<text x="${cx}" y="${r2(lineTop + n.lhT / 2 + n.title * 0.35)}" class="sans" font-size="${n.title}" font-weight="500" fill="${t.text}" text-anchor="middle">${esc(line)}</text>`);
    lineTop += n.lhT;
  });
  if (content.sub.length) lineTop += 4;
  content.sub.forEach((line) => {
    out.push(`<text x="${cx}" y="${r2(lineTop + n.lhS / 2 + n.sub * 0.35)}" class="mono" font-size="${n.sub}" fill="${t.muted}" text-anchor="middle">${esc(line)}</text>`);
    lineTop += n.lhS;
  });
  return out.join('');
}

/**
 * Travelling champagne pulses. stages: array of arrays of segments {x, y, dx, dy}; stage k starts after
 * k stage durations. Pulses are invisible unless animating, so the static state is the plain diagram.
 */
function pulses(stages, theme) {
  const t = tokens(theme);
  const sd = 1.3;
  const T = stages.length * sd + 1.4;
  const pct = (s) => `${r2((s / T) * 100)}%`;
  const css = [];
  const svg = [];
  let k = 0;
  stages.forEach((segs, si) => {
    segs.forEach((s) => {
      const name = `pj${k}`;
      const to = `transform:translate(${r2(s.dx)}px,${r2(s.dy)}px)`;
      css.push(
        `@keyframes ${name}{0%{transform:translate(0,0);opacity:0}${pct(sd * 0.18)}{opacity:1}${pct(sd * 0.78)}{opacity:1}${pct(sd)}{${to};opacity:0}100%{${to};opacity:0}}`,
      );
      css.push(`.${name}{opacity:0;animation:${name} ${r2(T)}s cubic-bezier(.45,0,.55,1) infinite ${r2(si * sd)}s}`);
      svg.push(
        `<g transform="translate(${r2(s.x)} ${r2(s.y)})"><g class="${name}"><circle r="8" fill="${t.accent}" fill-opacity="0.16"/><circle r="3" fill="${t.accent}"/></g></g>`,
      );
      k += 1;
    });
  });
  return { svg: svg.join(''), css: css.join('\n') };
}

const arrowR = (x, y, c) => `<path d="M${r2(x - 7)} ${r2(y - 4.5)}L${r2(x)} ${r2(y)}L${r2(x - 7)} ${r2(y + 4.5)}" fill="none" stroke="${c}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`;
const arrowD = (x, y, c) => `<path d="M${r2(x - 4.5)} ${r2(y - 7)}L${r2(x)} ${r2(y)}L${r2(x + 4.5)} ${r2(y - 7)}" fill="none" stroke="${c}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`;
const seg = (x1, y1, x2, y2, c) => `<line x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}" stroke="${c}" stroke-width="1"/>`;

/** "How it's built": sources -> middle -> sink, with travelling pulses. */
function architecture({ p, v, theme, x, y, cw }) {
  const t = tokens(theme);
  const n = V[v].node;
  const b = p.built;
  const lc = wire(theme);
  const parts = [];
  let stages;
  let bottom;

  if (v === 'desktop') {
    // Column widths from content (min n.minW), the rest of the width goes to the two connectors.
    const need = (node) => {
      const tw = measure(node.title, { size: n.title, font: 'sans', weight: 500 }) * SPARE;
      const sw = node.sub ? measure(node.sub, { size: n.sub, font: 'mono' }) * SPARE : 0;
      return Math.max(n.minW, up8(Math.max(tw, sw) + n.padX * 2));
    };
    const w1 = Math.max(...b.sources.map(need));
    const w2 = need(b.middle);
    const w3 = need(b.sink);
    const gap = Math.floor((cw - w1 - w2 - w3) / 2);
    const x1 = x;
    const x2 = x1 + w1 + gap;
    const x3 = x + cw - w3;
    const src = b.sources.map((s) => nodeContent(s, w1, n));
    const mid = nodeContent(b.middle, w2, n);
    const snk = nodeContent(b.sink, w3, n);
    const srcH = src.reduce((a, c) => a + c.h, 0) + n.gapY * (src.length - 1);
    const H = Math.max(srcH, mid.h, snk.h);
    const midY = y + H / 2;
    let sy = y + (H - srcH) / 2;
    const srcMids = [];
    src.forEach((c, i) => {
      parts.push(nodeBox({ x: x1, y: sy, w: w1, h: c.h, content: c, n, theme }));
      srcMids.push(sy + c.h / 2);
      sy += c.h + n.gapY;
    });
    parts.push(nodeBox({ x: x2, y: midY - mid.h / 2, w: w2, h: mid.h, content: mid, n, theme, strong: true }));
    parts.push(nodeBox({ x: x3, y: midY - snk.h / 2, w: w3, h: snk.h, content: snk, n, theme }));
    const a1 = x1 + w1;
    const a2 = x2 + w2;
    if (srcMids.length === 1) {
      parts.push(seg(a1, midY, x2 - 1, midY, lc), arrowR(x2 - 1, midY, lc));
      stages = [[{ x: a1, y: midY, dx: x2 - a1 - 6, dy: 0 }]];
    } else {
      const bus = Math.round(a1 + gap / 2);
      srcMids.forEach((m) => parts.push(seg(a1, m, bus, m, lc)));
      parts.push(seg(bus, srcMids[0], bus, srcMids[srcMids.length - 1], lc));
      parts.push(seg(bus, midY, x2 - 1, midY, lc), arrowR(x2 - 1, midY, lc));
      stages = [srcMids.map((m) => ({ x: a1, y: m, dx: bus - a1, dy: 0 })), [{ x: bus, y: midY, dx: x2 - bus - 6, dy: 0 }]];
    }
    parts.push(seg(a2, midY, x3 - 1, midY, lc), arrowR(x3 - 1, midY, lc));
    stages.push([{ x: a2, y: midY, dx: x3 - a2 - 6, dy: 0 }]);
    bottom = y + H;
  } else {
    // Mobile: top to bottom. Sources side by side, then the middle and the sink, centered.
    const count = b.sources.length;
    const sw = count === 1 ? n.single : Math.floor((cw - n.gapX * (count - 1)) / count);
    const src = b.sources.map((s) => nodeContent(s, sw, n));
    const rowH = Math.max(...src.map((c) => c.h));
    const cx = x + cw / 2;
    const srcCx = [];
    b.sources.forEach((_, i) => {
      const sx = count === 1 ? cx - sw / 2 : x + i * (sw + n.gapX);
      parts.push(nodeBox({ x: sx, y, w: sw, h: rowH, content: { ...src[i] }, n, theme }));
      srcCx.push(sx + sw / 2);
    });
    const midTop = y + rowH + n.gapY;
    const mid = nodeContent(b.middle, n.single, n);
    parts.push(nodeBox({ x: cx - n.single / 2, y: midTop, w: n.single, h: mid.h, content: mid, n, theme, strong: true }));
    const snkTop = midTop + mid.h + n.gapY;
    const snk = nodeContent(b.sink, n.single, n);
    parts.push(nodeBox({ x: cx - n.single / 2, y: snkTop, w: n.single, h: snk.h, content: snk, n, theme }));
    const s0 = y + rowH;
    if (count === 1) {
      parts.push(seg(cx, s0, cx, midTop - 1, lc), arrowD(cx, midTop - 1, lc));
      stages = [[{ x: cx, y: s0, dx: 0, dy: midTop - s0 - 6 }]];
    } else {
      const bus = Math.round(s0 + n.gapY / 2);
      srcCx.forEach((sx) => parts.push(seg(sx, s0, sx, bus, lc)));
      parts.push(seg(srcCx[0], bus, srcCx[srcCx.length - 1], bus, lc));
      parts.push(seg(cx, bus, cx, midTop - 1, lc), arrowD(cx, midTop - 1, lc));
      stages = [srcCx.map((sx) => ({ x: sx, y: s0, dx: 0, dy: bus - s0 })), [{ x: cx, y: bus, dx: 0, dy: midTop - bus - 6 }]];
    }
    const m0 = midTop + mid.h;
    parts.push(seg(cx, m0, cx, snkTop - 1, lc), arrowD(cx, snkTop - 1, lc));
    stages.push([{ x: cx, y: m0, dx: 0, dy: snkTop - m0 - 6 }]);
    bottom = snkTop + snk.h;
  }

  const pl = pulses(stages, theme);
  return { svg: `<g class="fade d6">${parts.join('\n')}${pl.svg}</g>`, css: pl.css, bottom };
}

/** Dashed pill for side notes. y = top. */
function notePill({ x, y, label, theme, size }) {
  const t = tokens(theme);
  const h = up8(size * 2.2);
  const w = up8(h + measure(label, { size, font: 'mono' }) * 1.15);
  return {
    width: w,
    height: h,
    svg: `<g><rect x="${r2(x + 0.5)}" y="${r2(y + 0.5)}" width="${w - 1}" height="${h - 1}" rx="${r2((h - 1) / 2)}" fill="none" stroke="${wire(theme)}" stroke-dasharray="3 4"/><text x="${r2(x + w / 2)}" y="${r2(y + h / 2 + size * 0.35)}" class="mono" font-size="${size}" fill="${t.muted}" text-anchor="middle">${esc(label)}</text></g>`,
  };
}

/** "Alongside" row of side notes under the diagram. */
function notesRow({ p, v, theme, x, y, cw }) {
  const t = tokens(theme);
  const label = V[v].label;
  const size = V[v].notes.size;
  const h = up8(size * 2.2);
  const parts = [];
  let cx = x;
  if (v === 'desktop') {
    // Label inline, before the pills.
    parts.push(`<text x="${x}" y="${r2(y + h / 2 + label * 0.35)}" class="mono caps" font-size="${label}" fill="${t.muted}">ALONGSIDE</text>`);
    cx = x + measure('ALONGSIDE', { size: label, font: 'mono', letterSpacing: 0.18 }) + 24;
  } else {
    // Label on its own line above the pills.
    parts.push(`<text x="${x}" y="${y + label}" class="mono caps" font-size="${label}" fill="${t.muted}">ALONGSIDE</text>`);
    y += label + 20;
  }
  p.built.notes.forEach((note) => {
    const pill = notePill({ x: cx, y, label: note, theme, size });
    if (cx + pill.width > x + cw) throw new Error(`notes overflow: ${note}`);
    parts.push(pill.svg);
    cx += pill.width + 12;
  });
  return { svg: `<g class="fade d6">${parts.join('')}</g>`, bottom: y + h };
}

/** Wrapping row of stack chips. y = top. */
function chipsFlow({ p, v, theme, x, y, cw }) {
  const c = V[v].chips;
  const parts = [];
  let cx = x;
  let cy = y;
  let rowH = 0;
  for (const label of p.chips) {
    const probe = chip({ x: 0, y: 0, label, theme, size: c.size });
    if (cx > x && cx + probe.width > x + cw) {
      cx = x;
      cy += rowH + c.gapY;
    }
    const ch = chip({ x: cx, y: cy, label, theme, size: c.size });
    parts.push(ch.svg);
    rowH = ch.height;
    cx += ch.width + c.gapX;
  }
  return { svg: `<g class="fade d7">${parts.join('')}</g>`, bottom: cy + rowH };
}

/** Plain-text summary of the whole panel for title/desc/aria-label. */
function describe(p) {
  const stats = p.stats.map((s) => `${s.value} ${s.label}`).join(', ');
  const solved = p.solved.map((r, i) => `${i + 1}. Problem: ${r[0]} Approach: ${r[1]} Outcome: ${r[2]}`).join(' ');
  const b = p.built;
  const mid = b.middle.sub ? `${b.middle.title} (${b.middle.sub})` : b.middle.title;
  return [
    `Selected work ${p.kicker.replace(/\s*—\s*/, ': ')}.`,
    `${p.name}: ${p.headline.join(' ')}`,
    `${p.role}`,
    `In numbers: ${stats}.`,
    `Screenshots of ${p.url} on desktop and mobile.`,
    `What I solved: ${solved}`,
    `How it's built: ${b.sources.map((s) => s.title).join(' and ')} talk to ${mid}, which uses ${b.sink.title}; alongside: ${b.notes.join(', ')}.`,
    `Stack: ${p.chips.join(', ')}.`,
  ].join(' ');
}

/**
 * Render one case-study panel.
 * p = { id, name, url, kicker, headline: [desktop lines], headlineMobile?: [lines], role, stats: [{value,label}], solved: [[problem, approach, outcome]],
 *       built: { sources: [{title, sub?}], middle: {title, sub?}, sink: {title, sub?}, notes: [] }, chips: [],
 *       shots: { desktop: 'x.jpg', phone: 'y.jpg' } }
 */
export function renderProject(p, { theme, variant }) {
  const v = variant;
  const t = tokens(theme);
  const L = LAYOUT[v];
  const c = V[v];
  const x = L.pad;
  const cw = L.content;
  const parts = [];
  const css = [];

  // 1. Header.
  parts.push(kicker({ x, y: c.kickerY, text: p.kicker, theme, size: c.label, cls: 'rise d1' }));
  if (v === 'desktop') {
    parts.push(`<text x="${x + cw}" y="${c.kickerY}" class="mono caps rise d1" font-size="${c.label}" fill="${t.muted}" text-anchor="end">SELECTED WORK</text>`);
  }
  parts.push(`<g class="rise d2">${heading({ x, y: c.name.y, text: p.name, size: c.name.size, theme })}</g>`);
  const hl = v === 'desktop' ? p.headline : p.headlineMobile || balance(p.headline.join(' '), cw, { size: c.headline.size, font: 'serif' });
  for (const line of hl) {
    if (measure(line, { size: c.headline.size, font: 'serif' }) * SPARE > cw) throw new Error(`${p.id}: headline line too wide: ${line}`);
  }
  let y = c.name.y + c.headline.gap;
  parts.push(`<g class="rise d3">${text({ x, y, lines: hl, size: c.headline.size, theme, cls: 'serif', tone: 'text', lineHeight: c.headline.lh / c.headline.size })}</g>`);
  y += (hl.length - 1) * c.headline.lh + c.role.gap;
  const role = wrap(p.role, cw, { size: c.role.size, font: 'sans' });
  const roleLh = c.role.lh || Math.round(c.role.size * 1.5);
  parts.push(`<g class="rise d3">${roleText({ x, y, lines: role, size: c.role.size, lh: roleLh, theme })}</g>`);
  y += (role.length - 1) * roleLh;

  // 2. Numbers.
  y = up8(y + c.gap.stats);
  parts.push(`<g class="rise d4">${statStrip({ x, y, width: cw, stats: p.stats, theme, variant: v })}</g>`);
  y += statStripHeight({ count: p.stats.length, variant: v });

  // 3. Screenshots.
  y += c.gap.shot;
  const sh = screenshots({ p, v, theme, x, y, cw });
  parts.push(sh.svg);
  y = sh.bottom;

  // 4. What I solved.
  y = up8(y + c.gap.section);
  parts.push(kicker({ x, y, text: 'What I solved', theme, size: c.label, cls: 'fade d5' }));
  y += c.gap.sectionHead;
  const tb = solvedTable({ p, v, theme, x, y, cw });
  parts.push(tb.svg);
  y = tb.bottom;

  // 5. How it's built.
  y = up8(y + c.gap.section);
  parts.push(kicker({ x, y, text: 'How it’s built', theme, size: c.label, cls: 'fade d6' }));
  y += c.gap.sectionHead - 8;
  const ar = architecture({ p, v, theme, x, y, cw });
  parts.push(ar.svg);
  css.push(ar.css);
  y = ar.bottom + c.notes.gap;
  const nt = notesRow({ p, v, theme, x, y, cw });
  parts.push(nt.svg);
  y = nt.bottom;

  // 6. Stack.
  y += c.chips.gap;
  parts.push(`<g class="fade d7">${hairline({ x1: x, y1: y + 0.5, x2: x + cw, y2: y + 0.5, theme })}</g>`);
  y += 40;
  const stackLabelY = y + up8(c.chips.size * 2.2) / 2 + c.label * 0.35;
  let chipsX = x;
  let chipsW = cw;
  if (v === 'desktop') {
    parts.push(`<text x="${x}" y="${r2(stackLabelY)}" class="mono caps fade d7" font-size="${c.label}" fill="${t.muted}">STACK</text>`);
    const off = up8(measure('STACK', { size: c.label, font: 'mono', letterSpacing: 0.18 }) + 48);
    chipsX = x + off;
    chipsW = cw - off;
  } else {
    parts.push(`<text x="${x}" y="${y + c.label}" class="mono caps fade d7" font-size="${c.label}" fill="${t.muted}">STACK</text>`);
    y += c.label + 24;
  }
  const ch = chipsFlow({ p, v, theme, x: chipsX, y, cw: chipsW });
  parts.push(ch.svg);
  y = ch.bottom;

  const height = up8(y + c.padBottom);
  const desc = describe(p);
  return {
    name: p.id,
    svg: panel({ theme, variant: v, height, title: `${p.name} — ${p.headline.join(' ')}`, desc, body: parts.join('\n'), extraCss: css.join('\n') }),
  };
}
