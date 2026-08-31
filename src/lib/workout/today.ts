import { prisma } from "@/lib/prisma";

export async function getActiveProgram(userId: string) {
  return prisma.workoutProgram.findFirst({
    where: { userId, active: true },
    include: {
      days: {
        orderBy: { order: "asc" },
        include: {
          exercises: {
            where: { removedAt: null },
            orderBy: { order: "asc" },
            include: { exercise: true },
          },
        },
      },
    },
  });
}

export async function getTodaysWorkoutDay(userId: string) {
  const program = await getActiveProgram(userId);
  if (!program) return null;

  const todayDow = new Date().getDay();
  const day = program.days.find((d) => d.dayOfWeek === todayDow);
  return day ? { program, day } : { program, day: null };
}

export function getWeekRange(date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { start, end };
}
