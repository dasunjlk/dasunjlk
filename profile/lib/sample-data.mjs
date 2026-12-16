import { seededRandom } from "./svg.mjs";

const LEVEL_NAMES = [
  "NONE",
  "FIRST_QUARTILE",
  "SECOND_QUARTILE",
  "THIRD_QUARTILE",
  "FOURTH_QUARTILE",
];

function formatIsoUtc(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getSampleGitHubData(username = "dasunjlk") {
  const rand = seededRandom(`sample-calendar-${username}`);

  // Anchor to 53 weeks ending on a deterministic recent Wednesday so layout never drifts across renders
  const endDate = new Date(Date.UTC(2026, 11, 16));
  const startDate = new Date(endDate);
  // Move back 52 weeks to the Sunday of the starting week
  startDate.setUTCDate(startDate.getUTCDate() - 364 - startDate.getUTCDay());

  const allDays = [];
  const cursor = new Date(startDate);
  while (cursor <= endDate) {
    allDays.push({
      date: formatIsoUtc(cursor),
      weekday: cursor.getUTCDay(),
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const totalDays = allDays.length;
  // Embed a crisp 18-day longest streak in the middle-late year and a 6-day current streak
  const longestStart = Math.max(120, totalDays - 135);
  const longestEnd = longestStart + 17;
  const currentStart = totalDays - 6;

  let totalContributions = 0;
  const dayEntries = allDays.map((day, idx) => {
    let count = 0;
    if (idx >= longestStart && idx <= longestEnd) {
      count = 2 + Math.floor(rand() * 7);
    } else if (idx >= currentStart) {
      count = 1 + Math.floor(rand() * 5);
    } else if (idx === longestStart - 1 || idx === longestEnd + 1 || idx === currentStart - 1) {
      count = 0;
    } else {
      const r = rand();
      if (r > 0.68) count = 1 + Math.floor(rand() * 2);
      if (r > 0.86) count = 3 + Math.floor(rand() * 4);
      if (r > 0.95) count = 7 + Math.floor(rand() * 5);
    }

    totalContributions += count;
    const levelIdx = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
    return {
      date: day.date,
      contributionCount: count,
      contributionLevel: LEVEL_NAMES[levelIdx],
      weekday: day.weekday,
    };
  });

  const weeks = [];
  for (let i = 0; i < dayEntries.length; i += 7) {
    weeks.push({ contributionDays: dayEntries.slice(i, i + 7) });
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 412,
      yearCommits: 318,
      prs: 24,
      issues: 14,
      stars: 19,
      repos: 15,
      followers: 28,
    },
    languages: [
      { name: "JavaScript", size: 410000, color: "#f1e05a", percentage: 41 },
      { name: "Python", size: 280000, color: "#3572A5", percentage: 28 },
      { name: "TypeScript", size: 150000, color: "#3178c6", percentage: 15 },
      { name: "PHP", size: 100000, color: "#4F5D95", percentage: 10 },
      { name: "HTML/CSS", size: 60000, color: "#e34c26", percentage: 6 },
    ],
    contributionCalendar: {
      totalContributions,
      weeks,
    },
  };
}
