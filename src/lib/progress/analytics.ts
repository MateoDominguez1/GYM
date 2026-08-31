import { prisma } from "@/lib/prisma";

function estimate1RM(weightKg: number, reps: number): number {
  return weightKg * (1 + reps / 30);
}

function startOfWeek(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().slice(0, 10);
}

export async function getWeightHistory(userId: string, days = 90) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const entries = await prisma.weightEntry.findMany({
    where: { userId, loggedAt: { gte: since } },
    orderBy: { loggedAt: "asc" },
  });
  return entries.map((e) => ({
    date: e.loggedAt.toISOString().slice(0, 10),
    weightKg: e.weightKg,
  }));
}

export async function getMeasurementHistory(userId: string) {
  const entries = await prisma.bodyMeasurement.findMany({
    where: { userId },
    orderBy: { loggedAt: "asc" },
  });

  const byType = new Map<string, { date: string; valueCm: number }[]>();
  for (const e of entries) {
    const key = e.type === "CUSTOM" ? e.customLabel || "Custom" : e.type;
    const list = byType.get(key) ?? [];
    list.push({ date: e.loggedAt.toISOString().slice(0, 10), valueCm: e.valueCm });
    byType.set(key, list);
  }
  return Object.fromEntries(byType);
}

export async function getStrengthHistory(userId: string, limit = 3) {
  const priorityNames = ["Barbell Bench Press", "Back Squat", "Deadlift", "Barbell Shoulder Press"];

  const trainedExercises = await prisma.exercise.findMany({
    where: {
      workoutExercises: {
        some: { sets: { some: { session: { userId, completedAt: { not: null } } } } },
      },
    },
  });

  const chosen = [
    ...trainedExercises.filter((e) => priorityNames.includes(e.name)),
    ...trainedExercises.filter((e) => !priorityNames.includes(e.name)),
  ].slice(0, limit);

  const result: Record<string, { date: string; estimated1RM: number }[]> = {};

  for (const exercise of chosen) {
    const sets = await prisma.workoutSet.findMany({
      where: {
        completed: true,
        workoutExercise: { exerciseId: exercise.id },
        session: { userId, completedAt: { not: null } },
      },
      include: { session: true },
      orderBy: { session: { startedAt: "asc" } },
    });

    const bySession = new Map<string, number>();
    for (const set of sets) {
      const date = set.session.startedAt.toISOString().slice(0, 10);
      const value = estimate1RM(set.weightKg, set.reps);
      bySession.set(date, Math.max(bySession.get(date) ?? 0, value));
    }

    result[exercise.name] = Array.from(bySession.entries()).map(([date, estimated1RM]) => ({
      date,
      estimated1RM: Math.round(estimated1RM * 10) / 10,
    }));
  }

  return result;
}

export async function getWeeklyVolume(userId: string, weeks = 8) {
  const since = new Date();
  since.setDate(since.getDate() - weeks * 7);

  const sets = await prisma.workoutSet.findMany({
    where: {
      completed: true,
      session: { userId, completedAt: { not: null }, startedAt: { gte: since } },
    },
    include: { session: true },
  });

  const byWeek = new Map<string, number>();
  for (const set of sets) {
    const week = startOfWeek(set.session.startedAt);
    byWeek.set(week, (byWeek.get(week) ?? 0) + set.weightKg * set.reps);
  }

  return Array.from(byWeek.entries())
    .map(([week, volume]) => ({ week, volume: Math.round(volume) }))
    .sort((a, b) => a.week.localeCompare(b.week));
}

export async function getWeeklyFrequency(userId: string, weeks = 8) {
  const since = new Date();
  since.setDate(since.getDate() - weeks * 7);

  const sessions = await prisma.workoutSession.findMany({
    where: { userId, completedAt: { gte: since } },
  });

  const byWeek = new Map<string, number>();
  for (const s of sessions) {
    const week = startOfWeek(s.startedAt);
    byWeek.set(week, (byWeek.get(week) ?? 0) + 1);
  }

  return Array.from(byWeek.entries())
    .map(([week, workouts]) => ({ week, workouts }))
    .sort((a, b) => a.week.localeCompare(b.week));
}

export async function getMuscleGroupVolume(userId: string, days = 28) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const sets = await prisma.workoutSet.findMany({
    where: {
      completed: true,
      session: { userId, completedAt: { not: null }, startedAt: { gte: since } },
    },
    include: { workoutExercise: { include: { exercise: true } } },
  });

  const byMuscle = new Map<string, number>();
  for (const set of sets) {
    const volume = set.weightKg * set.reps;
    for (const muscle of set.workoutExercise.exercise.muscleGroups) {
      byMuscle.set(muscle, (byMuscle.get(muscle) ?? 0) + volume);
    }
  }

  return Array.from(byMuscle.entries())
    .map(([muscle, volume]) => ({ muscle, volume: Math.round(volume) }))
    .sort((a, b) => b.volume - a.volume);
}
