const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${MONTHS[m - 1]} ${d}`;
}

export function formatDateRange(startIso, endIso, includeYear = false) {
  if (!startIso || !endIso) return "No streak yet";
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  if (startIso === endIso) {
    return includeYear ? `${MONTHS[sm - 1]} ${sd}, ${sy}` : `${MONTHS[sm - 1]} ${sd}`;
  }
  if (includeYear || sy !== ey) {
    return `${MONTHS[sm - 1]} ${sd}, ${sy} - ${MONTHS[em - 1]} ${ed}, ${ey}`;
  }
  return `${MONTHS[sm - 1]} ${sd} - ${MONTHS[em - 1]} ${ed}`;
}

export function computeStreakStats(calendar) {
  const weeks = calendar?.weeks ?? [];
  const days = [];
  for (const week of weeks) {
    for (const day of week.contributionDays ?? []) {
      days.push(day);
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  if (days.length === 0) {
    return {
      totalContributions: calendar?.totalContributions ?? 0,
      rangeStart: "",
      rangeEnd: "",
      currentStreak: { length: 0, startDate: "", endDate: "" },
      longestStreak: { length: 0, startDate: "", endDate: "", dates: [] },
    };
  }

  const totalFromDays = days.reduce((acc, d) => acc + (d.contributionCount ?? 0), 0);
  const totalContributions = calendar?.totalContributions ?? totalFromDays;

  // Longest streak across the calendar (tie-breaks toward more recent streak)
  let best = { length: 0, startDate: "", endDate: "", dates: [] };
  let curRun = [];

  for (const day of days) {
    if ((day.contributionCount ?? 0) > 0) {
      curRun.push(day.date);
      if (curRun.length >= best.length) {
        best = {
          length: curRun.length,
          startDate: curRun[0],
          endDate: curRun[curRun.length - 1],
          dates: [...curRun],
        };
      }
    } else {
      curRun = [];
    }
  }

  // Current streak: walk backwards from last day (or yesterday if last day has 0 contributions)
  let idx = days.length - 1;
  if ((days[idx]?.contributionCount ?? 0) === 0 && idx > 0 && (days[idx - 1]?.contributionCount ?? 0) > 0) {
    idx -= 1;
  }

  let currentStreak = { length: 0, startDate: "", endDate: "" };
  if (idx >= 0 && (days[idx]?.contributionCount ?? 0) > 0) {
    const endDate = days[idx].date;
    let startIdx = idx;
    while (startIdx > 0 && (days[startIdx - 1]?.contributionCount ?? 0) > 0) {
      startIdx -= 1;
    }
    currentStreak = {
      length: idx - startIdx + 1,
      startDate: days[startIdx].date,
      endDate,
    };
  }

  return {
    totalContributions,
    rangeStart: days[0].date,
    rangeEnd: days[days.length - 1].date,
    currentStreak,
    longestStreak: best,
  };
}
