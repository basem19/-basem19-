// Toolbox panel: three calm columns of tools (interfaces, systems, shipping),
// each a mono caps title, one plain caption and a wrap of quiet glyph chips.
import { panel, tokens, kicker, heading, text, hairline, chip, measure, esc, LAYOUT, GRID } from '../theme.mjs';
import { glyph } from '../lib/icons.mjs';

const KICKER = 'Toolbox';
const HEADING = 'What I reach for';

// icon: a Simple Icons slug or 'rtl' (see lib/icons.mjs), or 'dot' when there is no glyph.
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
      ['Zustand', 'dot'],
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
      ['SignalR', 'dot'],
      ['Firebase', 'firebase'],
    ],
  },
  {
    title: 'Shipping',
    caption: 'Tested, observed, and safe to deploy.',
    tools: [
      ['Vitest', 'vitest'],
      ['Playwright', 'dot'],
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

// Layout per variant, all in card px. Baselines for text, tops for boxes.
// Desktop: three columns, 400 + 288 + 288 wide with 48px gutters (= 1072, the content width). The interfaces
// column is wider because it holds the most tools; with these widths every column wraps to five chip rows.
// Mobile: the columns stack at full content width.
const L = {
  desktop: {
    widths: [400, 288, 288],
    gutter: 48,
    kicker: { y: 80, size: 14 },
    heading: { y: 144, size: 48 },
    first: 200, // top of the first column rule
    stackGap: 0,
    rule: 32, // accent segment on each column rule
    title: { dy: 40, size: 14 },
    caption: { dy: 80, size: 22, lh: 1.4 },
    chips: { gap: 24, size: 15, gapX: 8, gapY: 8 },
    bottom: 64,
  },
  mobile: {
    widths: [640, 640, 640],
    gutter: null, // stacked
    kicker: { y: 72, size: 20 },
    heading: { y: 152, size: 56 },
    first: 208,
    stackGap: 64, // space between a column's last chip row and the next column's rule
    rule: 40,
    title: { dy: 52, size: 20 },
    caption: { dy: 100, size: 26, lh: 1.4 },
    chips: { gap: 24, size: 22, gapX: 8, gapY: 8 },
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

/** Chips for one column, wrapped into rows inside `width`. Returns { items: [{ svg }], height }. */
function chipFlow({ x, y, width, tools, theme, s }) {
  const items = [];
  let cx = x;
  let cy = y;
  let rowH = 0;
  for (const [label, icon] of tools) {
    const iconSvg = icon === 'dot' ? 'dot' : glyph(icon, s.size, ICON_SCALE);
    let c = chip({ x: cx, y: cy, label, theme, icon: iconSvg, size: s.size });
    if (cx > x && cx + c.width > x + width) {
      cx = x;
      cy += rowH + s.gapY;
      c = chip({ x: cx, y: cy, label, theme, icon: iconSvg, size: s.size });
    }
    if (c.width > width) throw new Error(`toolbox: chip "${label}" (${c.width}px) is wider than its column (${width}px)`);
    items.push(c);
    rowH = c.height;
    cx += c.width + s.gapX;
  }
  return { items, height: cy + rowH - y };
}

/** Toolbox panel for one theme and variant. */
export default function render({ theme, variant }) {
  const t = tokens(theme);
  const c = L[variant];
  const pad = LAYOUT[variant].pad;
  const stacked = c.gutter === null;

  const captions = COLUMNS.map((col, i) => wrap(col.caption, c.widths[i], c.caption.size));
  const capLh = Math.round(c.caption.size * c.caption.lh);
  // Chip block top, from the column rule, for a caption of `lines` lines (snapped to the grid).
  const chipsDy = (lines) => up(c.caption.dy + (lines - 1) * capLh + c.caption.size * 0.3 + c.chips.gap);
  // Side by side, every column reserves the tallest caption so all chip blocks start on the same line.
  const sharedDy = chipsDy(Math.max(...captions.map((l) => l.length)));

  const parts = [
    kicker({ x: pad, y: c.kicker.y, text: KICKER, theme, size: c.kicker.size, cls: 'rise d1' }),
    `<g class="rise d2">${heading({ x: pad, y: c.heading.y, text: HEADING, size: c.heading.size, theme })}</g>`,
  ];
  const delays = [];
  let order = 0;
  let x = pad;
  let y = c.first;
  let bottom = 0;

  COLUMNS.forEach((col, i) => {
    const w = c.widths[i];
    const head = [
      hairline({ x1: x, y1: y + 0.5, x2: x + w, y2: y + 0.5, theme }),
      `<rect x="${x}" y="${y}" width="${c.rule}" height="1" fill="${t.accent}"/>`,
      `<text x="${x}" y="${y + c.title.dy}" class="mono caps" font-size="${c.title.size}" font-weight="600" fill="${t.text}">${esc(col.title.toUpperCase())}</text>`,
      `<text x="${x + w}" y="${y + c.title.dy}" class="mono" font-size="${c.title.size}" fill="${t.muted}" text-anchor="end" letter-spacing=".08em">${String(i + 1).padStart(2, '0')}</text>`,
      text({ x, y: y + c.caption.dy, lines: captions[i], size: c.caption.size, theme, lineHeight: capLh / c.caption.size }),
    ];
    parts.push(`<g class="rise d${3 + i}">${head.join('')}</g>`);

    const dy = stacked ? chipsDy(captions[i].length) : sharedDy;
    const flow = chipFlow({ x, y: y + dy, width: w, tools: col.tools, theme, s: c.chips });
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
    else x += w + c.gutter;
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
