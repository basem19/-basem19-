// Design system for the profile panels ("Champagne Evening").
//
// Every README section is one hand-built SVG panel. GitHub serves them as
// images: no JavaScript, no foreignObject, no external resources, but <style>
// with @keyframes works. This module owns the palette, type, spacing, the
// panel shell and the shared components; sections only compose them.
//
// Conventions for section authors:
// - All numbers are SVG user units (px in the panel viewBox). Desktop panels
//   are 1200 wide (shown at ~830px), mobile panels 720 wide (shown at ~360px).
// - Text components take `y` as the text BASELINE. Boxes take `y` as their top.
// - Keep 20% spare room on every text line (fonts differ per OS): check with
//   measure(), or pin the width with textLength.
// - Static state = final state: anything animated must look complete when
//   animations are off (prefers-reduced-motion turns every animation off).
// - CSS transform animations replace an element's transform attribute, so put
//   animated classes (.rise, your own keyframes) on elements WITHOUT one; wrap
//   in a <g transform> when you need positioning.

/** Theme names, in build order. */
export const THEMES = ['dark', 'light'];

/** Layout variants, in build order. */
export const VARIANTS = ['desktop', 'mobile'];

/** Raw palette (hex); prefer tokens(theme) in sections. */
export const PALETTE = Object.freeze({
  ink: '#071A35', // deepest navy
  navy: '#18385F',
  slate: '#445D7A',
  champagne: '#E8D6B6',
  cream: '#FFF9EF',
});

/** Font stacks (system fonts only, no web fonts): serif display, sans body, mono details. */
export const FONTS = Object.freeze({
  serif: "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
  sans: "'Segoe UI', Inter, -apple-system, 'Helvetica Neue', Arial, sans-serif",
  mono: "'Cascadia Code', 'JetBrains Mono', 'SF Mono', Consolas, monospace",
});

/** Base grid step in px; every position and size should be a multiple of it. */
export const GRID = 8;
/** Card corner radius in px. */
export const RADIUS = 20;
/** Transparent margin above and below every card in px (keeps gaps between stacked panels identical). */
export const MARGIN = 24;

/**
 * Per-variant layout in px: viewBox width, card padding, content width, minimum body / label sizes.
 * Desktop panels can render at ~0.53 scale (630px README column at a 1024px window), so desktop text
 * never goes below body 24 / label 18 (about 13px / 9.5px on screen).
 */
export const LAYOUT = Object.freeze({
  desktop: Object.freeze({ width: 1200, pad: 64, content: 1072, body: 24, label: 18 }),
  mobile: Object.freeze({ width: 720, pad: 40, content: 640, body: 26, label: 20 }),
});

