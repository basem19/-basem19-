// Activity panel: the last 12 months of contributions as big numbers and a year heatmap.
//
// Usage: node scripts/activity/build.mjs <outDir>
// Env:   GITHUB_TOKEN (required), GH_USER (default basem19). Node >= 20, no dependencies.
//
// Not a section of scripts/panels (it needs the network); it reads the GitHub GraphQL contribution
// calendar, then renders activity-{dark,light}.svg and activity-{dark,light}-mobile.svg with the
// shared design system. Run daily by .github/workflows/profile.yml, which publishes to the output branch.
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  THEMES,
  VARIANTS,
  LAYOUT,
  PALETTE,
  tokens,
  esc,
  panel,
  kicker,
  text,
  hairline,
  statStrip,
  statStripHeight,
  measure,
  mix,
} from '../panels/theme.mjs';

const MAX_BYTES = 120 * 1024;
const MOBILE_WEEKS = 26;
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const P = PALETTE;
const BRONZE = tokens('light').accent;

/**
 * Five-step heatmap ramps (empty cell first). The snake in .github/workflows/profile.yml uses the
 * same colours: update both together.
 */
export const RAMPS = Object.freeze({
  dark: [mix(P.ink, P.navy, 0.62), mix(P.navy, P.slate, 0.75), mix(P.slate, P.champagne, 0.38), mix(P.slate, P.champagne, 0.7), P.champagne],
  light: [mix(P.cream, P.champagne, 0.5), mix(P.champagne, BRONZE, 0.12), mix(P.champagne, BRONZE, 0.42), mix(P.champagne, BRONZE, 0.74), mix(BRONZE, P.ink, 0.22)],
});

const n = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));
const fmt = (v) => v.toLocaleString('en-US');
const days = (v) => `${v} ${v === 1 ? 'day' : 'days'}`;

// ---------------------------------------------------------------- data

const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount weekday contributionLevel } }
      }
    }
  }
}`;

/** Contribution calendar for the last 12 months, plus restrictedContributionsCount (private work shown as counts). Throws on any API problem (the token is never printed). */
export async function fetchCalendar(login, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-activity-panel',
    },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 300)}`);
  let json;
  try {
    json = JSON.parse(body);
  } catch {
    throw new Error(`GitHub GraphQL returned non-JSON: ${body.slice(0, 300)}`);
  }
  if (json.errors?.length) throw new Error(`GitHub GraphQL errors: ${json.errors.map((e) => e.message).join('; ')}`);
  const coll = json.data?.user?.contributionsCollection;
  const cal = coll?.contributionCalendar;
  if (!cal) throw new Error(`GitHub GraphQL: no contribution calendar for user "${login}"`);
  if (!Array.isArray(cal.weeks) || cal.weeks.length < MOBILE_WEEKS) throw new Error(`GitHub GraphQL: expected about 53 weeks, got ${cal.weeks?.length}`);
  const restricted = coll.restrictedContributionsCount;
  if (!Number.isInteger(restricted)) throw new Error('GitHub GraphQL: restrictedContributionsCount missing');
  return { ...cal, restrictedContributionsCount: restricted };
}

/** Level 0-4 per day: GitHub's own quartile when present (same as the snake), else a quartile of the max. */
function levelOf(day, max) {
  if (day.contributionLevel in LEVELS) return LEVELS[day.contributionLevel];
  if (!day.contributionCount) return 0;
  return Math.min(4, Math.ceil((day.contributionCount / max) * 4));
}

