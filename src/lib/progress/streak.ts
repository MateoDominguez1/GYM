import { prisma } from "@/lib/prisma";
import { getWeekRange } from "@/lib/workout/today";

/**
 * Counts consecutive weeks (most recent first) where completed workouts met
 * the weekly goal. The current week only counts once the goal is already
 * met — an in-progress week that hasn't hit the goal yet doesn't break the
 * streak, it just isn't counted yet either.
 */
export async function computeWorkoutStreak(userId: string, weeklyGoal: number): Promise<number> {
  if (weeklyGoal <= 0) return 0;

  let streak = 0;
  let weekOffset = 0;

  while (streak < 104) {
    const { start, end } = getWeekRange(
      new Date(new Date().setDate(new Date().getDate() + weekOffset * 7))
    );
    const count = await prisma.workoutSession.count({
      where: { userId, completedAt: { gte: start, lt: end } },
    });

    if (weekOffset === 0) {
      if (count < weeklyGoal) {
        weekOffset -= 1;
        continue;
      }
    } else if (count < weeklyGoal) {
      break;
    }

    streak += 1;
    weekOffset -= 1;
  }

  return streak;
}