/** Parse '#RRGGBB' into [r, g, b] (0-255). */
function rgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** Blend two hex colors: t = 0 gives a, t = 1 gives b. Returns '#RRGGBB'. */
export function mix(a, b, t) {
  const pa = rgb(a);
  const pb = rgb(b);
  return (
    '#' +
    pa
      .map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/** WCAG contrast ratio between two hex colors (1 to 21). */
export function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = rgb(hex).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const P = PALETTE;
const TOKENS = {
  dark: {
    bg: P.ink, // card background
    surface: mix(P.ink, P.navy, 0.45), // raised surface (inner cards)
    surfaceStrong: mix(P.ink, P.navy, 0.8), // device bodies, pressed states
    line: P.slate, // card border, strong hairlines
    lineSoft: mix(P.ink, P.slate, 0.62), // inner dividers, inner card borders
    text: P.cream, // primary text (16.9:1)
    muted: mix(P.cream, P.slate, 0.42), // secondary text (>= 7:1 on bg and surface)
    faint: mix(P.ink, P.slate, 0.9), // decorative strokes and fills only, never text
    accent: P.champagne, // accent for text and linework
    accentFill: P.champagne, // accent fills (pills, highlights)
    onAccent: P.ink, // text on accentFill
    dots: P.slate, // signature dot texture
    dotsOpacity: 0.5,
    glow: P.champagne, // signature corner glow
    glowOpacity: 0.07,
    edge: P.champagne, // signature top-edge highlight
    edgeOpacity: 0.85,
  },
  light: {
    bg: P.cream,
    surface: mix(P.cream, P.champagne, 0.3),
    surfaceStrong: mix(P.cream, P.champagne, 0.45),
    line: mix(P.cream, P.slate, 0.28),
    lineSoft: mix(P.cream, P.slate, 0.17),
    text: P.ink, // 16.9:1
    muted: mix(P.ink, P.slate, 0.7), // >= 7:1 on bg
    faint: mix(P.cream, P.slate, 0.3),
    accent: '#7E5E2E', // deep bronze derived from champagne (>= 5.5:1 on bg and surface)
    accentFill: P.champagne,
    onAccent: P.ink,
    dots: P.slate,
    dotsOpacity: 0.3,
    glow: P.champagne,
    glowOpacity: 0.32,
    edge: '#7E5E2E',
    edgeOpacity: 0.55,
  },
};

/** Named colors for a theme: bg, surface, surfaceStrong, line, lineSoft, text, muted, faint, accent, accentFill, onAccent (+ texture settings). */
export function tokens(theme) {
  const t = TOKENS[theme];
  if (!t) throw new Error(`Unknown theme "${theme}" (expected ${THEMES.join(' | ')})`);
  return { ...t };
}

/** XML-escape a string for text content and attribute values. */
export function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Helvetica/Arial advance widths (per 1000 em) for printable ASCII 32..126.
// Used as a conservative stand-in for every sans and serif fallback.
const WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
  556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667,
  611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
  667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500,
  222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const EXTRA = { '·': 278, '—': 1000, '–': 556, '’': 222, '‘': 222, '“': 333, '”': 333, '›': 333, '…': 1000 };

/** Conservative text width estimate in px. opts: { size (px), font: 'sans'|'serif'|'mono', weight, letterSpacing (em) }. */
export function measure(str, { size = 16, font = 'sans', weight = 400, letterSpacing = 0 } = {}) {
  const chars = [...String(str)];
  let em = 0;
  for (const ch of chars) {
    if (font === 'mono') em += 0.62;
    else {
      const code = ch.charCodeAt(0);
      const w = code >= 32 && code <= 126 ? WIDTHS[code - 32] : EXTRA[ch] ?? 600;
      em += w / 1000;
    }
  }
  if (font === 'serif') em *= 1.05;
  if (weight >= 600) em *= 1.07;
  em += letterSpacing * chars.length;
  return Math.ceil(em * size);
}

/** Round a px value to the nearest multiple of GRID (8). */
export function snap(v) {
  return Math.round(v / GRID) * GRID;
}

let uidCounter = 0;
/** Unique id for defs inside one build (clipPaths, gradients). prefix: short string. */
export function uid(prefix = 'u') {
  uidCounter += 1;
  return `${prefix}${uidCounter}`;
}

const n = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));

/** Shared CSS: font classes, entrance/blink keyframes, delay helpers and the reduced-motion rule. */
function sharedCss() {
  const delays = Array.from({ length: 8 }, (_, i) => `.d${i + 1}{animation-delay:${(i + 1) * 0.12}s}`).join('');
  return [
    `.serif{font-family:${FONTS.serif}}`,
    `.sans{font-family:${FONTS.sans}}`,
    `.mono{font-family:${FONTS.mono}}`,
    `.caps{letter-spacing:.18em}`,
    `.it{font-style:italic}`,
    `.rise{animation:p-rise 1.1s cubic-bezier(.16,1,.3,1) both}`,
    `.fade{animation:p-fade 1.4s cubic-bezier(.16,1,.3,1) both}`,
    `.blink{animation:p-blink 1.1s linear infinite}`,
    `.blinkf{animation:p-blinkf 1.1s linear infinite}`,
    delays,
    `@keyframes p-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`,
    `@keyframes p-fade{from{opacity:0}to{opacity:1}}`,
    `@keyframes p-blink{0%,50%{opacity:1}52%,100%{opacity:0}}`,
    `@keyframes p-blinkf{0%,50%{fill-opacity:1}52%,100%{fill-opacity:0}}`,
  ].join('\n');
}

