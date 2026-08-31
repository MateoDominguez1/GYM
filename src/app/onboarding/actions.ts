"use server";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { onboardingSchema, type OnboardingInput } from "@/lib/validations/onboarding";
import { aiProvider } from "@/lib/ai/rules-provider";

export type OnboardingResult = { error: string } | { success: true };

export async function completeOnboarding(
  input: OnboardingInput
): Promise<OnboardingResult> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;
  const userId = session.user.id;

  const profile = await prisma.userProfile.upsert({
    where: { userId },
    update: {
      age: data.age,
      sex: data.sex,
      heightCm: data.heightCm,
      weightKg: data.weightKg,
      weightGoalKg: data.weightGoalKg,
      level: data.level,
      primaryGoal: data.primaryGoal,
      secondaryGoals: data.secondaryGoals,
      daysPerWeek: data.daysPerWeek,
      trainingDays: data.trainingDays,
      sessionDurationMin: data.sessionDurationMin,
      equipment: data.equipment,
      favoriteExerciseIds: data.favoriteExerciseIds,
      excludedExerciseIds: data.excludedExerciseIds,
      priorityMuscles: data.priorityMuscles,
      cardioPreference: data.cardioPreference,
      rirRpeMode: data.rirRpeMode,
      limitations: data.limitations,
      onboardingCompletedAt: new Date(),
    },
    create: {
      userId,
      age: data.age,
      sex: data.sex,
      heightCm: data.heightCm,
      weightKg: data.weightKg,
      weightGoalKg: data.weightGoalKg,
      level: data.level,
      primaryGoal: data.primaryGoal,
      secondaryGoals: data.secondaryGoals,
      daysPerWeek: data.daysPerWeek,
      trainingDays: data.trainingDays,
      sessionDurationMin: data.sessionDurationMin,
      equipment: data.equipment,
      favoriteExerciseIds: data.favoriteExerciseIds,
      excludedExerciseIds: data.excludedExerciseIds,
      priorityMuscles: data.priorityMuscles,
      cardioPreference: data.cardioPreference,
      rirRpeMode: data.rirRpeMode,
      limitations: data.limitations,
      onboardingCompletedAt: new Date(),
    },
  });

  await prisma.weightEntry.create({
    data: { userId, weightKg: data.weightKg },
  });

  const exercisePool = await prisma.exercise.findMany();
  const plan = aiProvider.generateWorkoutPlan({ ...profile, userId }, exercisePool);

  const existingActiveProgram = await prisma.workoutProgram.findFirst({
    where: { userId, active: true },
  });
  if (existingActiveProgram) {
    await prisma.workoutProgram.update({
      where: { id: existingActiveProgram.id },
      data: { active: false },
    });
  }

  await prisma.workoutProgram.create({
    data: {
      userId,
      name: plan.name,
      active: true,
      source: "AI",
      days: {
        create: plan.days.map((day) => ({
          dayOfWeek: day.dayOfWeek,
          label: day.label,
          order: day.order,
          exercises: {
            create: day.exercises.map((ex) => ({
              exerciseId: ex.exerciseId,
              order: ex.order,
              targetSets: ex.targetSets,
              targetRepsMin: ex.targetRepsMin,
              targetRepsMax: ex.targetRepsMax,
              restSeconds: ex.restSeconds,
              targetRir: ex.targetRir,
              targetRpe: ex.targetRpe,
            })),
          },
        })),
      },
    },
  });

  redirect("/dashboard");
}
