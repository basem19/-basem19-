// Toolbox panel: three calm columns of tools (interfaces, systems, shipping),
// each a mono caps title, one plain caption and a wrap of quiet glyph chips.
import { panel, tokens, kicker, heading, text, hairline, chip, measure, esc, LAYOUT, GRID } from '../theme.mjs';
import { glyph } from '../lib/icons.mjs';

const KICKER = 'Toolbox';
const HEADING = 'What I reach for';

// icon: a key of ICONS in lib/icons.mjs (Simple Icons slug, or a custom mark for tools without one).
const COLUMNS = [
  {
    title: 'Interfaces',
    caption: 'Product UI that feels obvious, in both directions.',
    tools: [
      ['Next.js', 'nextdotjs'],
      ['React', 'react'],
      ['TypeScript', 'typescript'],
      ['Tailwind CSS', 'tailwindcss'],
      ['Redux Toolkit', 'redux'],
      ['Zustand', 'zustand'],
      ['TanStack Query', 'reactquery'],
      ['React Hook Form', 'reacthookform'],
      ['Framer Motion', 'framer'],
      ['Arabic RTL', 'rtl'],
    ],
  },
  {
    title: 'Systems',
    caption: 'The APIs and data behind the screens.',
    tools: [
      ['Node.js', 'nodedotjs'],
      ['Fastify', 'fastify'],
      ['Prisma', 'prisma'],
      ['PostgreSQL', 'postgresql'],
      ['Redis', 'redis'],
      ['Cloudflare R2', 'cloudflare'],
      ['SignalR', 'signalr'],
      ['Firebase', 'firebase'],
    ],
  },
  {
    title: 'Shipping',
    caption: 'Tested, observed, and safe to deploy.',
    tools: [
      ['Vitest', 'vitest'],
      ['Playwright', 'playwright'],
      ['Docker', 'docker'],
      ['GitHub Actions', 'githubactions'],
      ['Nginx', 'nginx'],
      ['Sentry', 'sentry'],
      ['Linux', 'linux'],
      ['Git', 'git'],
    ],
  },
];

const DESC = [
  `${KICKER}. ${HEADING}.`,
  ...COLUMNS.map((c) => `${c.title}: ${c.caption} ${c.tools.map(([label]) => label).join(', ')}.`),
].join(' ');

// Layout per variant, all in card px. Baselines for text, tops for boxes. Type sizes follow the design
// system minimums (LAYOUT body / label), so the panel tracks theme.mjs when those change.
// Desktop: three columns side by side; their widths are not fixed but chosen by balance() so every column
// wraps to the same number of chip rows (the interfaces column, with the most tools, comes out wider).
// Mobile: the columns stack at full content width.
const L = {
  desktop: {
    kicker: { y: 80 },
    heading: { y: 144, size: 48 },
    first: 200, // top of the first column rule
    rule: 32, // accent segment on each column rule
    title: { min: 14 },
    caption: { min: 22, lh: 1.4 },
    chips: { min: 15, gap: 24, gapX: 8, gapY: 8 },
    gutters: [48, 40, 56], // preferred first
    minCol: 240,
    bottom: 64,
  },
  mobile: {
    kicker: { y: 72 },
    heading: { y: 152, size: 56 },
    first: 208,
    rule: 40,
    title: { min: 20 },
    caption: { min: 26, lh: 1.4 },
    chips: { min: 22, gap: 24, gapX: 8, gapY: 8 },
    stackGap: 64, // space between a column's last chip row and the next column's rule
    bottom: 56,
  },
};

const ICON_SCALE = 0.92; // glyphs a touch smaller than the label size, so they sit level with the text
const up = (v) => Math.ceil(v / GRID) * GRID;

/** Greedy word wrap with the design system's 20% spare room per line. */
function greedy(words, width, size) {
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, { size }) * 1.2 > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Balanced wrap: the fewest lines greedy needs, at the narrowest width that keeps that count (no lone last word). */
function wrap(str, width, size) {
  const words = str.split(' ');
  const count = greedy(words, width, size).length;
  let w = width;
  while (w > GRID && greedy(words, w - GRID, size).length === count) w -= GRID;
  return greedy(words, w, size);
}

/** Chip widths for one column's tools at a chip size (theme-independent). */
function chipWidths(tools, size) {
  return tools.map(([label]) => chip({ x: 0, y: 0, label, theme: 'dark', icon: 'dot', size }).width);
}

/** Greedy rows for chip widths inside `width`: arrays of item indices. */
function rows(widths, width, gapX) {
  const out = [[]];
  let cx = 0;
  widths.forEach((w, i) => {
    if (cx > 0 && cx + w > width) {
      out.push([]);
      cx = 0;
    }
    out[out.length - 1].push(i);
    cx += w + gapX;
  });
  return out;
}

/**
 * Desktop column widths and gutter: every column ends on the same chip row if any split allows it, then the
 * fewest rows, then no lone chip on a last row, then the preferred gutter, then the most even widths.
 * Widths are multiples of the grid and sum, with two gutters, to the content width.
 */