/**
 * Full panel SVG string. height = card height in px (the SVG adds MARGIN above and below).
 * body = inner markup in card coordinates ((0,0) = card top-left). extraCss is appended after the
 * shared CSS; the reduced-motion rule always comes last. texture: false drops the signature texture.
 */
export function panel({ theme, variant, height, title, desc, body = '', extraCss = '', texture = true }) {
  const t = tokens(theme);
  const L = LAYOUT[variant];
  if (!L) throw new Error(`Unknown variant "${variant}" (expected ${VARIANTS.join(' | ')})`);
  if (!(height > 0)) throw new Error('panel(): height must be a positive number');
  const W = L.width;
  const H = height + MARGIN * 2;
  const top = MARGIN;
  const dot = variant === 'mobile' ? 1.3 : 1;

  const defs = texture
    ? `<defs>
<clipPath id="p-card"><rect x="0" y="${top}" width="${W}" height="${height}" rx="${RADIUS}"/></clipPath>
<pattern id="p-dots" width="24" height="24" patternUnits="userSpaceOnUse" x="12" y="${top + 12}"><circle cx="0" cy="0" r="${dot}" fill="${t.dots}"/></pattern>
<radialGradient id="p-fade" cx="0.88" cy="0" r="0.62"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="p-mask"><rect x="0" y="${top}" width="${W}" height="${height}" fill="url(#p-fade)"/></mask>
<radialGradient id="p-glow" cx="0.82" cy="0" r="0.5"><stop offset="0" stop-color="${t.glow}" stop-opacity="${t.glowOpacity}"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="p-edge" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${t.edge}" stop-opacity="0"/><stop offset="0.55" stop-color="${t.edge}" stop-opacity="${t.edgeOpacity}"/><stop offset="1" stop-color="${t.edge}" stop-opacity="0"/></linearGradient>
</defs>`
    : '';

  const tex = texture
    ? `<g clip-path="url(#p-card)"><rect x="0" y="${top}" width="${W}" height="${height}" fill="url(#p-glow)"/><rect x="0" y="${top}" width="${W}" height="${height}" fill="url(#p-dots)" mask="url(#p-mask)" opacity="${t.dotsOpacity}"/></g>`
    : '';
  const edge = texture
    ? `<rect x="${n(W * 0.42)}" y="${top}" width="${n(W * 0.52)}" height="1" fill="url(#p-edge)"/>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(desc)}">
<title>${esc(title)}</title>
<desc>${esc(desc)}</desc>
<style>
${sharedCss()}
${extraCss}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>
${defs}
<rect x="0.5" y="${top + 0.5}" width="${W - 1}" height="${height - 1}" rx="${RADIUS}" fill="${t.bg}"/>
${tex}
<rect x="0.5" y="${top + 0.5}" width="${W - 1}" height="${height - 1}" rx="${RADIUS}" fill="none" stroke="${t.line}" stroke-width="1"/>
${edge}
<g transform="translate(0 ${top})">
${body}
</g>
</svg>
`;
}

/** Small mono caps label with a short accent rule before it. y = baseline px; size = font px (default 18 = LAYOUT.desktop.label, use 20 on mobile). */
export function kicker({ x, y, text, theme, size = 18, tone = 'accent', cls = '' }) {
  const t = tokens(theme);
  const rule = Math.round(size * 1.7);
  const gap = Math.round(size * 0.85);
  const ry = n(y - size * 0.36);
  return `<g class="${cls}"><rect x="${x}" y="${n(ry - 0.5)}" width="${rule}" height="1" fill="${t.accent}"/><text x="${x + rule + gap}" y="${y}" class="mono caps" font-size="${size}" fill="${t[tone]}">${esc(String(text).toUpperCase())}</text></g>`;
}

/** Serif display line. y = baseline px; size = font px (default 48); tone = token name; italic flag; anchor = start|middle|end. */
export function heading({ x, y, text, size = 48, theme, tone = 'text', weight = 400, italic = false, anchor = 'start', cls = '' }) {
  const t = tokens(theme);
  const ls = size >= 40 ? ' letter-spacing="-0.015em"' : '';
  return `<text x="${x}" y="${y}" class="serif${italic ? ' it' : ''} ${cls}" font-size="${size}" font-weight="${weight}" fill="${t[tone]}" text-anchor="${anchor}"${ls}>${esc(text)}</text>`;
}