/** Figures for the panel from a contribution calendar. */
export function computeStats(cal) {
  const all = cal.weeks.flatMap((w) => w.contributionDays).sort((a, b) => a.date.localeCompare(b.date));
  const sum = all.reduce((s, d) => s + d.contributionCount, 0);

  let longest = 0;
  let run = 0;
  for (const d of all) {
    run = d.contributionCount > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // Today without contributions yet does not break the streak; start from yesterday then.
  let current = 0;
  let i = all.length - 1;
  if (i >= 0 && all[i].contributionCount === 0) i -= 1;
  for (; i >= 0 && all[i].contributionCount > 0; i -= 1) current += 1;

  const byWeekday = Array(7).fill(0);
  const byMonth = new Map();
  for (const d of all) {
    byWeekday[d.weekday] += d.contributionCount;
    const m = d.date.slice(0, 7);
    byMonth.set(m, (byMonth.get(m) || 0) + d.contributionCount);
  }
  const busiest = byWeekday.indexOf(Math.max(...byWeekday));
  let bestMonth = null;
  for (const [m, c] of byMonth) if (!bestMonth || c > bestMonth.count) bestMonth = { month: m, count: c };
  const [by, bm] = bestMonth.month.split('-').map(Number);

  const stats = {
    total: cal.totalContributions,
    restricted: cal.restrictedContributionsCount ?? 0,
    sumOfDays: sum,
    longestStreak: longest,
    currentStreak: current,
    activeDays: all.filter((d) => d.contributionCount > 0).length,
    perActiveDay: 0,
    busiestWeekday: WEEKDAYS[busiest],
    bestMonth: `${MONTHS[bm - 1]} ${by}`,
    bestMonthCount: bestMonth.count,
    firstDate: all[0].date,
    lastDate: all.at(-1).date,
  };
  // Stable figure for the strip (a current streak can read "0 days" on a quiet day).
  stats.perActiveDay = stats.activeDays ? Math.round(stats.total / stats.activeDays) : 0;
  return stats;
}

// ---------------------------------------------------------------- render

// Layout per variant, in card px (baselines for text, tops for boxes).
const L = {
  desktop: {
    kicker: { y: 80, size: 18 },
    head: { y: 160, num: 72, word: 44 },
    deck: { size: 24 },
    strip: 200,
    monthGap: 56, // strip bottom -> month label baseline
    month: 18,
    cellsGap: 16, // month baseline -> first cell row
    gap: 4,
    weekdays: { size: 18, col: 56 },
    footGap: 48,
    foot: 18,
    bottom: 40,
  },
  mobile: {
    kicker: { y: 72, size: 20 },
    head: { y: 160, num: 88, word: 40 },
    deck: { size: 26 },
    strip: 248,
    monthGap: 56,
    month: 20,
    cellsGap: 16,
    gap: 5,
    weekdays: null,
    footGap: 48,
    foot: 20,
    bottom: 40,
  },
};

/** Month label per column: at the first week whose top day is in days 1-7, skipped when it would crowd. */
function monthLabels(weeks, x0, pitch, right, size) {
  const labels = [];
  const w = measure('Mmm', { size, font: 'mono' });
  weeks.forEach((wk, c) => {
    const top = wk.contributionDays[0];
    const [, m, d] = top.date.split('-').map(Number);
    if (d > 7) return;
    labels.push({ c, text: MONTHS[m - 1].slice(0, 3) });
  });
  // The leading partial month gets a label too when there is room before the next one.
  const first = weeks[0].contributionDays[0];
  if (!labels.length || labels[0].c >= 3) {
    if (Number(first.date.slice(8, 10)) > 7) labels.unshift({ c: 0, text: MONTHS[Number(first.date.slice(5, 7)) - 1].slice(0, 3) });
  }
  const out = [];
  let lastEnd = -Infinity;
  for (const l of labels) {
    const x = x0 + l.c * pitch;
    if (x < lastEnd + 8 || x + w > right) continue;
    out.push({ x, text: l.text });
    lastEnd = x + w;
  }
  return out;
}

function heatmap({ weeks, theme, variant, x0, y0, width }) {
  const t = tokens(theme);
  const c = L[variant];
  const ramp = RAMPS[theme];
  const max = Math.max(1, ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));
  const gap = c.gap;
  const pitch = (width + gap) / weeks.length;
  const cell = pitch - gap;
  const rx = n(Math.max(2, cell * 0.24));
  const monthY = y0;
  const top = monthY + c.cellsGap;
  const height = 7 * pitch - gap;
  const right = x0 + width;
  const parts = [];

  for (const m of monthLabels(weeks, x0, pitch, right, c.month)) {
    parts.push(`<text x="${n(m.x)}" y="${monthY}" class="mono" font-size="${c.month}" fill="${t.muted}">${esc(m.text)}</text>`);
  }
  if (c.weekdays) {
    const s = c.weekdays.size;
    [
      [1, 'Mon'],
      [3, 'Wed'],
      [5, 'Fri'],
    ].forEach(([row, label]) => {
      const y = top + row * pitch + cell / 2 + s * 0.35;
      parts.push(`<text x="${x0 - c.weekdays.col}" y="${n(y)}" class="mono" font-size="${s}" fill="${t.muted}">${label}</text>`);
    });
  }

  // One group per week so the cells fade in column by column.
  const cols = weeks.map((wk, ci) => {
    const x = n(x0 + ci * pitch);
    const rects = wk.contributionDays
      .map((d) => {
        const lv = levelOf(d, max);
        return `<rect x="${x}" y="${n(top + d.weekday * pitch)}" width="${n(cell)}" height="${n(cell)}" rx="${rx}" fill="${ramp[lv]}"/>`;
      })
      .join('');
    return `<g class="a-wk" style="animation-delay:${n(0.5 + ci * (variant === 'mobile' ? 0.045 : 0.024))}s">${rects}</g>`;
  });
  parts.push(`<g>${cols.join('')}</g>`);

  // "Today" ring on the latest day.
  const lastWeek = weeks.at(-1).contributionDays;
  const today = lastWeek.at(-1);
  const ring = n(Math.max(2, cell * 0.16));
  parts.push(
    `<rect class="fade d8" x="${n(x0 + (weeks.length - 1) * pitch - ring)}" y="${n(top + today.weekday * pitch - ring)}" width="${n(cell + ring * 2)}" height="${n(cell + ring * 2)}" rx="${n(Number(rx) + ring)}" fill="none" stroke="${t.accent}" stroke-width="1.5"/>`,
  );

  // A soft sheen passes over the grid now and then; at rest it sits outside the clip, so the static state is clean.
  const sheenW = Math.round(width * 0.18);
  const travel = Math.round(width + sheenW * 2);
  const sheenColor = theme === 'dark' ? P.champagne : '#FFFFFF';
  const sheenOp = theme === 'dark' ? 0.2 : 0.55;
  const defs = `<defs><clipPath id="a-clip"><rect x="${x0}" y="${n(top)}" width="${n(width)}" height="${n(height)}" rx="${rx}"/></clipPath>
<linearGradient id="a-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${sheenColor}" stop-opacity="0"/><stop offset="0.5" stop-color="${sheenColor}" stop-opacity="${sheenOp}"/><stop offset="1" stop-color="${sheenColor}" stop-opacity="0"/></linearGradient></defs>`;
  parts.push(
    `${defs}<g clip-path="url(#a-clip)"><g transform="translate(${n(x0 - sheenW * 1.5)} 0) skewX(-14)"><rect class="a-sheen" x="0" y="${n(top - 20)}" width="${sheenW}" height="${n(height + 40)}" fill="url(#a-sheen)"/></g></g>`,
  );

  const css = [
    `.a-wk{animation:a-in .9s cubic-bezier(.16,1,.3,1) both}`,
    `@keyframes a-in{from{opacity:0}to{opacity:1}}`,
    `.a-sheen{animation:a-sheen 11s cubic-bezier(.45,0,.25,1) 3s infinite}`,
    `@keyframes a-sheen{0%{transform:translateX(0)}38%,100%{transform:translateX(${travel}px)}}`,
  ].join('\n');

  return { svg: parts.join('\n'), css, bottom: top + height, cell, gap };
}

