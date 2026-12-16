// Hero panel: name, role, one statement, a typing line, and a quiet
// left-to-right / right-to-left "direction" card as the visual motif.
import { panel, tokens, kicker, heading, text, hairline, esc } from '../theme.mjs';

const NAME = 'Basem Saeed';
const ROLE = 'Full-Stack Developer · Front-End focused';
const STATEMENT = ['I build calm, fast interfaces —', 'and the systems that keep them honest.'];
const TYPING = [
  'I design interfaces that feel obvious.',
  'I build systems that survive bad days.',
  'I ship to production without holding my breath.',
];
const STACK = 'Next.js · React · TypeScript · Node.js';
const DESC =
  'Basem Saeed, Full-Stack Developer, Front-End focused. I build calm, fast interfaces, and the systems that keep them honest.';

// Layout per variant, all in card px. Baselines for text, tops for boxes.
const L = {
  desktop: {
    height: 464,
    pad: 64,
    kicker: { y: 80, size: 14 },
    name: { y: 176, size: 92 },
    role: { y: 224, size: 24 },
    statement: { y: 288, size: 30, lh: 40 },
    motif: { x: 816, y: 64, w: 320, h: 264 },
    divider: 384,
    typing: { y: 430, size: 17, k: 10.2, prompt: 24, cursorW: 2 },
    stack: { size: 13 },
  },
  mobile: {
    height: 816,
    pad: 40,
    kicker: { y: 72, size: 20 },
    name: { y: 160, size: 80 },
    role: { y: 216, size: 26 },
    statement: { y: 280, size: 30, lh: 42 },
    motif: { x: 40, y: 376, w: 640, h: 296 },
    divider: 720,
    typing: { y: 776, size: 22, k: 12.4, prompt: 26, cursorW: 3 },
    stack: null,
  },
};

// Inside the direction card, relative to its top-left.
const M = {
  desktop: { p: 24, label: 13, cellW: 52, cellH: 28, togY: 22, togLabel: 12, divY: 72, word: 56, ar: 54, wordY: 138, bars: [180, 204, 228], barH: 6, edge: [166, 242], lens: [248, 188, 128], indent: 16 },
  mobile: { p: 32, label: 20, cellW: 76, cellH: 40, togY: 24, togLabel: 20, divY: 88, word: 72, ar: 68, wordY: 176, bars: [212, 238, 264], barH: 8, edge: [196, 280], lens: [544, 408, 272], indent: 24 },
};

const T_DIR = 8; // seconds per LTR -> RTL -> LTR cycle
const EASE = 'cubic-bezier(.65,0,.35,1)';
const r2 = (v) => Math.round(v * 100) / 100;

