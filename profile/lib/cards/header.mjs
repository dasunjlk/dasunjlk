import {
  buildCardShell,
  buildWaveKeyframes,
  esc,
  renderPixelTextMatrix,
  seededRandom,
} from "../svg.mjs";

export function renderHeaderCard(config, theme) {
  const width = 1280;
  const height = 300;
  const nameText = config.header?.name ?? "DASUN JAYASANKA";
  const roleText =
    config.header?.role ??
    "BSc (Hons) Artificial Intelligence undergraduate who builds web apps and AI projects.";
  const locationText = config.header?.location ?? "Moratuwa, Sri Lanka";
  const username = config.username ?? "dasunjlk";

  const { cols, rows, litSet } = renderPixelTextMatrix(nameText, 91, 9);
  const availWidth = 1184;
  const pitch = Math.min(13, Math.floor(availWidth / cols));
  const sqSize = Math.max(6, pitch - 3);
  const gridWidth = cols * pitch - 3;
  const startX = Math.round((width - gridWidth) / 2);
  const startY = 36;

  const rand = seededRandom(`header-grid-${nameText}`);
  const colWaves = 30;

  const baseSquares = [];
  const randomSquares = [];
  const letterSquares = [];
  const clipRects = [];

  for (let c = 0; c < cols; c++) {
    const wave = Math.min(colWaves - 1, Math.floor((c / Math.max(1, cols - 1)) * colWaves));
    const x = startX + c * pitch;

    for (let r = 0; r < rows; r++) {
      const y = startY + r * pitch;
      const isLit = litSet.has(`${c},${r}`);

      // Faint resting grid cell
      baseSquares.push(
        `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.squares[0]}" opacity="0.48" />`
      );

      // Random contribution graph cell shown at cycle start, dimming as letters light up
      const roll = rand();
      const lvl = roll < 0.44 ? 0 : roll < 0.72 ? 1 : roll < 0.88 ? 2 : roll < 0.96 ? 3 : 4;
      if (lvl > 0) {
        randomSquares.push(
          `<rect class="hdr-bg hdr-bg-${wave}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.squares[lvl]}" />`
        );
      }

      if (isLit) {
        // Subtle vertical crimson shade: middle rows brighter/stronger
        const letterColor = r >= 2 && r <= 6 ? theme.accentStrong : theme.accent;
        letterSquares.push(
          `<rect class="hdr-ch hdr-ch-${wave}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${letterColor}" />`
        );
        clipRects.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" />`
        );
      }
    }
  }

  // Wave keyframes for letter squares popping in left-to-right (12s loop)
  const letterCss = buildWaveKeyframes({
    prefix: "hdr-ch",
    count: colWaves,
    durationSec: 12,
    buildStartPct: 6,
    buildSpanPct: 18,
    popDurationPct: 4.5,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "scale(0.15)",
    overshootTransform: "scale(1.18)",
    settledTransform: "scale(1)",
  });

  // Wave keyframes for random background contribution squares (resting CSS = opacity 0)
  const bgRules = [];
  const bgKeyframes = [];
  for (let w = 0; w < colWaves; w++) {
    const ratio = colWaves <= 1 ? 0 : w / (colWaves - 1);
    const fadeStart = Number((5 + ratio * 16).toFixed(2));
    const fadeEnd = Number((fadeStart + 4).toFixed(2));
    bgRules.push(`.hdr-bg-${w} { animation: hdr-bg-kf-${w} 12s ease-in-out infinite; }`);
    bgKeyframes.push(`@keyframes hdr-bg-kf-${w} {
  0%, ${fadeStart}% { opacity: 0.92; }
  ${fadeEnd}%, 89% { opacity: 0; }
  94.5%, 100% { opacity: 0.92; }
}`);
  }

  // Bottom legend squares
  const legendSquares = theme.squares
    .map((col, idx) => {
      const lx = width - startX - 5 * 13 + idx * 13;
      return `<rect x="${lx}" y="236" width="10" height="10" rx="2.5" fill="${col}" />`;
    })
    .join("\n    ");

  const styleCss = `
    .hdr-bg { opacity: 0; }
    .hdr-ch { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; }
    .hdr-sheen { opacity: 0; animation: hdr-sheen-sweep 12s linear infinite; }
    .hdr-meta { opacity: 1; transform: translateY(0); animation: hdr-meta-kf 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
${bgRules.join("\n")}
${bgKeyframes.join("\n")}
${letterCss}
@keyframes hdr-sheen-sweep {
  0%, 30% { opacity: 0; transform: translateX(-280px); }
  33% { opacity: 0.55; }
  54% { opacity: 0.55; transform: translateX(1320px); }
  56%, 62% { opacity: 0; transform: translateX(-280px); }
  65% { opacity: 0.4; }
  84% { opacity: 0.4; transform: translateX(1320px); }
  86%, 100% { opacity: 0; transform: translateX(1320px); }
}
@keyframes hdr-meta-kf {
  0%, 14% { opacity: 0; transform: translateY(6px); }
  24%, 89% { opacity: 1; transform: translateY(0); }
  94.5%, 100% { opacity: 0; transform: translateY(6px); }
}`;

  const gridBottom = startY + rows * pitch - 3;
  const dividerY = gridBottom + 24;

  const body = `  <defs>
    <clipPath id="hdr-name-clip">
      ${clipRects.join("\n      ")}
    </clipPath>
    <linearGradient id="hdr-sheen-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${theme.sheen}" stop-opacity="0" />
      <stop offset="50%" stop-color="${theme.sheen}" stop-opacity="0.72" />
      <stop offset="100%" stop-color="${theme.sheen}" stop-opacity="0" />
    </linearGradient>
  </defs>
  <g>
    ${baseSquares.join("\n    ")}
    ${randomSquares.join("\n    ")}
    ${letterSquares.join("\n    ")}
  </g>
  <g clip-path="url(#hdr-name-clip)">
    <rect class="hdr-sheen" x="0" y="${startY - 6}" width="240" height="${rows * pitch + 12}" fill="url(#hdr-sheen-grad)" />
  </g>
  <line x1="${startX}" y1="${dividerY}" x2="${width - startX}" y2="${dividerY}" stroke="${theme.border}" stroke-width="1" />
  <g class="hdr-meta">
    <text x="${startX}" y="${dividerY + 34}" font-size="16" font-weight="700" fill="${theme.text}">${esc(roleText)}</text>
    <rect x="${startX}" y="${dividerY + 55}" width="11" height="11" rx="2.5" fill="${theme.accent}" />
    <text x="${startX + 19}" y="${dividerY + 65}" font-size="13.5" fill="${theme.secondary}">${esc(locationText)}</text>
    <text x="${width - startX - 78}" y="${dividerY + 65}" font-size="13" text-anchor="end" fill="${theme.secondary}">@${esc(username)}</text>
    ${legendSquares}
  </g>`;

  return { width, height, body, styleCss, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
