import { buildCardShell, buildWaveKeyframes, esc, wrapText } from "../svg.mjs";

export function renderProjectsHeadingCard(config, theme) {
  const width = 1280;
  const height = 68;
  const projectCount = Array.isArray(config.projects) ? config.projects.length : 0;

  const squaresCount = 8;
  const sqMarkup = [];
  for (let i = 0; i < squaresCount; i++) {
    const sx = width - 48 - (squaresCount - i) * 14 + 4;
    const fill = theme.squares[1 + (i % 4)];
    sqMarkup.push(
      `  <rect class="ph-sq ph-sq-${i}" x="${sx}" y="29" width="10" height="10" rx="2.5" fill="${fill}" />`
    );
  }

  const sqCss = buildWaveKeyframes({
    prefix: "ph-sq",
    count: squaresCount,
    durationSec: 10,
    buildStartPct: 4,
    buildSpanPct: 14,
    popDurationPct: 4,
    clearStartPct: 88,
    clearEndPct: 94,
    hiddenTransform: "scale(0.15)",
    overshootTransform: "scale(1.18)",
    settledTransform: "scale(1)",
  });

  const styleCss = `
    .ph-sq { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; }
    .ph-txt { opacity: 1; animation: ph-txt-kf 10s ease-out infinite; }
${sqCss}
@keyframes ph-txt-kf {
  0%, 3% { opacity: 0; transform: translateX(-6px); }
  12%, 88% { opacity: 1; transform: translateX(0); }
  94%, 100% { opacity: 0; transform: translateX(-6px); }
}`;

  const body = `  <g class="ph-txt">
    <rect x="48" y="25" width="7" height="7" rx="1.8" fill="${theme.squares[4]}" />
    <rect x="57" y="25" width="7" height="7" rx="1.8" fill="${theme.squares[2]}" />
    <rect x="48" y="34" width="7" height="7" rx="1.8" fill="${theme.squares[3]}" />
    <rect x="57" y="34" width="7" height="7" rx="1.8" fill="${theme.squares[1]}" />
    <text x="74" y="39" font-size="14.5" font-weight="700" letter-spacing="0.08em" fill="${theme.text}">FEATURED PROJECTS</text>
    <text x="272" y="39" font-size="12.5" fill="${theme.secondary}">// ${projectCount} repositories</text>
  </g>
${sqMarkup.join("\n")}`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}

export function renderProjectCard(project, index, theme) {
  const width = 630;
  const height = 216;
  const numLabel = String(index + 1).padStart(2, "0");
  const citationLabel = project.citation ? `${project.citation} · ` : "";
  const descLines = wrapText(project.description ?? "", 58, 2);
  const tags = Array.isArray(project.tags) ? project.tags.slice(0, 3) : [];
  const langColor = project.languageColor ?? theme.accent;
  const langName = project.language ?? "Code";

  // Top decorative squares
  const topSquares = 6;
  const sqMarkup = [];
  for (let i = 0; i < topSquares; i++) {
    const sx = 34 + i * 14;
    sqMarkup.push(
      `  <rect class="pj-sq pj-sq-${i}" x="${sx}" y="24" width="10" height="10" rx="2.5" fill="${theme.squares[1 + (i % 4)]}" />`
    );
  }

  // Right-align tag pills from x = 596 leftward
  const tagPills = [];
  let cursorX = width - 34;
  for (let i = tags.length - 1; i >= 0; i--) {
    const tagText = String(tags[i]);
    const pillW = Math.max(46, Math.round(tagText.length * 7.2 + 20));
    const px = cursorX - pillW;
    tagPills.unshift(
      `  <g class="pj-tag pj-tag-${i}">
    <rect x="${px}" y="160" width="${pillW}" height="24" rx="5" fill="${theme.pillBg}" stroke="${theme.border}" stroke-width="1" />
    <text x="${px + pillW / 2}" y="175.5" font-size="11" text-anchor="middle" fill="${theme.secondary}">${esc(tagText)}</text>
  </g>`
    );
    cursorX = px - 8;
  }

  const descMarkup = descLines
    .map(
      (line, i) =>
        `  <text x="34" y="${104 + i * 22}" font-size="13.5" fill="${theme.secondary}">${esc(line)}</text>`
    )
    .join("\n");

  const sqCss = buildWaveKeyframes({
    prefix: "pj-sq",
    count: topSquares,
    durationSec: 11,
    buildStartPct: 2,
    buildSpanPct: 10,
    popDurationPct: 4,
    clearStartPct: 90,
    clearEndPct: 95,
    hiddenTransform: "scale(0.15)",
    overshootTransform: "scale(1.2)",
    settledTransform: "scale(1)",
  });

  const tagCss = buildWaveKeyframes({
    prefix: "pj-tag",
    count: Math.max(1, tags.length),
    durationSec: 11,
    buildStartPct: 9,
    buildSpanPct: 6,
    popDurationPct: 4,
    clearStartPct: 90,
    clearEndPct: 95,
    hiddenTransform: "scale(0.85)",
    overshootTransform: "scale(1.04)",
    settledTransform: "scale(1)",
  });

  const styleCss = `
    .pj-sq, .pj-tag { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; }
    .pj-body { opacity: 1; animation: pj-body-kf 11s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
${sqCss}
${tagCss}
@keyframes pj-body-kf {
  0%, 4% { opacity: 0; transform: translateY(6px); }
  13%, 90% { opacity: 1; transform: translateY(0); }
  95%, 100% { opacity: 0; transform: translateY(6px); }
}`;

  // Clean SVG geometric external-link arrow icon (avoids missing Unicode glyph)
  const arrowIcon = `<g transform="translate(${width - 50}, 52)">
    <path d="M2 12L12 2M12 2H5M12 2V9" fill="none" stroke="${theme.secondary}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </g>`;

  const body = `${sqMarkup.join("\n")}
  <g class="pj-body">
    <text x="${width - 34}" y="33" font-size="11.5" font-weight="700" text-anchor="end" fill="${theme.secondary}">${esc(citationLabel)}REPO ${numLabel}</text>
    <text x="34" y="68" font-size="20" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>
    ${arrowIcon}
${descMarkup}
    <line x1="34" y1="146" x2="${width - 34}" y2="146" stroke="${theme.border}" stroke-width="1" />
    <circle cx="40" cy="172" r="5" fill="${esc(langColor)}" />
    <text x="53" y="176" font-size="12.5" font-weight="700" fill="${theme.text}">${esc(langName)}</text>
${tagPills.join("\n")}
  </g>`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
