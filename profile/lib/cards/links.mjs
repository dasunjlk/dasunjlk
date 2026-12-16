import { renderLogoSvgGroup } from "../icons.mjs";
import { buildCardShell, buildWaveKeyframes, esc, truncateText } from "../svg.mjs";

export function renderLinkCard(link, index, theme) {
  const width = 300;
  const height = 84;
  const handleDisplay = truncateText(link.handle ?? "", 21);

  const iconSvg = renderLogoSvgGroup(link.icon ?? link.name, {
    x: 29,
    y: 29,
    size: 26,
    color: theme.text,
  });

  const cornerSquares = [
    { x: 268, y: 14, color: theme.squares[2] },
    { x: 277, y: 14, color: theme.squares[4] },
    { x: 268, y: 23, color: theme.squares[3] },
    { x: 277, y: 23, color: theme.squares[1] },
  ];

  const sqMarkup = cornerSquares
    .map(
      (sq, idx) =>
        `  <rect class="lk-sq lk-sq-${idx}" x="${sq.x}" y="${sq.y}" width="7" height="7" rx="1.8" fill="${sq.color}" />`
    )
    .join("\n");

  const sqCss = buildWaveKeyframes({
    prefix: "lk-sq",
    count: 4,
    durationSec: 10,
    buildStartPct: 4 + index * 1.5,
    buildSpanPct: 9,
    popDurationPct: 4,
    clearStartPct: 88,
    clearEndPct: 94,
    hiddenTransform: "scale(0.15)",
    overshootTransform: "scale(1.2)",
    settledTransform: "scale(1)",
  });

  const styleCss = `
    .lk-sq { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; }
    .lk-icon { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; animation: lk-icon-kf 10s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
    .lk-txt { opacity: 1; transform: translateX(0); animation: lk-txt-kf 10s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
${sqCss}
@keyframes lk-icon-kf {
  0%, ${2 + index * 1.5}% { opacity: 0; transform: scale(0.5); }
  ${10 + index * 1.5}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0; transform: scale(0.5); }
}
@keyframes lk-txt-kf {
  0%, ${5 + index * 1.5}% { opacity: 0; transform: translateX(-6px); }
  ${14 + index * 1.5}%, 88% { opacity: 1; transform: translateX(0); }
  94%, 100% { opacity: 0; transform: translateX(-6px); }
}`;

  const body = `  <g class="lk-icon">
    <rect x="16" y="16" width="52" height="52" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1" />
    ${iconSvg}
  </g>
  <g class="lk-txt">
    <text x="82" y="38" font-size="15.5" font-weight="700" fill="${theme.text}">${esc(link.name)}</text>
    <text x="82" y="57" font-size="11.5" fill="${theme.secondary}">${esc(handleDisplay)}</text>
  </g>
${sqMarkup}`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
