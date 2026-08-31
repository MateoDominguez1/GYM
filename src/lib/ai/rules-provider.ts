import type { Exercise, WorkoutSet } from "@/generated/prisma/client";
import type {
  AIProvider,
  GeneratedDay,
  GeneratedPlan,
  UserContext,
  WeightSuggestion,
} from "./types";
import { getSplitTemplate } from "./split-templates";
import { getGoalScheme } from "./goal-schemes";

const WEIGHT_INCREMENT_KG = 2.5;
const PLATEAU_SESSION_THRESHOLD = 4;

function exerciseMatchesEquipment(exercise: Exercise, userEquipment: string[]): boolean {
  if (userEquipment.length === 0) return true;
  if (exercise.equipment.includes("BODYWEIGHT")) return true;
  return exercise.equipment.some((eq) => userEquipment.includes(eq));
}

function pickExercisesForDay(
  pool: Exercise[],
  categories: string[],
  count: number,
  favoriteIds: string[],
  priorityMuscles: string[],
  usageCount: Map<string, number>
): Exercise[] {
  const chosen: Exercise[] = [];

  // Relies on the seed convention that every exercise's muscleGroups
  // includes its own category name in lowercase (see prisma/seed-data.ts).
  const candidatesByCategory = categories.map((category) =>
    pool.filter((e) => e.muscleGroups.includes(category.toLowerCase()))
  );

  // Prefer favorites and priority muscles; heavily penalize exercises
  // already used elsewhere in the week so the program favors variety, but
  // still allow reuse (rather than leaving a day short) when a category's
  // pool is small.
  const rank = (e: Exercise) => {
    let score = 0;
    if (favoriteIds.includes(e.id)) score += 10;
    if (e.muscleGroups.some((m) => priorityMuscles.includes(m))) score += 5;
    score -= (usageCount.get(e.id) ?? 0) * 20;
    return score;
  };

  let categoryIndex = 0;
  let guard = 0;
  while (chosen.length < count && guard < count * categories.length * 2) {
    guard += 1;
    const categoryPool = candidatesByCategory[categoryIndex % candidatesByCategory.length];
    categoryIndex += 1;

    const candidate = categoryPool
      .filter((e) => !chosen.some((c) => c.id === e.id))
      .sort((a, b) => rank(b) - rank(a))[0];

    if (candidate) {
      chosen.push(candidate);
      usageCount.set(candidate.id, (usageCount.get(candidate.id) ?? 0) + 1);
    }

    if (categoryIndex >= categories.length * count && chosen.length < count) break;
  }

  return chosen;
}

export class RulesProvider implements AIProvider {
  generateWorkoutPlan(ctx: UserContext, exercisePool: Exercise[]): GeneratedPlan {
    const eligiblePool = exercisePool.filter(
      (e) =>
        !ctx.excludedExerciseIds.includes(e.id) &&
        exerciseMatchesEquipment(e, ctx.equipment)
    );

    const daysPerWeek = ctx.daysPerWeek ?? 3;
    const template = getSplitTemplate(daysPerWeek, ctx.level ?? null);
    const scheme = getGoalScheme(ctx.primaryGoal);

    const exerciseCount = Math.min(
      Math.max(Math.round((ctx.sessionDurationMin ?? 60) / 10), 4),
      8
    );

    const trainingDays =
      ctx.trainingDays.length === template.length
        ? ctx.trainingDays
        : template.map((_, i) => i);

    const usageCount = new Map<string, number>();
    const days: GeneratedDay[] = template.map((dayTemplate, index) => {
      const dayExercises = pickExercisesForDay(
        eligiblePool,
        dayTemplate.categories,
        exerciseCount,
        ctx.favoriteExerciseIds,
        ctx.priorityMuscles,
        usageCount
      );

      return {
        dayOfWeek: trainingDays[index] ?? index,
        label: dayTemplate.label,
        order: index,
        exercises: dayExercises.map((exercise, order) => ({
          exerciseId: exercise.id,
          order,
          targetSets: scheme.sets,
          targetRepsMin: scheme.repsMin,
          targetRepsMax: scheme.repsMax,
          restSeconds: scheme.restSeconds,
          targetRir: ctx.rirRpeMode === "RIR" ? scheme.rir : null,
          targetRpe: ctx.rirRpeMode === "RPE" ? 10 - scheme.rir : null,
        })),
      };
    });

    return {
      name: `${ctx.primaryGoal ?? "Custom"} plan`,
      days,
    };
  }

  suggestWeight(
    targetRepsMin: number,
    targetRepsMax: number,
    targetRir: number | null,
    history: WorkoutSet[]
  ): WeightSuggestion {
    if (history.length === 0) {
      return {
        action: "maintain",
        suggestedWeightKg: null,
        reason: "No previous data for this exercise yet — start with a comfortable weight and record it.",
      };
    }

    const lastSession = history[0];
    const lastWeight = lastSession.weightKg;

    const hitRepCeiling = history.every((s) => s.reps >= targetRepsMax);
    const easyEffort =
      targetRir === null || history.every((s) => (s.rir ?? targetRir) >= targetRir);
    const missedFloor = history.some((s) => s.reps < targetRepsMin);

    if (hitRepCeiling && easyEffort) {
      return {
        action: "increase",
        suggestedWeightKg: lastWeight + WEIGHT_INCREMENT_KG,
        reason: `You hit ${targetRepsMax}+ reps across all sets with room to spare — try ${lastWeight + WEIGHT_INCREMENT_KG}kg next session.`,
      };
    }

    if (missedFloor) {
      return {
        action: "maintain",
        suggestedWeightKg: lastWeight,
        reason: `You didn't reach ${targetRepsMin} reps on every set — keep the same weight and focus on completing the range.`,
      };
    }

    return {
      action: "maintain",
      suggestedWeightKg: lastWeight,
      reason: "You're in range but not yet at the rep ceiling — keep the weight and aim for more reps.",
    };
  }

  suggestExerciseReplacement(exercise: Exercise, availablePool: Exercise[]): Exercise[] {
    return availablePool
      .filter(
        (e) =>
          e.id !== exercise.id &&
          e.muscleGroups.some((m) => exercise.muscleGroups.includes(m))
      )
      .slice(0, 5);
  }
}

export function detectPlateau(sessionsSameWeight: number): {
  isPlateaued: boolean;
  message: string;
} {
  const isPlateaued = sessionsSameWeight >= PLATEAU_SESSION_THRESHOLD;
  return {
    isPlateaued,
    message: isPlateaued
      ? `You've been stuck at the same weight for ${sessionsSameWeight} sessions. Consider a slight deload and rebuilding your reps.`
      : "",
  };
}

export const aiProvider: AIProvider = new RulesProvider();
