type Entry = { weightKg: number; loggedAt: Date };

export type WeightTrend = {
  latest: number | null;
  weeklyAverage: number | null;
  direction: "up" | "down" | "stable" | null;
  changeSincePriorWeek: number | null;
};

/**
 * Compares the average of the last 7 days against the prior 7 days rather
 * than day-to-day deltas, so a single high-sodium meal or water fluctuation
 * doesn't read as "progress" or "regression".
 */
export function computeWeightTrend(entries: Entry[]): WeightTrend {
  if (entries.length === 0) {
    return { latest: null, weeklyAverage: null, direction: null, changeSincePriorWeek: null };
  }

  const sorted = [...entries].sort((a, b) => b.loggedAt.getTime() - a.loggedAt.getTime());
  const latest = sorted[0].weightKg;

  const now = sorted[0].loggedAt;
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const lastWeek = sorted.filter((e) => e.loggedAt >= oneWeekAgo);
  const priorWeek = sorted.filter((e) => e.loggedAt >= twoWeeksAgo && e.loggedAt < oneWeekAgo);

  const avg = (list: Entry[]) =>
    list.length ? list.reduce((sum, e) => sum + e.weightKg, 0) / list.length : null;

  const weeklyAverage = avg(lastWeek) ?? latest;
  const priorAverage = avg(priorWeek);

  if (priorAverage === null) {
    return { latest, weeklyAverage, direction: null, changeSincePriorWeek: null };
  }

  const change = weeklyAverage - priorAverage;
  const direction = Math.abs(change) < 0.2 ? "stable" : change > 0 ? "up" : "down";

  return { latest, weeklyAverage, direction, changeSincePriorWeek: change };
}