/** Multi-line text via tspans. y = first baseline px; size = font px; lineHeight = multiple of size (default 1.5); tone = token name (default muted); cls = font classes (default 'sans'). */
export function text({ x, y, lines, size = 22, theme, weight = 400, cls = 'sans', tone = 'muted', lineHeight = 1.5, anchor = 'start' }) {
  const t = tokens(theme);
  const list = Array.isArray(lines) ? lines : [lines];
  const lh = n(size * lineHeight);
  const spans = list.map((line, i) => `<tspan x="${x}"${i ? ` dy="${lh}"` : ''}>${esc(line)}</tspan>`).join('');
  return `<text x="${x}" y="${y}" class="${cls}" font-size="${size}" font-weight="${weight}" fill="${t[tone]}" text-anchor="${anchor}">${spans}</text>`;
}

/** 1px line between two points in px; tone = token name (default lineSoft). */
export function hairline({ x1, y1, x2, y2, theme, tone = 'lineSoft', opacity = 1 }) {
  const t = tokens(theme);
  const op = opacity < 1 ? ` stroke-opacity="${opacity}"` : '';
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${t[tone]}" stroke-width="1"${op}/>`;
}

/**
 * Pill label. y = top px; size = font px (default 18; never below LAYOUT[variant].label); icon = 'dot' or markup drawn in a
 * size x size box (use currentColor for the accent). The label starts a fixed gap (0.5 x size) after the icon,
 * so the icon-to-label gap is identical on every chip; the icon+label group is centred on a typical label
 * width, and spare room for wider fonts comes out of the right margin. Without an icon the label is centered.
 * Returns { svg, width, height } in px; width is snapped up to the 8px grid.
 */
export function chip({ x, y, label, theme, icon, size = 18, mono = false }) {
  const t = tokens(theme);
  const h = Math.ceil((size * 2.2) / GRID) * GRID;
  const padX = Math.round(h * 0.5);
  const font = mono ? 'mono' : 'sans';
  const ls = mono ? 0.04 : 0;
  const est = measure(label, { size, font, weight: 500, letterSpacing: ls }); // conservative (Helvetica metrics)
  const spare = Math.round(est * 0.08);
  const gap = Math.round(size * 0.5);
  const iconW = icon ? size + gap : 0;
  const padL = icon ? Math.round(padX * 0.8) : padX;
  const width = Math.ceil((padL + iconW + est + spare + padX) / GRID) * GRID;
  const cy = y + h / 2;
  // Centre the [icon][gap][label] group on a typical label width (Segoe UI / Inter run ~12% narrower than the
  // estimate); a wider fallback font only eats into the right margin, which keeps >= half the chip height.
  const ix = icon ? Math.round(x + (width - (iconW + est * 0.88)) / 2) : x;
  let iconSvg = '';
  if (icon === 'dot') {
    iconSvg = `<circle cx="${n(ix + size / 2)}" cy="${n(cy)}" r="${n(size * 0.22)}" fill="${t.accent}"/>`;
  } else if (icon) {
    iconSvg = `<g transform="translate(${n(ix)} ${n(cy - size / 2)})" color="${t.accent}">${icon}</g>`;
  }
  const tx = icon ? n(ix + iconW) : n(x + width / 2);
  const anchor = icon ? 'start' : 'middle';
  const svg = `<g><rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${width - 1}" height="${h - 1}" rx="${n((h - 1) / 2)}" fill="${t.surface}" stroke="${t.lineSoft}"/>${iconSvg}<text x="${tx}" y="${n(cy + size * 0.34)}" class="${font}" font-size="${size}" font-weight="500" fill="${t.text}" text-anchor="${anchor}"${mono ? ' letter-spacing=".04em"' : ''}>${esc(label)}</text></g>`;
  return { svg, width, height: h };
}

