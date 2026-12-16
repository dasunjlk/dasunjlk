import { computeStreakStats } from "../streak.mjs";
import {
  buildCardShell,
  buildWaveKeyframes,
  esc,
  formatNumber,
  renderSampleBadge,
} from "../svg.mjs";

// 3x3 pixel glyphs for each achievement tile
const PIXEL_GLYPHS = {
  commits: ["010", "111", "010"],
  streak: ["010", "110", "111"],
  repos: ["110", "111", "111"],
  stars: ["010", "111", "101"],
  langs: ["101", "010", "101"],
  collab: ["110", "011", "110"],
};

function renderMiniPixelGlyph(pattern, x, y, theme) {
  const rects = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (pattern[r][c] === "1") {
        rects.push(
          `<rect x="${x + c * 7}" y="${y + r * 7}" width="5.5" height="5.5" rx="1.5" fill="${theme.accent}" />`
        );
      } else {
        rects.push(
          `<rect x="${x + c * 7}" y="${y + r * 7}" width="5.5" height="5.5" rx="1.5" fill="${theme.border}" opacity="0.5" />`
        );
      }
    }
  }
  return rects.join("\n      ");
}

function renderTierSquares(tier, x, y, theme) {
  const squares = [];
  for (let t = 0; t < 3; t++) {
    const lit = t < tier;
    squares.push(
      `<rect x="${x + t * 9}" y="${y}" width="6.5" height="6.5" rx="1.5" fill="${
        lit ? theme.accentStrong : theme.border
      }" opacity="${lit ? "1" : "0.55"}" />`
    );
  }
  return squares.join("\n      ");
}

export function renderBadgesCard(data, theme) {
  const width = 1280;
  const height = 218;
  const isSample = Boolean(data.isSample);
  const stats = data.stats ?? {};
  const languages = Array.isArray(data.languages) ? data.languages : [];
  const streak = computeStreakStats(data.contributionCalendar);

  const commits = Number(stats.commits ?? 0);
  const longest = Number(streak.longestStreak?.length ?? 0);
  const repos = Number(stats.repos ?? 0);
  const stars = Number(stats.stars ?? 0);
  const langCount = languages.length;
  const collabs = Number(stats.prs ?? 0) + Number(stats.issues ?? 0);

  const badges = [
    {
      glyph: PIXEL_GLYPHS.commits,
      value: formatNumber(commits),
      title: "Commits",
      subtitle: "Code Velocity",
      tier: commits >= 500 ? 3 : commits >= 100 ? 2 : commits > 0 ? 1 : 0,
    },
    {
      glyph: PIXEL_GLYPHS.streak,
      value: `${longest}d`,
      title: "Peak Streak",
      subtitle: "Consistency",
      tier: longest >= 30 ? 3 : longest >= 14 ? 2 : longest > 0 ? 1 : 0,
    },
    {
      glyph: PIXEL_GLYPHS.repos,
      value: formatNumber(repos),
      title: "Public Repos",
      subtitle: "Open Source",
      tier: repos >= 20 ? 3 : repos >= 10 ? 2 : repos > 0 ? 1 : 0,
    },
    {
      glyph: PIXEL_GLYPHS.stars,
      value: formatNumber(stars),
      title: "Total Stars",
      subtitle: "Recognition",
      tier: stars >= 50 ? 3 : stars >= 5 ? 2 : stars > 0 ? 1 : 0,
    },
    {
      glyph: PIXEL_GLYPHS.langs,
      value: `${langCount}`,
      title: "Languages",
      subtitle: "Polyglot Stack",
      tier: langCount >= 6 ? 3 : langCount >= 3 ? 2 : langCount > 0 ? 1 : 0,
    },
    {
      glyph: PIXEL_GLYPHS.collab,
      value: formatNumber(collabs),
      title: "PRs + Issues",
      subtitle: "Collaboration",
      tier: collabs >= 30 ? 3 : collabs >= 10 ? 2 : collabs > 0 ? 1 : 0,
    },
  ];

  const startX = 48;
  const startY = 70;
  const tileW = 184;
  const tileH = 118;
  const gap = 16;

  const tilesMarkup = badges.map((b, idx) => {
    const tx = startX + idx * (tileW + gap);
    return `  <g transform="translate(${tx}, ${startY})">
    <g class="bdg-tile bdg-tile-${idx}">
      <rect x="0.5" y="0.5" width="${tileW - 1}" height="${tileH - 1}" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1" />
      ${renderMiniPixelGlyph(b.glyph, 16, 16, theme)}
      ${renderTierSquares(b.tier, tileW - 42, 16, theme)}
      <text x="16" y="68" font-size="21" font-weight="700" fill="${theme.text}">${esc(b.value)}</text>
      <text x="16" y="88" font-size="12.5" font-weight="700" fill="${theme.text}">${esc(b.title)}</text>
      <text x="16" y="104" font-size="11" fill="${theme.secondary}">${esc(b.subtitle)}</text>
    </g>
  </g>`;
  });

  const waveCss = buildWaveKeyframes({
    prefix: "bdg-tile",
    count: badges.length,
    durationSec: 12,
    buildStartPct: 4,
    buildSpanPct: 16,
    popDurationPct: 4.5,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "translateY(8px) scale(0.92)",
    overshootTransform: "translateY(-2px) scale(1.03)",
    settledTransform: "translateY(0) scale(1)",
  });

  const styleCss = `
    .bdg-tile {
      opacity: 1;
      transform: translateY(0) scale(1);
      transform-box: fill-box;
      transform-origin: center;
    }
${waveCss}`;

  const sampleBadge = isSample ? renderSampleBadge(theme, width - 48, 19) : "";

  const body = `  <g>
    <rect x="48" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[4]}" />
    <rect x="56" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[1]}" />
    <rect x="48" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[2]}" />
    <rect x="56" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" />
    <text x="72" y="34" class="card-title">MILESTONES // ACHIEVEMENT BADGES</text>
  </g>
${sampleBadge}
  <line x1="48" y1="54" x2="${width - 48}" y2="54" stroke="${theme.border}" stroke-width="1" />
${tilesMarkup.join("\n")}`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