function legend({ theme, xRight, y, size, cell, gap }) {
  const t = tokens(theme);
  const ramp = RAMPS[theme];
  const word = (s) => measure(s, { size, font: 'mono' });
  const sw = Math.round(cell);
  const cellsW = ramp.length * sw + (ramp.length - 1) * gap;
  const moreX = xRight - word('more');
  const cellsX = moreX - 10 - cellsW;
  const lessX = cellsX - 10;
  const cy = y - size * 0.35;
  const rects = ramp
    .map((col, i) => `<rect x="${n(cellsX + i * (sw + gap))}" y="${n(cy - sw / 2)}" width="${sw}" height="${sw}" rx="${n(Math.max(2, sw * 0.24))}" fill="${col}"/>`)
    .join('');
  return `<g><text x="${n(lessX)}" y="${y}" class="mono" font-size="${size}" fill="${t.muted}" text-anchor="end">less</text>${rects}<text x="${n(moreX)}" y="${y}" class="mono" font-size="${size}" fill="${t.muted}">more</text></g>`;
}

/** Activity panel SVG for one theme and variant. */
export function render({ stats, weeks, theme, variant, updated }) {
  const t = tokens(theme);
  const c = L[variant];
  const lay = LAYOUT[variant];
  const x = lay.pad;
  const content = lay.content;
  const mobile = variant === 'mobile';
  const shown = mobile ? weeks.slice(-MOBILE_WEEKS) : weeks;
  const parts = [];

  parts.push(kicker({ x, y: c.kicker.y, text: 'Activity · last 12 months', theme, size: c.kicker.size, cls: 'rise d1' }));

  // Headline: the total in large serif, "contributions" in italic beside it when it fits, else on the deck line.
  const num = fmt(stats.total);
  const deckTail = `Best month · ${stats.bestMonth}`;
  const numW = measure(num, { size: c.head.num, font: 'serif' });
  const wordW = measure(' contributions', { size: c.head.word, font: 'serif' });
  const deckW = measure(deckTail, { size: c.deck.size });
  const inline = numW + wordW + (mobile ? 0 : deckW + 64) <= content * 0.85;
  const head = inline
    ? `<text x="${x}" y="${c.head.y}" class="serif" font-size="${c.head.num}" fill="${t.text}" letter-spacing="-0.015em">${esc(num)}<tspan class="it" font-size="${c.head.word}" fill="${t.muted}" letter-spacing="0"> contributions</tspan></text>`
    : `<text x="${x}" y="${c.head.y}" class="serif" font-size="${c.head.num}" fill="${t.text}" letter-spacing="-0.015em">${esc(num)}</text>`;
  parts.push(`<g class="rise d2">${head}</g>`);

  let stripY = c.strip;
  if (mobile) {
    const deck = inline ? deckTail : `contributions · best month ${stats.bestMonth}`;
    parts.push(`<g class="rise d3">${text({ x, y: c.head.y + 48, lines: deck, size: c.deck.size, theme, tone: 'muted' })}</g>`);
  } else {
    parts.push(`<g class="rise d3">${text({ x: x + content, y: c.head.y, lines: deckTail, size: c.deck.size, theme, tone: 'muted', anchor: 'end' })}</g>`);
  }

  const figures = [
    // The longest label goes first: the first cell has no inset, so it has the most room on desktop and mobile.
    { value: fmt(stats.perActiveDay), label: 'Avg per active day' },
    { value: fmt(stats.activeDays), label: 'Active days' },
    { value: days(stats.longestStreak), label: 'Longest streak' },
    { value: stats.busiestWeekday, label: 'Busiest day' },
  ];
  parts.push(`<g class="rise d4">${statStrip({ x, y: stripY, width: content, stats: figures, theme, variant })}</g>`);
  const stripBottom = stripY + statStripHeight({ count: figures.length, variant });

  const gridX = c.weekdays ? x + c.weekdays.col : x;
  // Leave a few px on the right so the ring around today stays inside the content edge.
  const gridW = (c.weekdays ? content - c.weekdays.col : content) - 4;
  const hm = heatmap({ weeks: shown, theme, variant, x0: gridX, y0: stripBottom + c.monthGap, width: gridW });
  parts.push(`<g class="fade d5">${hm.svg.replace(/<defs>[\s\S]*?<\/defs>/, '')}</g>`);
  const hmDefs = hm.svg.match(/<defs>[\s\S]*?<\/defs>/)[0];

  // Footer: note and legend. Desktop shares one row; mobile stacks the legend above the note.
  // The calendar counts private work only when the owner shares it; say so only when there is some.
  const note = stats.restricted > 0 ? `Updated ${updated} · includes private work` : `Updated ${updated}`;
  let y = hm.bottom + c.footGap;
  const lg = legend({ theme, xRight: x + content, y, size: c.foot, cell: Math.min(hm.cell, mobile ? 22 : 16), gap: hm.gap - 1 });
  if (mobile) {
    parts.push(`<g class="fade d6"><text x="${x}" y="${y}" class="mono" font-size="${c.foot}" fill="${t.muted}">last ${MOBILE_WEEKS} weeks</text>${lg}</g>`);
    y += 32;
    parts.push(hairline({ x1: x, y1: y + 0.5, x2: x + content, y2: y + 0.5, theme }));
    y += 48;
    parts.push(`<g class="fade d7"><text x="${x}" y="${y}" class="mono" font-size="${c.foot}" fill="${t.muted}">${esc(note)}</text></g>`);
  } else {
    parts.push(`<g class="fade d6"><text x="${x}" y="${y}" class="mono" font-size="${c.foot}" fill="${t.muted}">${esc(note)}</text>${lg}</g>`);
  }
  const height = Math.ceil((y + c.bottom) / 8) * 8;

  const desc =
    `${fmt(stats.total)} contributions in the last 12 months. Longest streak ${days(stats.longestStreak)}, ` +
    `${fmt(stats.activeDays)} active days, about ${fmt(stats.perActiveDay)} contributions per active day, busiest on ${stats.busiestWeekday}s, ` +
    `best month ${stats.bestMonth}.${stats.restricted > 0 ? ' Includes private work.' : ''} Updated ${updated}.`;

  return panel({
    theme,
    variant,
    height,
    title: 'Activity',
    desc,
    body: `${hmDefs}\n${parts.join('\n')}`,
    extraCss: hm.css,
  });
}