// Stat strip metrics in px. ls = label letter-spacing (em). Mobile with exactly 3 stats uses `trio`:
// three columns, labels wrap to at most two lines, taller rows.
const STAT = {
  desktop: { h: 152, value: 48, label: 17, ls: 0.14, vy: 76, ly: 114, inset: 32 },
  mobile: { h: 160, value: 56, label: 20, ls: 0.14, vy: 82, ly: 122, inset: 32 },
  trio: { h: 192, value: 56, label: 20, ls: 0.14, vy: 82, ly: 124, lh: 28, inset: 24 },
};

/** Grid used by statStrip for a stat count: { s: metrics, cols, rows }. Depends on count only, so heights are predictable. */
function statGrid(count, variant) {
  if (variant === 'mobile') {
    if (count === 3) return { s: STAT.trio, cols: 3, rows: 1 };
    const cols = Math.min(2, count);
    return { s: STAT.mobile, cols, rows: Math.ceil(count / cols) };
  }
  return { s: STAT.desktop, cols: count, rows: 1 };
}

/** Height in px that statStrip() occupies for `count` stats on a variant. */
export function statStripHeight({ count, variant = 'desktop' }) {
  const g = statGrid(count, variant);
  return g.s.h * g.rows;
}

/** Split an upper-cased label into lines that fit `max` px (at most `limit` lines, word boundaries only). */
function wrapLabel(label, max, size, ls, limit) {
  const words = label.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && lines.length < limit - 1 && measure(next, { size, font: 'mono', letterSpacing: ls }) > max) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  lines.push(cur);
  return lines;
}

/**
 * Row of figures between hairlines: serif value over a mono caps label. y = top px, width px.
 * Desktop: one row, one cell per stat (with 4 stats keep labels <= 15 chars). Mobile: two columns
 * (rows of 160px); exactly 3 stats sit in three columns (keep values <= 4 chars) with labels wrapping
 * to two lines. Height: statStripHeight({ count, variant }).
 */
export function statStrip({ x, y, width, stats, theme, variant = 'desktop' }) {
  const t = tokens(theme);
  const { s, cols, rows } = statGrid(stats.length, variant);
  const cw = width / cols;
  const parts = [hairline({ x1: x, y1: y + 0.5, x2: x + width, y2: y + 0.5, theme })];
  stats.forEach((st, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const cx = x + c * cw;
    const cy = y + r * s.h;
    const inset = c === 0 ? 0 : s.inset;
    const tx = n(cx + inset);
    const lineX = Math.round(cx) + 0.5;
    if (c > 0) parts.push(hairline({ x1: lineX, y1: cy + 28, x2: lineX, y2: cy + s.h - 28, theme }));
    parts.push(`<text x="${tx}" y="${cy + s.vy}" class="serif" font-size="${s.value}" fill="${t.text}" letter-spacing="-0.01em">${esc(st.value)}</text>`);
    const label = String(st.label).toUpperCase();
    const lines = s.lh ? wrapLabel(label, (cw - inset - 8) * 0.92, s.label, s.ls, 2) : [label];
    const spans = lines.map((l, k) => `<tspan x="${tx}"${k ? ` dy="${s.lh}"` : ''}>${esc(l)}</tspan>`).join('');
    parts.push(`<text x="${tx}" y="${cy + s.ly}" class="mono" font-size="${s.label}" fill="${t.muted}" letter-spacing="${s.ls}em">${spans}</text>`);
    if (r > 0 && c === 0) parts.push(hairline({ x1: x, y1: cy + 0.5, x2: x + width, y2: cy + 0.5, theme }));
  });
  const bottom = y + rows * s.h;
  parts.push(hairline({ x1: x, y1: bottom - 0.5, x2: x + width, y2: bottom - 0.5, theme }));
  return `<g>${parts.join('')}</g>`;
}

const FRAME = {
  desktop: { bar: 48, dot: 5, url: 17, pill: 32, r: 14 },
  mobile: { bar: 56, dot: 6.5, url: 18, pill: 34, r: 18 },
};

/**
 * Browser window with a quiet title bar (three dots, centered URL pill) and an image cropped to fill
 * the page area (top-anchored). x, y = top-left px; width, height = outer size px; imageDataUri = data: URI
 * (omit for an empty page). variant picks chrome sizes (default desktop).
 */