function directionCard(v, theme, box) {
  const t = tokens(theme);
  const m = M[v];
  const { w, h } = box;
  const togX = w - m.p - m.cellW * 2;
  const css = [];
  const flip = (name, from, to) =>
    css.push(`@keyframes ${name}{0%,42%{${from}}50%,92%{${to}}100%{${from}}}`);

  // Words: "Hello" sits left with the caret after it; the Arabic word sits right with the caret on its left.
  flip('h-ltr', 'opacity:1;transform:translateX(0)', 'opacity:0;transform:translateX(-10px)');
  flip('h-rtl', 'opacity:0;transform:translateX(10px)', 'opacity:1;transform:translateX(0)');
  css.push(`.h-ltr{animation:h-ltr ${T_DIR}s ${EASE} infinite}`);
  css.push(`.h-rtl{opacity:0;animation:h-rtl ${T_DIR}s ${EASE} infinite}`);

  // Text lines and the alignment edge slide to the other side, slightly staggered.
  const barsSvg = [];
  m.lens.forEach((len, i) => {
    const x0 = m.p + m.indent;
    const dx = r2(w - m.p - m.indent - len - x0);
    flip(`h-b${i}`, 'transform:translateX(0)', `transform:translateX(${dx}px)`);
    css.push(`.h-b${i}{animation:h-b${i} ${T_DIR}s ${EASE} infinite ${r2(i * 0.07)}s}`);
    const fill = i === 0 ? t.accentFill : t.faint;
    const op = i === 0 ? (theme === 'dark' ? 0.55 : 0.9) : 1;
    barsSvg.push(
      `<rect class="h-b${i}" x="${x0}" y="${m.bars[i] - m.barH / 2}" width="${len}" height="${m.barH}" rx="${m.barH / 2}" fill="${fill}" fill-opacity="${op}"/>`,
    );
  });
  const edgeDx = r2(w - m.p * 2 - 2);
  flip('h-edge', 'transform:translateX(0)', `transform:translateX(${edgeDx}px)`);
  css.push(`.h-edge{animation:h-edge ${T_DIR}s ${EASE} infinite}`);

  // Segmented toggle: the champagne pill slides from LTR to RTL, labels swap color.
  flip('h-pill', 'transform:translateX(0)', `transform:translateX(${m.cellW}px)`);
  flip('h-on', `fill:${t.onAccent}`, `fill:${t.muted}`);
  flip('h-off', `fill:${t.muted}`, `fill:${t.onAccent}`);
  css.push(`.h-pill{animation:h-pill ${T_DIR}s ${EASE} infinite}`);
  css.push(`.h-on{animation:h-on ${T_DIR}s ${EASE} infinite}`);
  css.push(`.h-off{animation:h-off ${T_DIR}s ${EASE} infinite}`);

  const labelY = m.togY + m.cellH / 2 + m.togLabel * 0.36;
  const caretGap = Math.round(m.word * 0.08);
  const svg = `<g transform="translate(${box.x} ${box.y})"><g class="fade d5">
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="16" fill="${t.surface}" stroke="${t.lineSoft}"/>
<text x="${m.p}" y="${r2(labelY)}" class="mono caps" font-size="${m.label}" fill="${t.muted}">DIRECTION</text>
<rect x="${togX + 0.5}" y="${m.togY + 0.5}" width="${m.cellW * 2 - 1}" height="${m.cellH - 1}" rx="${(m.cellH - 1) / 2}" fill="${t.bg}" stroke="${t.lineSoft}"/>
<g transform="translate(${togX + 3} ${m.togY + 3})"><rect class="h-pill" width="${m.cellW - 6}" height="${m.cellH - 6}" rx="${(m.cellH - 6) / 2}" fill="${t.accentFill}"/></g>
<text x="${togX + m.cellW / 2}" y="${r2(labelY)}" class="mono h-on" font-size="${m.togLabel}" font-weight="600" fill="${t.onAccent}" text-anchor="middle" letter-spacing=".08em">LTR</text>
<text x="${togX + m.cellW * 1.5}" y="${r2(labelY)}" class="mono h-off" font-size="${m.togLabel}" font-weight="600" fill="${t.muted}" text-anchor="middle" letter-spacing=".08em">RTL</text>
<line x1="0" y1="${m.divY + 0.5}" x2="${w}" y2="${m.divY + 0.5}" stroke="${t.lineSoft}"/>
<g class="h-ltr"><text x="${m.p}" y="${m.wordY}" class="serif" font-size="${m.word}" fill="${t.text}" letter-spacing="-0.01em">Hello<tspan dx="${caretGap}" class="sans blinkf" font-weight="300" fill="${t.accent}">|</tspan></text></g>
<g class="h-rtl"><text x="${w - m.p}" y="${m.wordY}" class="serif" font-size="${m.ar}" fill="${t.text}" text-anchor="end"><tspan class="sans blinkf" font-weight="300" font-size="${m.word}" fill="${t.accent}">|</tspan><tspan dx="${caretGap}">${esc('أهلاً')}</tspan></text></g>
<rect class="h-edge" x="${m.p}" y="${m.edge[0]}" width="2" height="${m.edge[1] - m.edge[0]}" rx="1" fill="${t.accent}"/>
${barsSvg.join('\n')}
</g></g>`;
  return { svg, css: css.join('\n') };
}

