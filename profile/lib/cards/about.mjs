import { buildCardShell, buildWaveKeyframes, esc, shaShort, truncateText } from "../svg.mjs";

export function renderAboutCard(config, theme) {
  const commits = Array.isArray(config.about) ? config.about : [];
  const width = 1280;
  const rowHeight = 46;
  const firstY = 92;
  const count = Math.max(1, commits.length);
  const height = firstY + (count - 1) * rowHeight + 56;
  const lastY = firstY + (count - 1) * rowHeight;
  const lineLen = Math.max(1, lastY - firstY);

  const branchX = 56;
  const rowsMarkup = [];

  for (let i = 0; i < commits.length; i++) {
    const commit = commits[i];
    const cy = firstY + i * rowHeight;
    const hash = shaShort(`${commit.message}|${commit.date}`, 7);
    const isHead = i === 0;
    const nodeFill = isHead ? theme.accentStrong : theme.squares[Math.max(1, 4 - i)];

    const headBadgeX = 152;
    const headBadgeText = "(HEAD -> main)";
    const headBadgeW = 114;
    const msgX = isHead ? headBadgeX + headBadgeW + 14 : 152;
    const dateX = 1230;
    const maxMsgChars = Math.floor((dateX - 110 - msgX) / 8.2);
    const msg = truncateText(commit.message, maxMsgChars);

    const headBadgeMarkup = isHead
      ? `<rect x="${headBadgeX}" y="${cy - 12}" width="${headBadgeW}" height="22" rx="4" fill="${theme.pillBg}" stroke="${theme.border}" stroke-width="1" />
      <text x="${headBadgeX + 9}" y="${cy + 3}" font-size="11.5" font-weight="700" fill="${theme.accentStrong}">${headBadgeText}</text>`
      : "";

    const innerHeadDot = isHead
      ? `<rect x="${branchX - 2.5}" y="${cy - 2.5}" width="5" height="5" rx="1.2" fill="${theme.card}" />`
      : "";

    rowsMarkup.push(`  <g class="abt-row abt-row-${i}">
    <text x="80" y="${cy + 4.5}" font-size="13.5" font-weight="700" fill="${theme.accentStrong}">${hash}</text>
    ${headBadgeMarkup}
    <text x="${msgX}" y="${cy + 4.5}" font-size="13.5" fill="${theme.text}">${esc(msg)}</text>
    <text x="${dateX}" y="${cy + 4.5}" font-size="12.5" text-anchor="end" fill="${theme.secondary}">${esc(commit.date)}</text>
  </g>
  <g class="abt-node abt-node-${i}">
    <rect x="${branchX - 7}" y="${cy - 7}" width="14" height="14" rx="3.5" fill="${nodeFill}" stroke="${theme.card}" stroke-width="2" />
    ${innerHeadDot}
  </g>`);
  }

  const nodeWaveCss = buildWaveKeyframes({
    prefix: "abt-node",
    count,
    durationSec: 12,
    buildStartPct: 4,
    buildSpanPct: 18,
    popDurationPct: 4.5,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "scale(0.1)",
    overshootTransform: "scale(1.22)",
    settledTransform: "scale(1)",
  });

  const rowWaveCss = buildWaveKeyframes({
    prefix: "abt-row",
    count,
    durationSec: 12,
    buildStartPct: 5,
    buildSpanPct: 18,
    popDurationPct: 4.5,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "translateX(-10px)",
    overshootTransform: "translateX(2px)",
    settledTransform: "translateX(0)",
  });

  const styleCss = `
    .abt-line-active {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: abt-draw 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    .abt-node { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; }
    .abt-row { opacity: 1; transform: translateX(0); }
${nodeWaveCss}
${rowWaveCss}
@keyframes abt-draw {
  0%, 4% { stroke-dashoffset: ${lineLen}; }
  24%, 89% { stroke-dashoffset: 0; }
  94.5%, 100% { stroke-dashoffset: ${lineLen}; }
}`;

  const branchLineMarkup =
    count > 1
      ? `  <line x1="${branchX}" y1="${firstY}" x2="${branchX}" y2="${lastY}" stroke="${theme.border}" stroke-width="2.5" stroke-linecap="round" />
  <line class="abt-line-active" x1="${branchX}" y1="${firstY}" x2="${branchX}" y2="${lastY}" stroke="${theme.accent}" stroke-width="2.5" stroke-linecap="round" />`
      : "";

  const body = `  <g>
    <rect x="48" y="24" width="6" height="6" rx="1.5" fill="${theme.squares[2]}" />
    <rect x="56" y="24" width="6" height="6" rx="1.5" fill="${theme.squares[4]}" />
    <rect x="48" y="32" width="6" height="6" rx="1.5" fill="${theme.squares[4]}" />
    <rect x="56" y="32" width="6" height="6" rx="1.5" fill="${theme.squares[1]}" />
    <text x="72" y="35" class="card-title">ABOUT // GIT LOG --GRAPH</text>
    <text x="1230" y="35" font-size="12" text-anchor="end" fill="${theme.secondary}">${count} commits on main</text>
  </g>
  <line x1="48" y1="54" x2="1232" y2="54" stroke="${theme.border}" stroke-width="1" />
${branchLineMarkup}
${rowsMarkup.join("\n")}`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
