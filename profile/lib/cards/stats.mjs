import {
  buildCardShell,
  buildWaveKeyframes,
  esc,
  formatNumber,
  renderSampleBadge,
} from "../svg.mjs";

function calcLogBlocks(value, refMax, maxBlocks) {
  if (!value || value <= 0) return 0;
  const denom = Math.log10(Math.max(1000, refMax) + 1);
  const ratio = Math.log10(value + 1) / denom;
  return Math.max(1, Math.min(maxBlocks, Math.round(ratio * maxBlocks)));
}

export function renderStatsCard(data, theme) {
  const width = 630;
  const height = 340;
  const stats = data.stats ?? {};
  const isSample = Boolean(data.isSample);

  const metrics = [
    { label: "Commits", value: Number(stats.commits ?? 0) },
    { label: "PRs", value: Number(stats.prs ?? 0) },
    { label: "Issues", value: Number(stats.issues ?? 0) },
    { label: "Stars", value: Number(stats.stars ?? 0) },
    { label: "Repos", value: Number(stats.repos ?? 0) },
  ];

  const maxVal = Math.max(1, ...metrics.map((m) => m.value));
  const maxBlocks = 8;
  const blockSize = 18;
  const gap = 3;
  const pitch = blockSize + gap;
  const baseBottomY = 266;
  const startX = 34;
  const colWidth = 112;

  const elements = [];
  const blockWaves = [];
  const labelWaves = [];

  // Total sequential drops = sum of blocks across towers (max 40)
  let totalBlocks = 0;
  const counts = metrics.map((m) => {
    const k = calcLogBlocks(m.value, maxVal, maxBlocks);
    totalBlocks += k;
    return k;
  });

  const waveMax = Math.max(1, totalBlocks);
  let blockSeq = 0;

  for (let i = 0; i < metrics.length; i++) {
    const m = metrics[i];
    const cx = startX + Math.round(colWidth / 2) + i * colWidth;
    const bx = cx - Math.round(blockSize / 2);
    const litCount = counts[i];

    // Faint ghost slots up to maxBlocks for visual tower scale
    for (let b = 0; b < maxBlocks; b++) {
      const by = baseBottomY - (b + 1) * pitch + gap;
      elements.push(
        `  <rect x="${bx}" y="${by}" width="${blockSize}" height="${blockSize}" rx="3.5" fill="${theme.squares[0]}" opacity="0.4" />`
      );
    }

    // Stacked blocks dropping in bottom-to-top
    for (let b = 0; b < litCount; b++) {
      const by = baseBottomY - (b + 1) * pitch + gap;
      const colorIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 3.99));
      const waveIdx = blockSeq++;
      blockWaves.push(waveIdx);

      elements.push(
        `  <rect class="st-blk st-blk-${waveIdx}" x="${bx}" y="${by}" width="${blockSize}" height="${blockSize}" rx="3.5" fill="${theme.squares[colorIdx]}" />`
      );
    }

    const topY =
      litCount > 0 ? baseBottomY - litCount * pitch + gap - 10 : baseBottomY - 12;
    const labelWaveIdx = i;
    labelWaves.push(labelWaveIdx);

    elements.push(
      `  <text class="st-num st-num-${labelWaveIdx}" x="${cx}" y="${topY}" font-size="14.5" font-weight="700" text-anchor="middle" fill="${theme.text}">${esc(formatNumber(m.value))}</text>`
    );
    elements.push(
      `  <text x="${cx}" y="288" font-size="12" text-anchor="middle" fill="${theme.secondary}">${esc(m.label)}</text>`
    );
  }

  const blkCss = buildWaveKeyframes({
    prefix: "st-blk",
    count: waveMax,
    durationSec: 12,
    buildStartPct: 3,
    buildSpanPct: 18,
    popDurationPct: 4,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "translateY(-26px) scale(0.82)",
    overshootTransform: "translateY(2px) scale(1.04)",
    settledTransform: "translateY(0) scale(1)",
  });

  const numCss = buildWaveKeyframes({
    prefix: "st-num",
    count: metrics.length,
    durationSec: 12,
    buildStartPct: 8,
    buildSpanPct: 15,
    popDurationPct: 4,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "translateY(-8px)",
    overshootTransform: "translateY(1px)",
    settledTransform: "translateY(0)",
  });

  const styleCss = `
    .st-blk { opacity: 1; transform: translateY(0) scale(1); transform-box: fill-box; transform-origin: center; }
    .st-num { opacity: 1; transform: translateY(0); }
${blkCss}
${numCss}`;

  const sampleBadge = isSample ? renderSampleBadge(theme, width - 34, 19) : "";

  const body = `  <g>
    <rect x="34" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[1]}" />
    <rect x="42" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" />
    <rect x="34" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[4]}" />
    <rect x="42" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[2]}" />
    <text x="58" y="34" class="card-title">GITHUB STATS</text>
  </g>
${sampleBadge}
  <line x1="34" y1="54" x2="${width - 34}" y2="54" stroke="${theme.border}" stroke-width="1" />
${elements.join("\n")}
  <text x="34" y="318" font-size="11" fill="${theme.secondary}">log10 block scale</text>
  <text x="${width - 34}" y="318" font-size="11" text-anchor="end" fill="${theme.secondary}">${esc(formatNumber(stats.followers ?? 0))} followers</text>`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
