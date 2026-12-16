import { buildCardShell, buildWaveKeyframes } from "../svg.mjs";

export function renderFooterCard(theme) {
  const width = 1280;
  const height = 96;
  const barCount = 36;
  const startX = 338;
  const pitch = 16;
  const sqSize = 12;
  const sqY = 42;

  const baseSquares = [];
  const fillSquares = [];

  for (let i = 0; i < barCount; i++) {
    const x = startX + i * pitch;
    const ratio = i / (barCount - 1);
    const colorIdx = ratio < 0.25 ? 1 : ratio < 0.55 ? 2 : ratio < 0.85 ? 3 : 4;

    baseSquares.push(
      `  <rect x="${x}" y="${sqY}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.squares[0]}" opacity="0.48" />`
    );
    fillSquares.push(
      `  <rect class="ft-sq ft-sq-${i}" x="${x}" y="${sqY}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.squares[colorIdx]}" />`
    );
  }

  const sqCss = buildWaveKeyframes({
    prefix: "ft-sq",
    count: barCount,
    durationSec: 12,
    buildStartPct: 6,
    buildSpanPct: 20,
    popDurationPct: 3.5,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "scale(0.15)",
    overshootTransform: "scale(1.18)",
    settledTransform: "scale(1)",
  });

  const styleCss = `
    .ft-sq { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; }
    .ft-cmd { opacity: 1; animation: ft-cmd-kf 12s ease-out infinite; }
    .ft-done { opacity: 1; transform: translateX(0); animation: ft-done-kf 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
${sqCss}
@keyframes ft-cmd-kf {
  0%, 1.5% { opacity: 0; }
  6%, 89% { opacity: 1; }
  94.5%, 100% { opacity: 0; }
}
@keyframes ft-done-kf {
  0%, 26% { opacity: 0; transform: translateX(-8px); }
  32%, 89% { opacity: 1; transform: translateX(0); }
  94.5%, 100% { opacity: 0; transform: translateX(-8px); }
}`;

  const body = `  <g class="ft-cmd">
    <text x="48" y="53" font-size="14.5" font-weight="700" fill="${theme.accentStrong}">$</text>
    <text x="66" y="53" font-size="14.5" fill="${theme.text}">git push origin main</text>
  </g>
${baseSquares.join("\n")}
${fillSquares.join("\n")}
  <g class="ft-done">
    <rect x="1028" y="42" width="12" height="12" rx="2.5" fill="${theme.accentStrong}" />
    <text x="1232" y="53" font-size="14.5" font-weight="700" text-anchor="end" fill="${theme.accentStrong}">Everything up-to-date</text>
  </g>`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