export function browserFrame({ x, y, width, height, url = '', imageDataUri, theme, variant = 'desktop' }) {
  const t = tokens(theme);
  const m = FRAME[variant];
  const id = uid('bf');
  const r = m.r;
  const top = y + m.bar;
  const urlW = measure(url, { size: m.url, font: 'mono' });
  const maxPw = Math.round(width - 2 * (m.bar / 2 + m.dot * 7.2 + 16));
  const pw = Math.min(maxPw, Math.max(Math.round(width * 0.3), urlW + m.pill * 2));
  const px = x + (width - pw) / 2;
  const fits = urlW + m.pill <= pw; // too long: left-align and let the pill clip the end, like a real address bar
  const urlX = fits ? n(x + width / 2) : n(px + m.pill / 2);
  const dots = [0, 1, 2]
    .map((i) => `<circle cx="${n(x + m.bar / 2 + i * m.dot * 3.6)}" cy="${n(y + m.bar / 2)}" r="${m.dot}" fill="${t.faint}"/>`)
    .join('');
  const clipD = `M${x} ${top}H${x + width}V${y + height - r}A${r} ${r} 0 0 1 ${x + width - r} ${y + height}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + height - r}Z`;
  const page = imageDataUri
    ? `<image href="${imageDataUri}" x="${x}" y="${top}" width="${width}" height="${height - m.bar}" preserveAspectRatio="xMidYMin slice" clip-path="url(#${id}p)"/>`
    : `<path d="${clipD}" fill="${t.surface}"/>`;
  return `<g><defs><clipPath id="${id}p"><path d="${clipD}"/></clipPath><clipPath id="${id}u"><rect x="${n(px)}" y="${n(y + (m.bar - m.pill) / 2)}" width="${pw}" height="${m.pill}" rx="${m.pill / 2}"/></clipPath></defs>
<rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${width - 1}" height="${height - 1}" rx="${r}" fill="${t.surface}"/>
${dots}
<rect x="${n(px)}" y="${n(y + (m.bar - m.pill) / 2)}" width="${pw}" height="${m.pill}" rx="${m.pill / 2}" fill="${t.bg}" stroke="${t.lineSoft}"/>
<text x="${urlX}" y="${n(y + m.bar / 2 + m.url * 0.35)}" class="mono" font-size="${m.url}" fill="${t.muted}" text-anchor="${fits ? 'middle' : 'start'}" clip-path="url(#${id}u)">${esc(url)}</text>
${page}
<line x1="${x}" y1="${top + 0.5}" x2="${x + width}" y2="${top + 0.5}" stroke="${t.lineSoft}"/>
<rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${width - 1}" height="${height - 1}" rx="${r}" fill="none" stroke="${t.line}"/></g>`;
}

/**
 * Phone body with a thin bezel, a camera island and an image cropped to fill the screen (top-anchored).
 * x, y = top-left px; width, height = outer size px (a 9:19.5 ratio looks right); imageDataUri = data: URI.
 */
export function phoneFrame({ x, y, width, height, imageDataUri, theme }) {
  const t = tokens(theme);
  const id = uid('pf');
  const r = Math.round(width * 0.15);
  const b = Math.max(6, Math.round(width * 0.035));
  const sx = x + b;
  const sy = y + b;
  const sw = width - b * 2;
  const sh = height - b * 2;
  const sr = Math.max(4, r - b);
  const iw = Math.round(width * 0.28);
  const ih = Math.max(8, Math.round(width * 0.075));
  const screen = imageDataUri
    ? `<image href="${imageDataUri}" x="${sx}" y="${sy}" width="${sw}" height="${sh}" preserveAspectRatio="xMidYMin slice" clip-path="url(#${id})"/>`
    : `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="${sr}" fill="${t.surface}"/>`;
  return `<g><defs><clipPath id="${id}"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="${sr}"/></clipPath></defs>
<rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${width - 1}" height="${height - 1}" rx="${r}" fill="${t.surfaceStrong}" stroke="${t.line}"/>
${screen}
<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="${sr}" fill="none" stroke="${t.lineSoft}"/>
<rect x="${n(x + (width - iw) / 2)}" y="${n(sy + width * 0.035)}" width="${iw}" height="${ih}" rx="${n(ih / 2)}" fill="${PALETTE.ink}"/></g>`;
}