/** Reject markup GitHub would strip or block (same rules as scripts/panels/build.mjs), plus the size cap. */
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
  const bytes = Buffer.byteLength(svg, 'utf8');
  if (bytes > MAX_BYTES) problems.push(`${bytes} bytes, over ${MAX_BYTES}`);
  if (problems.length) throw new Error(`${file}: ${problems.join('; ')}`);
  return bytes;
}

async function main() {
  const outArg = process.argv[2];
  if (!outArg) throw new Error('usage: node scripts/activity/build.mjs <outDir>');
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is not set');
  const login = process.env.GH_USER || 'basem19';

  const cal = await fetchCalendar(login, token);
  const stats = computeStats(cal);
  if (stats.sumOfDays !== stats.total) {
    console.warn(`note: totalContributions ${stats.total} differs from the sum of days ${stats.sumOfDays}`);
  }
  console.log(`user ${login}, ${stats.firstDate} .. ${stats.lastDate}`);
  // Logged in CI too, so a workflow run can be compared with a local run.
  const rows = [
    ['total contributions', stats.total],
    ['sum of days', stats.sumOfDays],
    ['private (restricted)', stats.restricted],
    ['longest streak', days(stats.longestStreak)],
    ['current streak', days(stats.currentStreak)],
    ['avg per active day', stats.perActiveDay],
    ['active days', stats.activeDays],
    ['busiest weekday', stats.busiestWeekday],
    ['best month', `${stats.bestMonth} (${stats.bestMonthCount})`],
  ];
  console.log(rows.map(([k, v]) => `${(k + ':').padEnd(22)} ${v}`).join('\n'));

  const outDir = resolve(outArg);
  await mkdir(outDir, { recursive: true });
  const updated = new Date().toISOString().slice(0, 10);
  for (const theme of THEMES) {
    for (const variant of VARIANTS) {
      const file = `activity-${theme}${variant === 'mobile' ? '-mobile' : ''}.svg`;
      const svg = render({ stats, weeks: cal.weeks, theme, variant, updated });
      const bytes = check(file, svg);
      await writeFile(join(outDir, file), svg, 'utf8');
      console.log(`${file.padEnd(28)} ${String(bytes).padStart(7)} bytes  (${(bytes / 1024).toFixed(1)} KB)`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`activity: ${err.message}`);
    process.exitCode = 1; // not process.exit(): lets open fetch handles close cleanly
  });
}
