"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");
  return session.user.id;
}

async function assertOwnsWorkoutExercise(userId: string, workoutExerciseId: string) {
  const we = await prisma.workoutExercise.findUnique({
    where: { id: workoutExerciseId },
    include: { workoutDay: { include: { program: true } } },
  });
  if (!we || we.workoutDay.program.userId !== userId) {
    throw new Error("Not authorized");
  }
  return we;
}

async function assertOwnsDay(userId: string, workoutDayId: string) {
  const day = await prisma.workoutDay.findUnique({
    where: { id: workoutDayId },
    include: { program: true },
  });
  if (!day || day.program.userId !== userId) {
    throw new Error("Not authorized");
  }
  return day;
}

export async function updateExerciseTargets(
  workoutExerciseId: string,
  data: {
    targetSets: number;
    targetRepsMin: number;
    targetRepsMax: number;
    restSeconds: number;
  }
) {
  const userId = await requireUserId();
  await assertOwnsWorkoutExercise(userId, workoutExerciseId);

  await prisma.workoutExercise.update({
    where: { id: workoutExerciseId },
    data: {
      targetSets: Math.max(1, Math.min(10, data.targetSets)),
      targetRepsMin: Math.max(1, Math.min(50, data.targetRepsMin)),
      targetRepsMax: Math.max(1, Math.min(50, data.targetRepsMax)),
      restSeconds: Math.max(0, Math.min(600, data.restSeconds)),
    },
  });

  revalidatePath("/programs");
}

export async function removeExercise(workoutExerciseId: string) {
  const userId = await requireUserId();
  await assertOwnsWorkoutExercise(userId, workoutExerciseId);

  // Soft-delete: a WorkoutExercise a user has already logged sets against
  // can't be hard-deleted without breaking that history (WorkoutSet has no
  // onDelete: Cascade here on purpose — deleting a program exercise must
  // never wipe past workout data).
  await prisma.workoutExercise.update({
    where: { id: workoutExerciseId },
    data: { removedAt: new Date() },
  });
  revalidatePath("/programs");
}

export async function addExercise(workoutDayId: string, exerciseId: string) {
  const userId = await requireUserId();
  await assertOwnsDay(userId, workoutDayId);

  const maxOrder = await prisma.workoutExercise.aggregate({
    where: { workoutDayId },
    _max: { order: true },
  });

  await prisma.workoutExercise.create({
    data: {
      workoutDayId,
      exerciseId,
      order: (maxOrder._max.order ?? -1) + 1,
      targetSets: 3,
      targetRepsMin: 8,
      targetRepsMax: 12,
      restSeconds: 90,
      targetRir: 2,
    },
  });

  revalidatePath("/programs");
}

export async function moveExercise(workoutDayId: string, workoutExerciseId: string, direction: "up" | "down") {
  const userId = await requireUserId();
  await assertOwnsDay(userId, workoutDayId);

  const exercises = await prisma.workoutExercise.findMany({
    where: { workoutDayId, removedAt: null },
    orderBy: { order: "asc" },
  });

  const index = exercises.findIndex((e) => e.id === workoutExerciseId);
  if (index === -1) return;
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (swapWith < 0 || swapWith >= exercises.length) return;

  await prisma.$transaction([
    prisma.workoutExercise.update({
      where: { id: exercises[index].id },
      data: { order: exercises[swapWith].order },
    }),
    prisma.workoutExercise.update({
      where: { id: exercises[swapWith].id },
      data: { order: exercises[index].order },
    }),
  ]);

  revalidatePath("/programs");
}
