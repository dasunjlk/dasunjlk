import crypto from "node:crypto";

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function shaShort(text, length = 7) {
  return crypto.createHash("sha1").update(String(text)).digest("hex").slice(0, length);
}

export function seededRandom(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function next() {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function truncateText(text, maxChars) {
  const str = String(text ?? "");
  if (str.length <= maxChars) return str;
  if (maxChars <= 3) return str.slice(0, maxChars);
  return `${str.slice(0, maxChars - 3)}...`;
}

export function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(truncateText(word, maxChars));
        current = "";
      }
      if (lines.length === maxLines) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    lines[maxLines - 1] = truncateText(lines[maxLines - 1], maxChars);
  }

  return lines.slice(0, maxLines);
}

export function formatNumber(n) {
  const num = Number(n ?? 0);
  return Number.isFinite(num) ? num.toLocaleString("en-US") : "0";
}

// 5x7 bitmap font (each string is 5 bits wide, 7 rows tall)
const PIXEL_FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
};

export function renderPixelTextMatrix(text, totalCols = 91, totalRows = 9) {
  const upper = String(text ?? "").toUpperCase();
  const columns = [];
  const charMeta = [];

  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    if (ch === " ") {
      // 3 empty columns for space (wider gap than 1-col letter gap)
      for (let s = 0; s < 3; s++) columns.push(new Array(7).fill(0));
      continue;
    }

    const glyph = PIXEL_FONT_5X7[ch] ?? PIXEL_FONT_5X7["-"];
    if (columns.length > 0 && upper[i - 1] !== " ") {
      // 1 column letter gap between adjacent letters
      columns.push(new Array(7).fill(0));
    }

    const startCol = columns.length;
    for (let c = 0; c < 5; c++) {
      const colBits = [];
      for (let r = 0; r < 7; r++) {
        colBits.push(glyph[r][c] === "1" ? 1 : 0);
      }
      columns.push(colBits);
    }
    charMeta.push({ char: ch, startCol, endCol: startCol + 4 });
  }

  const textWidth = columns.length;
  const cols = Math.max(totalCols, textWidth + 2);
  const leftOffset = Math.floor((cols - textWidth) / 2);
  const topOffset = Math.floor((totalRows - 7) / 2);

  const litSet = new Set();
  for (let c = 0; c < textWidth; c++) {
    for (let r = 0; r < 7; r++) {
      if (columns[c][r] === 1) {
        litSet.add(`${leftOffset + c},${topOffset + r}`);
      }
    }
  }

  return { cols, rows: totalRows, litSet, leftOffset, textWidth };
}

/**
 * Generates zero-delay looping CSS keyframes for wave-staggered elements.
 * Base CSS properties on the element represent the finished resting state,
 * so prefers-reduced-motion: reduce and static renderers show the finished card.
 */
export function buildWaveKeyframes({
  prefix,
  count,
  durationSec = 12,
  buildStartPct = 3,
  buildSpanPct = 18,
  popDurationPct = 4.5,
  clearStartPct = 88,
  clearEndPct = 94,
  hiddenTransform = "scale(0.15)",
  overshootTransform = "scale(1.16)",
  settledTransform = "scale(1)",
  hiddenOpacity = 0,
  settledOpacity = 1,
}) {
  const rules = [];
  const keyframes = [];

  for (let i = 0; i < count; i++) {
    const ratio = count <= 1 ? 0 : i / (count - 1);
    const start = Number((buildStartPct + ratio * buildSpanPct).toFixed(2));
    const peak = Number((start + popDurationPct * 0.65).toFixed(2));
    const settle = Number((start + popDurationPct).toFixed(2));
    const animName = `${prefix}-kf-${i}`;

    rules.push(
      `.${prefix}-${i} { animation: ${animName} ${durationSec}s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`
    );

    keyframes.push(
      `@keyframes ${animName} {
  0%, ${start}% { opacity: ${hiddenOpacity}; transform: ${hiddenTransform}; }
  ${peak}% { opacity: ${settledOpacity}; transform: ${overshootTransform}; }
  ${settle}%, ${clearStartPct}% { opacity: ${settledOpacity}; transform: ${settledTransform}; }
  ${clearEndPct}%, 100% { opacity: ${hiddenOpacity}; transform: ${hiddenTransform}; }
}`
    );
  }

  return `${rules.join("\n")}\n${keyframes.join("\n")}`;
}

export function buildCardShell({ width, height, theme, fontCss, styleCss, body }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">
  <style>
${fontCss}
    svg {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      text-rendering: geometricPrecision;
    }
    .card-title { font-size: 13px; font-weight: 700; letter-spacing: 0.08em; fill: ${theme.secondary}; }
    .text-primary { fill: ${theme.text}; }
    .text-secondary { fill: ${theme.secondary}; }
    .text-accent { fill: ${theme.accentStrong}; }
${styleCss}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="14" fill="${theme.card}" stroke="${theme.border}" stroke-width="1" />
${body}
</svg>
`;
}

export function renderSampleBadge(theme, x, y = 20) {
  const w = 104;
  const h = 22;
  const bx = x - w;
  return `  <g class="sample-badge">
    <rect x="${bx}" y="${y}" width="${w}" height="${h}" rx="5" fill="${theme.pillBg}" stroke="${theme.border}" stroke-width="1" />
    <rect x="${bx + 8}" y="${y + 7}" width="8" height="8" rx="2" fill="${theme.accent}" />
    <text x="${bx + 22}" y="${y + 15}" font-size="10.5" font-weight="700" fill="${theme.secondary}">Sample data</text>
  </g>`;
}
