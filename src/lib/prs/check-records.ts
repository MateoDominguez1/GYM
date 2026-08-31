import { prisma } from "@/lib/prisma";
import type { PRType } from "@/generated/prisma/client";

const PR_TYPES: PRType[] = ["MAX_WEIGHT", "MAX_REPS", "MAX_VOLUME", "ESTIMATED_1RM"];

function estimate1RM(weightKg: number, reps: number): number {
  return weightKg * (1 + reps / 30);
}

export type NewPR = {
  exerciseId: string;
  exerciseName: string;
  type: PRType;
  value: number;
};

export async function checkAndRecordPRs(
  userId: string,
  sessionId: string
): Promise<NewPR[]> {
  const sets = await prisma.workoutSet.findMany({
    where: { sessionId, completed: true },
    include: { workoutExercise: { include: { exercise: true } } },
  });
  if (sets.length === 0) return [];

  const byExercise = new Map<string, typeof sets>();
  for (const set of sets) {
    const exerciseId = set.workoutExercise.exerciseId;
    const list = byExercise.get(exerciseId) ?? [];
    list.push(set);
    byExercise.set(exerciseId, list);
  }

  const newPRs: NewPR[] = [];

  for (const [exerciseId, exerciseSets] of byExercise) {
    const exerciseName = exerciseSets[0].workoutExercise.exercise.name;

    const candidates: Record<PRType, number> = {
      MAX_WEIGHT: Math.max(...exerciseSets.map((s) => s.weightKg)),
      MAX_REPS: Math.max(...exerciseSets.map((s) => s.reps)),
      MAX_VOLUME: exerciseSets.reduce((sum, s) => sum + s.weightKg * s.reps, 0),
      ESTIMATED_1RM: Math.max(
        ...exerciseSets.map((s) => estimate1RM(s.weightKg, s.reps))
      ),
    };

    const existingRecords = await prisma.personalRecord.findMany({
      where: { userId, exerciseId, type: { in: PR_TYPES } },
    });

    for (const type of PR_TYPES) {
      const value = candidates[type];
      const existing = existingRecords.find((r) => r.type === type);

      if (!existing || value > existing.value) {
        await prisma.personalRecord.create({
          data: { userId, exerciseId, type, value, sessionId },
        });
        newPRs.push({ exerciseId, exerciseName, type, value });
      }
    }
  }

  return newPRs;
}
