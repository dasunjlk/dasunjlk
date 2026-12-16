import { renderLogoSvgGroup } from "../icons.mjs";
import { buildCardShell, buildWaveKeyframes, esc, truncateText } from "../svg.mjs";

export function renderStackCard(config, theme) {
  const items = Array.isArray(config.stack) ? config.stack.slice(0, 16) : [];
  const width = 1280;
  const cols = 8;
  const tileSize = 134;
  const gap = 16;
  const startX = 48;
  const startY = 72;
  const rows = Math.max(1, Math.ceil(items.length / cols));
  const height = startY + rows * tileSize + (rows - 1) * gap + 34;

  const tilesMarkup = items.map((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const tx = startX + col * (tileSize + gap);
    const ty = startY + row * (tileSize + gap);
    const label = truncateText(item.name ?? "", 14);
    const iconSvg = renderLogoSvgGroup(item.icon ?? item.name, {
      x: 46,
      y: 28,
      size: 42,
      color: theme.text,
    });
    const dotColor = theme.squares[1 + ((idx + row) % 3)];

    return `  <g transform="translate(${tx}, ${ty})">
    <g class="stk-tile stk-tile-${idx}">
      <rect x="0.5" y="0.5" width="${tileSize - 1}" height="${tileSize - 1}" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1" />
      <rect x="${tileSize - 18}" y="12" width="6" height="6" rx="1.5" fill="${dotColor}" />
      ${iconSvg}
      <text x="${tileSize / 2}" y="106" font-size="12.5" font-weight="700" text-anchor="middle" fill="${theme.text}">${esc(label)}</text>
    </g>
  </g>`;
  });

  const waveCss = buildWaveKeyframes({
    prefix: "stk-tile",
    count: Math.max(1, items.length),
    durationSec: 12,
    buildStartPct: 3,
    buildSpanPct: 19,
    popDurationPct: 4.5,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "scaleX(0) scaleY(0.92)",
    overshootTransform: "scaleX(1.06) scaleY(1.02)",
    settledTransform: "scaleX(1) scaleY(1)",
  });

  const styleCss = `
    .stk-tile {
      opacity: 1;
      transform: scaleX(1) scaleY(1);
      transform-box: fill-box;
      transform-origin: center;
    }
${waveCss}`;

  const body = `  <g>
    <rect x="48" y="24" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" />
    <rect x="56" y="24" width="6" height="6" rx="1.5" fill="${theme.squares[2]}" />
    <rect x="48" y="32" width="6" height="6" rx="1.5" fill="${theme.squares[1]}" />
    <rect x="56" y="32" width="6" height="6" rx="1.5" fill="${theme.squares[4]}" />
    <text x="72" y="35" class="card-title">TECH STACK // TOOLS &amp; FRAMEWORKS</text>
    <text x="1232" y="35" font-size="12" text-anchor="end" fill="${theme.secondary}">${items.length} square tiles</text>
  </g>
  <line x1="48" y1="54" x2="1232" y2="54" stroke="${theme.border}" stroke-width="1" />
${tilesMarkup.join("\n")}`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
