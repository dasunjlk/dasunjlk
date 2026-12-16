import {
  buildCardShell,
  buildWaveKeyframes,
  esc,
  renderSampleBadge,
  truncateText,
} from "../svg.mjs";

function apportionToSquares(languages, totalSquares = 144) {
  if (!Array.isArray(languages) || languages.length === 0) return [];

  const sorted = [...languages]
    .filter((l) => (l.size ?? l.percentage ?? 0) > 0)
    .sort((a, b) => (b.size ?? b.percentage) - (a.size ?? a.percentage));
  if (sorted.length === 0) return [];

  const top = sorted.slice(0, 5);
  const rest = sorted.slice(5);
  const slices = top.map((l) => ({ name: l.name, weight: l.size ?? l.percentage ?? 0 }));
  const restWeight = rest.reduce((acc, l) => acc + (l.size ?? l.percentage ?? 0), 0);
  if (restWeight > 0) {
    slices.push({ name: "Other", weight: restWeight });
  }

  const totalWeight = slices.reduce((acc, s) => acc + s.weight, 0);
  if (totalWeight <= 0) return [];

  // Largest Remainder Method for both square counts (144) and display percentages (100)
  const raw = slices.map((s) => {
    const share = s.weight / totalWeight;
    const exactSq = share * totalSquares;
    const exactPct = share * 100;
    return {
      ...s,
      squares: Math.floor(exactSq),
      remSq: exactSq - Math.floor(exactSq),
      pct: Math.floor(exactPct),
      remPct: exactPct - Math.floor(exactPct),
    };
  });

  let remSquares = totalSquares - raw.reduce((acc, r) => acc + r.squares, 0);
  for (const item of [...raw].sort((a, b) => b.remSq - a.remSq)) {
    if (remSquares <= 0) break;
    item.squares += 1;
    remSquares -= 1;
  }

  let remPct = 100 - raw.reduce((acc, r) => acc + r.pct, 0);
  for (const item of [...raw].sort((a, b) => b.remPct - a.remPct)) {
    if (remPct <= 0) break;
    item.pct += 1;
    remPct -= 1;
  }

  return raw.filter((s) => s.squares > 0);
}

export function renderLanguagesCard(data, theme) {
  const width = 630;
  const height = 384;
  const cols = 12;
  const totalSquares = cols * cols;
  const isSample = Boolean(data.isSample);
  const slices = apportionToSquares(data.languages ?? [], totalSquares);

  const gridX = 34;
  const gridY = 74;
  const sqSize = 18;
  const gap = 4;
  const pitch = sqSize + gap;
  const waveBuckets = 36;

  // Build 144 cell colors
  const cellColors = [];
  slices.forEach((slice, idx) => {
    const color = theme.languagePalette[idx % theme.languagePalette.length];
    for (let k = 0; k < slice.squares; k++) {
      cellColors.push(color);
    }
  });

  const baseCells = [];
  const fillCells = [];

  for (let i = 0; i < totalSquares; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = gridX + col * pitch;
    const y = gridY + row * pitch;

    baseCells.push(
      `  <rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.5" fill="${theme.squares[0]}" opacity="0.38" />`
    );

    if (i < cellColors.length) {
      const wave = Math.min(waveBuckets - 1, Math.floor((i / (totalSquares - 1)) * waveBuckets));
      fillCells.push(
        `  <rect class="lng-sq lng-sq-${wave}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.5" fill="${cellColors[i]}" />`
      );
    }
  }

  // Legend on the right half
  const legendX = 322;
  const legendRight = width - 34;
  const legendSpacing = slices.length >= 6 ? 38 : 42;
  const legendStartY = 104;
  const legendRows = slices.map((slice, idx) => {
    const ly = legendStartY + idx * legendSpacing;
    const color = theme.languagePalette[idx % theme.languagePalette.length];
    const name = truncateText(slice.name, 14);

    return `  <g class="lng-leg lng-leg-${idx}">
    <rect x="${legendX}" y="${ly - 11}" width="14" height="14" rx="3" fill="${color}" />
    <text x="${legendX + 24}" y="${ly}" font-size="13.5" fill="${theme.text}">${esc(name)}</text>
    <text x="${legendRight}" y="${ly}" font-size="13.5" font-weight="700" text-anchor="end" fill="${theme.text}">${slice.pct}%</text>
  </g>`;
  });

  const emptyNote =
    slices.length === 0
      ? `  <text x="${legendX}" y="196" font-size="13" fill="${theme.secondary}">No public language data found</text>`
      : "";

  const sqCss = buildWaveKeyframes({
    prefix: "lng-sq",
    count: waveBuckets,
    durationSec: 12,
    buildStartPct: 3,
    buildSpanPct: 20,
    popDurationPct: 4,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "scale(0.2)",
    overshootTransform: "scale(1.14)",
    settledTransform: "scale(1)",
  });

  const legCss = buildWaveKeyframes({
    prefix: "lng-leg",
    count: Math.max(1, slices.length),
    durationSec: 12,
    buildStartPct: 4,
    buildSpanPct: 16,
    popDurationPct: 4,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "translateX(8px)",
    overshootTransform: "translateX(-1px)",
    settledTransform: "translateX(0)",
  });

  const styleCss = `
    .lng-sq { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; }
    .lng-leg { opacity: 1; transform: translateX(0); }
${sqCss}
${legCss}`;

  const sampleBadge = isSample ? renderSampleBadge(theme, width - 34, 19) : "";

  const body = `  <g>
    <rect x="34" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[4]}" />
    <rect x="42" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[2]}" />
    <rect x="34" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" />
    <rect x="42" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[1]}" />
    <text x="58" y="34" class="card-title">LANGUAGES // 12x12</text>
  </g>
${sampleBadge}
  <line x1="34" y1="54" x2="${width - 34}" y2="54" stroke="${theme.border}" stroke-width="1" />
${baseCells.join("\n")}
${fillCells.join("\n")}
${legendRows.join("\n")}
${emptyNote}
  <text x="34" y="362" font-size="11" fill="${theme.secondary}">12x12 grid (144 squares)</text>
  <text x="${width - 34}" y="362" font-size="11" text-anchor="end" fill="${theme.secondary}">${slices.length} languages</text>`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
