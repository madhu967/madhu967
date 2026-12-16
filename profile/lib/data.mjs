import fs from 'node:fs/promises';
import path from 'node:path';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSampleData(config) {
  const rng = mulberry32(967);
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);

  // Start on a Sunday ~52 weeks ago so columns align cleanly like GitHub's calendar
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - start.getUTCDay());

  const weeks = [];
  let cursor = new Date(start);
  let totalContributions = 0;
  let dayIdx = 0;

  while (cursor <= end) {
    const days = [];
    for (let dow = 0; dow < 7 && cursor <= end; dow++) {
      const iso = cursor.toISOString().slice(0, 10);
      // Plant a clear 19-day longest streak and a 5-day current streak at the end
      const daysFromEnd = Math.round((end - cursor) / 86400000);
      let count = 0;
      if (daysFromEnd <= 4) {
        count = 2 + Math.floor(rng() * 5);
      } else if (dayIdx >= 210 && dayIdx <= 228) {
        count = 3 + Math.floor(rng() * 7);
      } else if (rng() > 0.36) {
        count = 1 + Math.floor(rng() * 6);
      }
      totalContributions += count;
      days.push({ date: iso, contributionCount: count });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      dayIdx++;
    }
    weeks.push({ contributionDays: days });
  }

  return {
    isSample: true,
    username: config.username,
    stats: {
      commits: 342,
      pullRequests: 24,
      issues: 14,
      stars: 16,
      repos: 28,
      followers: 18,
      totalContributions,
    },
    calendar: { totalContributions, weeks },
    languages: [
      { name: 'JavaScript', size: 482000 },
      { name: 'Python', size: 246000 },
      { name: 'TypeScript', size: 158000 },
      { name: 'Java', size: 74000 },
      { name: 'CSS', size: 52000 },
    ],
  };
}

export function computeStreakMetrics(calendar) {
  const days = [];
  for (const week of calendar?.weeks ?? []) {
    for (const day of week.contributionDays ?? []) {
      days.push({
        date: day.date,
        count: day.contributionCount ?? 0,
      });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  let longest = { count: 0, startDate: null, endDate: null };
  let run = { count: 0, startDate: null, endDate: null };

  for (const d of days) {
    if (d.count > 0) {
      if (run.count === 0) run.startDate = d.date;
      run.count += 1;
      run.endDate = d.date;
      if (run.count >= longest.count) {
        longest = { ...run };
      }
    } else {
      run = { count: 0, startDate: null, endDate: null };
    }
  }

  // Current streak: include today if >0, otherwise check starting from yesterday
  let current = { count: 0, startDate: null, endDate: null };
  if (days.length > 0) {
    let idx = days.length - 1;
    if (days[idx].count === 0 && idx > 0 && days[idx - 1].count > 0) {
      idx -= 1;
    }
    while (idx >= 0 && days[idx].count > 0) {
      current.count += 1;
      current.startDate = days[idx].date;
      if (!current.endDate) current.endDate = days[idx].date;
      idx -= 1;
    }
  }

  const maxCount = Math.max(1, ...days.map((d) => d.count));
  const longestSet = new Set();
  if (longest.startDate && longest.endDate) {
    for (const d of days) {
      if (d.date >= longest.startDate && d.date <= longest.endDate) {
        longestSet.add(d.date);
      }
    }
  }

  return {
    days,
    maxCount,
    totalContributions: calendar?.totalContributions ?? days.reduce((s, d) => s + d.count, 0),
    firstDate: days[0]?.date ?? '',
    lastDate: days[days.length - 1]?.date ?? '',
    longestStreak: longest,
    currentStreak: current,
    longestSet,
  };
}

export async function loadProfileData(profileDir, config) {
  const dataPath = path.join(profileDir, 'data', 'github.json');
  try {
    const raw = await fs.readFile(dataPath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      isSample: false,
      ...parsed,
      streak: computeStreakMetrics(parsed.calendar),
    };
  } catch {
    const sample = buildSampleData(config);
    return {
      ...sample,
      streak: computeStreakMetrics(sample.calendar),
    };
  }
}