function balance(cols, content, c) {
  let best = null;
  c.gutters.forEach((g, gi) => {
    const room = content - 2 * g;
    for (let w1 = c.minCol; w1 <= room - 2 * c.minCol; w1 += GRID) {
      for (let w2 = c.minCol; w2 <= room - w1 - c.minCol; w2 += GRID) {
        const ws = [w1, w2, room - w1 - w2];
        if (cols.some((wid, i) => Math.max(...wid) > ws[i])) continue;
        const rs = cols.map((wid, i) => rows(wid, ws[i], c.chips.gapX));
        const counts = rs.map((r) => r.length);
        const lone = rs.filter((r) => r.length > 1 && r[r.length - 1].length === 1).length;
        const score =
          (Math.max(...counts) - Math.min(...counts)) * 1e7 +
          Math.max(...counts) * 1e6 +
          lone * 1e5 +
          gi * 1e4 +
          (Math.max(...ws) - Math.min(...ws));
        if (!best || score < best.score) best = { score, widths: ws, gutter: g };
      }
    }
  });
  if (!best) throw new Error('toolbox: no column split fits the chips');
  return best;
}

/** Chips for one column, wrapped into rows inside `width`. Returns { items: [{ svg }], height }. */
function chipFlow({ x, y, width, tools, theme, size, s }) {
  const flow = rows(chipWidths(tools, size), width, s.gapX);
  const items = [];
  let h = 0;
  flow.forEach((row, r) => {
    let cx = x;
    row.forEach((i) => {
      const [label, icon] = tools[i];
      const c = chip({ x: cx, y: y + r * (h + s.gapY), label, theme, icon: glyph(icon, size, ICON_SCALE), size });
      if (c.width > width) throw new Error(`toolbox: chip "${label}" (${c.width}px) is wider than its column (${width}px)`);
      h = c.height;
      items.push(c);
      cx += c.width + s.gapX;
    });
  });
  return { items, height: flow.length * h + (flow.length - 1) * s.gapY };
}

/** Toolbox panel for one theme and variant. */
export default function render({ theme, variant }) {
  const t = tokens(theme);
  const c = L[variant];
  const { pad, content, body, label } = LAYOUT[variant];
  const stacked = variant === 'mobile';

  const size = {
    kicker: label,
    title: Math.max(c.title.min, label),
    caption: Math.max(c.caption.min, body),
    chip: Math.max(c.chips.min, label),
  };
  const titleDy = up(size.title * 2.6);
  const captionDy = titleDy + up(size.caption * 1.6);

  const layout = stacked
    ? { widths: COLUMNS.map(() => content), gutter: 0 }
    : balance(COLUMNS.map((col) => chipWidths(col.tools, size.chip)), content, c);

  const captions = COLUMNS.map((col, i) => wrap(col.caption, layout.widths[i], size.caption));
  const capLh = Math.round(size.caption * c.caption.lh);
  // Chip block top, from the column rule, for a caption of `lines` lines (snapped to the grid).
  const chipsDy = (lines) => up(captionDy + (lines - 1) * capLh + size.caption * 0.3 + c.chips.gap);
  // Side by side, every column reserves the tallest caption so all chip blocks start on the same line.
  const sharedDy = chipsDy(Math.max(...captions.map((l) => l.length)));

  const parts = [
    kicker({ x: pad, y: c.kicker.y, text: KICKER, theme, size: size.kicker, cls: 'rise d1' }),
    `<g class="rise d2">${heading({ x: pad, y: c.heading.y, text: HEADING, size: c.heading.size, theme })}</g>`,
  ];
  const delays = [];
  let order = 0;
  let x = pad;
  let y = c.first;
  let bottom = 0;

  COLUMNS.forEach((col, i) => {
    const w = layout.widths[i];
    const head = [
      hairline({ x1: x, y1: y + 0.5, x2: x + w, y2: y + 0.5, theme }),
      `<rect x="${x}" y="${y}" width="${c.rule}" height="1" fill="${t.accent}"/>`,
      `<text x="${x}" y="${y + titleDy}" class="mono caps" font-size="${size.title}" font-weight="600" fill="${t.text}">${esc(col.title.toUpperCase())}</text>`,
      `<text x="${x + w}" y="${y + titleDy}" class="mono" font-size="${size.title}" fill="${t.muted}" text-anchor="end" letter-spacing=".08em">${String(i + 1).padStart(2, '0')}</text>`,
      text({ x, y: y + captionDy, lines: captions[i], size: size.caption, theme, lineHeight: capLh / size.caption }),
    ];
    parts.push(`<g class="rise d${3 + i}">${head.join('')}</g>`);

    const dy = stacked ? chipsDy(captions[i].length) : sharedDy;
    const flow = chipFlow({ x, y: y + dy, width: w, tools: col.tools, theme, size: size.chip, s: c.chips });
    flow.items.forEach((item, k) => {
      // Soft staggered fade: columns start one after another, chips follow in reading order.
      const delay = Math.round((0.5 + i * 0.18 + k * 0.07) * 100) / 100;
      const cls = `tb${order}`;
      delays.push(`.${cls}{animation-delay:${delay}s}`);
      parts.push(`<g class="fade ${cls}">${item.svg}</g>`);
      order += 1;
    });
    const end = y + dy + flow.height;
    bottom = Math.max(bottom, end);
    if (stacked) y = end + c.stackGap;
    else x += w + layout.gutter;
  });

  return {
    name: 'toolbox',
    svg: panel({
      theme,
      variant,
      height: bottom + c.bottom,
      title: KICKER,
      desc: DESC,
      body: parts.join('\n'),
      extraCss: delays.join(''),
    }),
  };
}
