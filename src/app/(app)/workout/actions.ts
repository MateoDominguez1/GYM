"use server";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAndRecordPRs } from "@/lib/prs/check-records";
import { checkPlateauForSession } from "@/lib/ai/check-plateau";
import { getWeekRange } from "@/lib/workout/today";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

export async function startWorkoutSession(workoutDayId: string) {
  const userId = await requireUserId();

  const day = await prisma.workoutDay.findUnique({ where: { id: workoutDayId } });
  if (!day) throw new Error("Workout day not found");

  const { start, end } = getWeekRange();
  const existing = await prisma.workoutSession.findFirst({
    where: {
      userId,
      workoutDayId,
      completedAt: null,
      startedAt: { gte: start, lt: end },
    },
  });

  const session =
    existing ??
    (await prisma.workoutSession.create({
      data: { userId, workoutDayId },
    }));

  redirect(`/workout/${session.id}`);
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

export async function logSet(input: LogSetInput) {
  const userId = await requireUserId();

  const session = await prisma.workoutSession.findUnique({
    where: { id: input.sessionId },
  });
  if (!session || session.userId !== userId) {
    throw new Error("Not authorized");
  }

  const existing = await prisma.workoutSet.findFirst({
    where: {
      sessionId: input.sessionId,
      workoutExerciseId: input.workoutExerciseId,
      setNumber: input.setNumber,
    },
  });

  if (existing) {
    await prisma.workoutSet.update({
      where: { id: existing.id },
      data: {
        weightKg: input.weightKg,
        reps: input.reps,
        rir: input.rir,
        rpe: input.rpe,
        notes: input.notes,
        completed: true,
      },
    });
  } else {
    await prisma.workoutSet.create({
      data: {
        sessionId: input.sessionId,
        workoutExerciseId: input.workoutExerciseId,
        setNumber: input.setNumber,
        weightKg: input.weightKg,
        reps: input.reps,
        rir: input.rir,
        rpe: input.rpe,
        notes: input.notes,
        completed: true,
      },
    });
  }
}

export async function finishWorkoutSession(sessionId: string) {
  const userId = await requireUserId();

  const session = await prisma.workoutSession.findUnique({
    where: { id: sessionId },
  });
  if (!session || session.userId !== userId) {
    throw new Error("Not authorized");
  }

  const completedAt = new Date();
  const durationSec = Math.round(
    (completedAt.getTime() - session.startedAt.getTime()) / 1000
  );

  await prisma.workoutSession.update({
    where: { id: sessionId },
    data: { completedAt, durationSec },
  });

  await checkAndRecordPRs(userId, sessionId);
  await checkPlateauForSession(userId, sessionId);

  redirect(`/workout/${sessionId}/summary`);
}
