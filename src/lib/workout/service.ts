import { prisma } from "@/lib/prisma";
import { checkAndRecordPRs } from "@/lib/prs/check-records";
import { checkPlateauForSession } from "@/lib/ai/check-plateau";
import { getWeekRange } from "./today";

export type ServiceResult = { error?: string; success?: boolean };
export type StartSessionResult = ServiceResult & { sessionId?: string };

export async function startWorkoutSession(
  userId: string,
  workoutDayId: string
): Promise<StartSessionResult> {
  const day = await prisma.workoutDay.findUnique({ where: { id: workoutDayId } });
  if (!day) return { error: "Workout day not found" };

  const { start, end } = getWeekRange();
  const existing = await prisma.workoutSession.findFirst({
    where: { userId, workoutDayId, completedAt: null, startedAt: { gte: start, lt: end } },
  });

  const session =
    existing ?? (await prisma.workoutSession.create({ data: { userId, workoutDayId } }));

  return { success: true, sessionId: session.id };
}

export type LogSetInput = {
  sessionId: string;
  workoutExerciseId: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  rir?: number | null;
  rpe?: number | null;
  notes?: string | null;
};

export async function logSet(userId: string, input: LogSetInput): Promise<ServiceResult> {
  const session = await prisma.workoutSession.findUnique({ where: { id: input.sessionId } });
  if (!session || session.userId !== userId) return { error: "Not authorized" };
  if (session.completedAt) return { error: "Workout already finished" };

  const existing = await prisma.workoutSet.findFirst({
    where: {
      sessionId: input.sessionId,
      workoutExerciseId: input.workoutExerciseId,
      setNumber: input.setNumber,
    },
  });

  const data = {
    weightKg: input.weightKg,
    reps: input.reps,
    rir: input.rir,
    rpe: input.rpe,
    notes: input.notes,
    completed: true,
  };

  if (existing) {
    await prisma.workoutSet.update({ where: { id: existing.id }, data });
  } else {
    await prisma.workoutSet.create({
      data: {
        sessionId: input.sessionId,
        workoutExerciseId: input.workoutExerciseId,
        setNumber: input.setNumber,
        ...data,
      },
    });
  }

  return { success: true };
}

export async function finishWorkoutSession(
  userId: string,
  sessionId: string
): Promise<ServiceResult> {
  const session = await prisma.workoutSession.findUnique({ where: { id: sessionId } });
  if (!session || session.userId !== userId) return { error: "Not authorized" };
  if (session.completedAt) return { error: "Workout already finished" };

  const completedAt = new Date();
  const durationSec = Math.round((completedAt.getTime() - session.startedAt.getTime()) / 1000);

  await prisma.workoutSession.update({
    where: { id: sessionId },
    data: { completedAt, durationSec },
  });

  await checkAndRecordPRs(userId, sessionId);
  await checkPlateauForSession(userId, sessionId);

  return { success: true };
}
