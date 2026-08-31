import type { UserProfile, Exercise, WorkoutSet } from "@/generated/prisma/client";

export type UserContext = UserProfile & {
  userId: string;
};

export type GeneratedExercise = {
  exerciseId: string;
  order: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  targetRir: number | null;
  targetRpe: number | null;
};

export type GeneratedDay = {
  dayOfWeek: number;
  label: string;
  order: number;
  exercises: GeneratedExercise[];
};

export type GeneratedPlan = {
  name: string;
  days: GeneratedDay[];
};

export type WeightSuggestion = {
  action: "increase" | "maintain" | "decrease";
  suggestedWeightKg: number | null;
  reason: string;
};

export type PlateauInsight = {
  isPlateaued: boolean;
  sessionsAtSameWeight: number;
  message: string;
};

/**
 * Abstraction over "AI" decision points so the app is never locked into a
 * single provider. The default implementation (RulesProvider) is fully
 * deterministic and requires no external API — a generative backend can be
 * plugged in later behind the same interface for generateWorkoutPlan /
 * suggestExerciseReplacement without touching call sites.
 */
export interface AIProvider {
  generateWorkoutPlan(ctx: UserContext, exercisePool: Exercise[]): GeneratedPlan;
  suggestWeight(
    targetRepsMin: number,
    targetRepsMax: number,
    targetRir: number | null,
    history: WorkoutSet[]
  ): WeightSuggestion;
  suggestExerciseReplacement(
    exercise: Exercise,
    availablePool: Exercise[]
  ): Exercise[];
}
