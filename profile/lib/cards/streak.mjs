import { computeStreakStats, formatDateRange } from "../streak.mjs";
import {
  buildCardShell,
  buildWaveKeyframes,
  esc,
  formatNumber,
  renderSampleBadge,
} from "../svg.mjs";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

export function renderStreakCard(data, theme) {
  const width = 1280;
  const height = 264;
  const isSample = Boolean(data.isSample);
  const calendar = data.contributionCalendar ?? { totalContributions: 0, weeks: [] };
  const weeks = calendar.weeks ?? [];
  const streak = computeStreakStats(calendar);

  const longestDates = streak.longestStreak.dates;
  const longestIndexMap = new Map(longestDates.map((d, i) => [d, i]));

  const graphStartX = 80;
  const graphStartY = 88;
  const numWeeks = Math.max(1, weeks.length);
  const pitch = numWeeks > 53 ? 13 : 14;
  const sqSize = pitch - 3;
  const graphWaves = 18;
  const streakWaveCount = Math.max(1, Math.min(longestDates.length, 40));

  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelX = -999;

  const baseGridRects = [];
  const streakOverlayRects = [];

  for (let w = 0; w < weeks.length; w++) {
    const days = weeks[w].contributionDays ?? [];
    const wx = graphStartX + w * pitch;
    const weekWave = Math.min(graphWaves - 1, Math.floor((w / Math.max(1, numWeeks - 1)) * graphWaves));

    if (days.length > 0 && days[0].date) {
      const m = Number(days[0].date.split("-")[1]) - 1;
      if (m !== lastMonth && wx - lastLabelX >= 32) {
        monthLabels.push(
          `  <text x="${wx}" y="${graphStartY - 10}" font-size="10.5" fill="${theme.secondary}">${MONTHS[m]}</text>`
        );
        lastMonth = m;
        lastLabelX = wx;
      }
    }

    for (const day of days) {
      const row = day.weekday ?? 0;
      const wy = graphStartY + row * pitch;
      const lvl = LEVEL_MAP[day.contributionLevel] ?? (day.contributionCount > 0 ? 2 : 0);

      baseGridRects.push(
        `  <rect class="sk-yr sk-yr-${weekWave}" x="${wx}" y="${wy}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.squares[lvl]}" />`
      );

      if (longestIndexMap.has(day.date)) {
        const idx = longestIndexMap.get(day.date);
        const sWave =
          longestDates.length <= 1
            ? 0
            : Math.min(streakWaveCount - 1, Math.floor((idx / (longestDates.length - 1)) * streakWaveCount));
        streakOverlayRects.push(
          `  <rect class="sk-lit sk-lit-${sWave}" x="${wx - 0.5}" y="${wy - 0.5}" width="${sqSize + 1}" height="${sqSize + 1}" rx="2.5" fill="${theme.streakHighlight}" stroke="${theme.streakGlow}" stroke-width="1.2" />`
        );
      }
    }
  }

  // Weekday labels on left of grid
  const weekdayLabels = [
    { row: 1, label: "Mon" },
    { row: 3, label: "Wed" },
    { row: 5, label: "Fri" },
  ]
    .map(
      (item) =>
        `  <text x="${graphStartX - 8}" y="${graphStartY + item.row * pitch + sqSize - 1}" font-size="10" text-anchor="end" fill="${theme.secondary}">${item.label}</text>`
    )
    .join("\n");

  // Legend below graph
  const graphEndX = graphStartX + numWeeks * pitch - 3;
  const legendY = graphStartY + 7 * pitch + 18;
  const legendSquares = theme.squares
    .map(
      (col, idx) =>
        `<rect x="${graphStartX + 34 + idx * 14}" y="${legendY - 9}" width="10" height="10" rx="2.5" fill="${col}" />`
    )
    .join("\n    ");

  // Right-hand streak metric cards
  const boxX = 850;
  const boxW = width - 48 - boxX;
  const totalRange = formatDateRange(streak.rangeStart, streak.rangeEnd, true);
  const currentRange =
    streak.currentStreak.length > 0
      ? formatDateRange(streak.currentStreak.startDate, streak.currentStreak.endDate)
      : "No active streak";
  const longestRange =
    streak.longestStreak.length > 0
      ? formatDateRange(streak.longestStreak.startDate, streak.longestStreak.endDate)
      : "No streak recorded";

  const metricBoxes = [
    {
      title: "TOTAL CONTRIBUTIONS",
      dates: totalRange,
      value: formatNumber(streak.totalContributions),
      dotColor: theme.squares[2],
      borderColor: theme.border,
      valueColor: theme.text,
      y: 72,
    },
    {
      title: "CURRENT STREAK",
      dates: currentRange,
      value: `${streak.currentStreak.length} ${streak.currentStreak.length === 1 ? "day" : "days"}`,
      dotColor: theme.squares[3],
      borderColor: theme.border,
      valueColor: theme.text,
      y: 128,
    },
    {
      title: "LONGEST STREAK",
      dates: longestRange,
      value: `${streak.longestStreak.length} ${streak.longestStreak.length === 1 ? "day" : "days"}`,
      dotColor: theme.streakHighlight,
      borderColor: theme.accent,
      valueColor: theme.accentStrong,
      y: 184,
    },
  ];

  const boxesMarkup = metricBoxes
    .map(
      (box, i) => `  <g class="sk-box sk-box-${i}">
    <rect x="${boxX}" y="${box.y}" width="${boxW}" height="48" rx="8" fill="${theme.pillBg}" stroke="${box.borderColor}" stroke-width="1" />
    <rect x="${boxX + 14}" y="${box.y + 13}" width="8" height="8" rx="2" fill="${box.dotColor}" />
    <text x="${boxX + 29}" y="${box.y + 21}" font-size="11" font-weight="700" fill="${theme.secondary}">${box.title}</text>
    <text x="${boxX + 14}" y="${box.y + 38}" font-size="11" fill="${theme.secondary}">${esc(box.dates)}</text>
    <text x="${boxX + boxW - 14}" y="${box.y + 30}" font-size="16" font-weight="700" text-anchor="end" fill="${box.valueColor}">${esc(box.value)}</text>
  </g>`
    )
    .join("\n");

  const yrCss = buildWaveKeyframes({
    prefix: "sk-yr",
    count: graphWaves,
    durationSec: 14,
    buildStartPct: 2,
    buildSpanPct: 8,
    popDurationPct: 3.5,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "scale(0.3)",
    overshootTransform: "scale(1.08)",
    settledTransform: "scale(1)",
  });

  const litCss = buildWaveKeyframes({
    prefix: "sk-lit",
    count: streakWaveCount,
    durationSec: 14,
    buildStartPct: 12,
    buildSpanPct: 22,
    popDurationPct: 3.5,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "scale(0.1)",
    overshootTransform: "scale(1.26)",
    settledTransform: "scale(1)",
  });

  const boxCss = buildWaveKeyframes({
    prefix: "sk-box",
    count: 3,
    durationSec: 14,
    buildStartPct: 6,
    buildSpanPct: 10,
    popDurationPct: 4,
    clearStartPct: 89,
    clearEndPct: 94.5,
    hiddenTransform: "translateX(10px)",
    overshootTransform: "translateX(-1px)",
    settledTransform: "translateX(0)",
  });

  const styleCss = `
    .sk-yr, .sk-lit { opacity: 1; transform: scale(1); transform-box: fill-box; transform-origin: center; }
    .sk-box { opacity: 1; transform: translateX(0); }
${yrCss}
${litCss}
${boxCss}`;

  const sampleBadge = isSample ? renderSampleBadge(theme, width - 48, 19) : "";

  const body = `  <g>
    <rect x="48" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[2]}" />
    <rect x="56" y="23" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" />
    <rect x="48" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[4]}" />
    <rect x="56" y="31" width="6" height="6" rx="1.5" fill="${theme.squares[2]}" />
    <text x="72" y="34" class="card-title">CONTRIBUTION STREAK // 365 DAYS</text>
  </g>
${sampleBadge}
  <line x1="48" y1="54" x2="${width - 48}" y2="54" stroke="${theme.border}" stroke-width="1" />
${monthLabels.join("\n")}
${weekdayLabels}
${baseGridRects.join("\n")}
${streakOverlayRects.join("\n")}
  <g>
    <text x="${graphStartX}" y="${legendY}" font-size="10.5" fill="${theme.secondary}">Less</text>
    ${legendSquares}
    <text x="${graphStartX + 34 + 5 * 14 + 4}" y="${legendY}" font-size="10.5" fill="${theme.secondary}">More</text>
    <rect x="${graphEndX - 186}" y="${legendY - 9}" width="10" height="10" rx="2.5" fill="${theme.streakHighlight}" stroke="${theme.streakGlow}" stroke-width="1" />
    <text x="${graphEndX}" y="${legendY}" font-size="10.5" text-anchor="end" fill="${theme.secondary}">Longest streak highlighted</text>
  </g>
${boxesMarkup}`;

  return { width, height, buildCard: (fontCss) => buildCardShell({ width, height, theme, fontCss, styleCss, body }) };
}