function typing(v, t, x, y) {
  const s = L[v].typing;
  const T = 15;
  const slot = T / TYPING.length;
  const pct = (sec) => `${r2((sec / T) * 100)}%`;
  const css = [];
  const defs = [];
  const lines = [];
  css.push(`@keyframes h-slot{0%,${pct(slot - 0.01)}{opacity:1}${pct(slot)},100%{opacity:0}}`);
  TYPING.forEach((line, i) => {
    const count = [...line].length;
    const W = r2(count * s.k);
    const tType = count * 0.045;
    const holdEnd = slot - 0.9;
    const eraseEnd = slot - 0.3;
    const delay = i === 0 ? 0 : -(T - i * slot);
    css.push(
      `@keyframes h-t${i}{0%{transform:translateX(-${W}px);animation-timing-function:steps(${count},end)}` +
        `${pct(tType)}{transform:translateX(0);animation-timing-function:linear}` +
        `${pct(holdEnd)}{transform:translateX(0);animation-timing-function:steps(${count},end)}` +
        `${pct(eraseEnd)},100%{transform:translateX(-${W}px)}}`,
    );
    css.push(`.h-t${i}{animation:h-t${i} ${T}s infinite ${delay}s}`);
    css.push(`.h-s${i}{${i ? 'opacity:0;' : ''}animation:h-slot ${T}s infinite ${delay}s}`);
    defs.push(
      `<clipPath id="h-c${i}"><rect class="h-t${i}" x="0" y="${-s.size}" width="${W}" height="${r2(s.size * 1.5)}"/></clipPath>`,
    );
    lines.push(
      `<g class="h-s${i}"><text x="0" y="0" class="mono" font-size="${s.size}" fill="${t.text}" textLength="${W}" lengthAdjust="spacing" clip-path="url(#h-c${i})">${esc(line)}</text>` +
        `<g class="h-t${i}"><rect class="blink" x="${r2(W + 2)}" y="${r2(-s.size * 0.86)}" width="${s.cursorW}" height="${r2(s.size * 1.1)}" fill="${t.accent}"/></g></g>`,
    );
  });
  const svg = `<g class="rise d6"><text x="${x}" y="${y}" class="mono" font-size="${s.size}" fill="${t.accent}">›</text>
<defs>${defs.join('')}</defs>
<g transform="translate(${x + s.prompt} ${y})">${lines.join('')}</g></g>`;
  return { svg, css: css.join('\n') };
}

/** Hero panel for one theme and variant. */
export default function render({ theme, variant }) {
  const t = tokens(theme);
  const c = L[variant];
  const W = variant === 'mobile' ? 720 : 1200;
  const x = c.pad;

  const motif = directionCard(variant, theme, c.motif);
  const type = typing(variant, t, x, c.typing.y);

  const parts = [
    kicker({ x, y: c.kicker.y, text: 'Hello, I’m', theme, size: c.kicker.size, cls: 'rise d1' }),
    `<g class="rise d2">${heading({ x, y: c.name.y, text: NAME, size: c.name.size, theme })}</g>`,
    `<g class="rise d3">${text({ x, y: c.role.y, lines: ROLE, size: c.role.size, theme, tone: 'muted' })}</g>`,
    `<g class="rise d4">${text({ x, y: c.statement.y, lines: STATEMENT, size: c.statement.size, theme, cls: 'serif it', tone: 'text', lineHeight: c.statement.lh / c.statement.size })}</g>`,
    motif.svg,
    hairline({ x1: 0, y1: c.divider + 0.5, x2: W, y2: c.divider + 0.5, theme }),
    type.svg,
  ];
  if (c.stack) {
    parts.push(
      `<text x="${W - c.pad}" y="${c.typing.y}" class="mono caps rise d6" font-size="${c.stack.size}" fill="${t.muted}" text-anchor="end">${esc(STACK.toUpperCase())}</text>`,
    );
  }

  return {
    name: 'hero',
    svg: panel({
      theme,
      variant,
      height: c.height,
      title: NAME,
      desc: DESC,
      body: parts.join('\n'),
      extraCss: `${motif.css}\n${type.css}`,
    }),
  };
}
