import {
  buildCardShell,
  buildWaveKeyframes,
  esc,
  renderSampleBadge,
  truncateText,
} from "../svg.mjs";

function apportionTo100(languages) {
  if (!Array.isArray(languages) || languages.length === 0) return [];

  const sorted = [...languages].filter((l) => (l.size ?? l.percentage ?? 0) > 0).sort((a, b) => (b.size ?? b.percentage) - (a.size ?? a.percentage));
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

  // Largest Remainder Method so percentages always sum to exactly 100
  const raw = slices.map((s) => {
    const exact = (s.weight / totalWeight) * 100;
    const floor = Math.floor(exact);
    return { ...s, pct: floor, rem: exact - floor };
  });

  let remainder = 100 - raw.reduce((acc, r) => acc + r.pct, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < byRem.length && remainder > 0; i++) {
    byRem[i].pct += 1;
    remainder -= 1;
  }

  return raw.filter((s) => s.pct > 0);
}

export function renderLanguagesCard(data, theme) {
  const width = 630;
  const height = 340;
  const isSample = Boolean(data.isSample);
  const slices = apportionTo100(data.languages ?? []);

  const gridX = 36;
  const gridY = 74;
  const sqSize = 18;
  const gap = 4;
  const pitch = sqSize + gap;
  const waveBuckets = 34;

  // Build 100 cell colors
  const cellColors = [];
  slices.forEach((slice, idx) => {
    const color = theme.languagePalette[idx % theme.languagePalette.length];
    for (let k = 0; k < slice.pct; k++) {
      cellColors.push(color);
    }
  });

  const baseCells = [];
  const fillCells = [];

  for (let i = 0; i < 100; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const x = gridX + col * pitch;
    const y = gridY + row * pitch;

    baseCells.push(
      `  <rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.5" fill="${theme.squares[0]}" opacity="0.38" />`
    );

    if (i < cellColors.length) {
      const wave = Math.min(waveBuckets - 1, Math.floor((i / 99) * waveBuckets));
      fillCells.push(
        `  <rect class="lng-sq lng-sq-${wave}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.5" fill="${cellColors[i]}" />`
      );
    }
  }

  // Legend on the right half
  const legendX = 286;
  const legendRight = width - 36;
  const legendSpacing = slices.length >= 6 ? 34 : 38;
  const legendStartY = 88;
  const legendRows = slices.map((slice, idx) => {
    const ly = legendStartY + idx * legendSpacing;
    const color = theme.languagePalette[idx % theme.languagePalette.length];
    const name = truncateText(slice.name, 16);

    return `  <g class="lng-leg lng-leg-${idx}">
    <rect x="${legendX}" y="${ly - 11}" width="14" height="14" rx="3" fill="${color}" />
    <text x="${legendX + 24}" y="${ly}" font-size="13.5" fill="${theme.text}">${esc(name)}</text>
    <text x="${legendRight}" y="${ly}" font-size="13.5" font-weight="700" text-anchor="end" fill="${theme.text}">${slice.pct}%</text>
  </g>`;
  });

  const emptyNote =
    slices.length === 0
      ? `  <text x="${legendX}" y="176" font-size="13" fill="${theme.secondary}">No public language data found</text>`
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

  const sampleBadge = isSample ? renderSampleBadge(theme, width - 36, 19) : "";

  const body = `  <g>
    <rect x="36" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[4]}" />
    <rect x="44" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[2]}" />
    <rect x="36" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" />
    <rect x="44" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[1]}" />
    <text x="60" y="34" class="card-title">LANGUAGES // 10x10</text>
  </g>
${sampleBadge}
  <line x1="36" y1="54" x2="${width - 36}" y2="54" stroke="${theme.border}" stroke-width="1" />
${baseCells.join("\n")}
${fillCells.join("\n")}
${legendRows.join("\n")}
${emptyNote}
  <text x="36" y="318" font-size="11" fill="${theme.secondary}">1 square = 1% of code</text>
  <text x="${width - 36}" y="318" font-size="11" text-anchor="end" fill="${theme.secondary}">${slices.length} languages</text>`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
