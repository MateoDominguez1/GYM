import { describe, expect, it } from "vitest";
import { RulesProvider, detectPlateau } from "./rules-provider";
import type { Exercise, WorkoutSet } from "@/generated/prisma/client";

function fakeSet(overrides: Partial<WorkoutSet>): WorkoutSet {
  return {
    id: "set_1",
    sessionId: "session_1",
    workoutExerciseId: "we_1",
    setNumber: 1,
    weightKg: 80,
    reps: 8,
    rir: 2,
    rpe: null,
    completed: true,
    notes: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function fakeExercise(overrides: Partial<Exercise>): Exercise {
  return {
    id: "ex_1",
    name: "Test Exercise",
    categoryId: null,
    muscleGroups: [],
    equipment: [],
    videoUrl: null,
    defaultTempo: null,
    isCustom: false,
    createdByUserId: null,
    createdAt: new Date(),
    ...overrides,
  };
}

describe("suggestWeight", () => {
  const provider = new RulesProvider();

  it("suggests starting light when there is no history", () => {
    const result = provider.suggestWeight(8, 12, 2, []);
    expect(result.action).toBe("maintain");
    expect(result.suggestedWeightKg).toBeNull();
  });

  it("suggests an increase when every set hit the rep ceiling with RIR to spare", () => {
    const history = [
      fakeSet({ weightKg: 80, reps: 12, rir: 3 }),
      fakeSet({ weightKg: 80, reps: 13, rir: 3 }),
    ];
    const result = provider.suggestWeight(8, 12, 2, history);
    expect(result.action).toBe("increase");
    expect(result.suggestedWeightKg).toBe(82.5);
  });

  it("maintains weight when a set missed the rep floor", () => {
    const history = [
      fakeSet({ weightKg: 80, reps: 6, rir: 0 }),
      fakeSet({ weightKg: 80, reps: 8, rir: 1 }),
    ];
    const result = provider.suggestWeight(8, 12, 2, history);
    expect(result.action).toBe("maintain");
    expect(result.suggestedWeightKg).toBe(80);
  });

  it("maintains weight when in range but not yet at the rep ceiling", () => {
    const history = [
      fakeSet({ weightKg: 80, reps: 9, rir: 2 }),
      fakeSet({ weightKg: 80, reps: 8, rir: 2 }),
    ];
    const result = provider.suggestWeight(8, 12, 2, history);
    expect(result.action).toBe("maintain");
    expect(result.suggestedWeightKg).toBe(80);
  });
});

describe("detectPlateau", () => {
  it("does not flag a plateau below the session threshold", () => {
    expect(detectPlateau(3).isPlateaued).toBe(false);
  });

  it("flags a plateau at the session threshold", () => {
    const result = detectPlateau(4);
    expect(result.isPlateaued).toBe(true);
    expect(result.message).toContain("4 sessions");
  });
});

describe("generateWorkoutPlan", () => {
  const provider = new RulesProvider();

  const pool: Exercise[] = [
    fakeExercise({ id: "bench", name: "Bench Press", muscleGroups: ["chest"], equipment: ["BARBELL"] }),
    fakeExercise({ id: "incline", name: "Incline Press", muscleGroups: ["chest"], equipment: ["DUMBBELLS"] }),
    fakeExercise({ id: "ohp", name: "Overhead Press", muscleGroups: ["shoulders"], equipment: ["BARBELL"] }),
    fakeExercise({ id: "row", name: "Barbell Row", muscleGroups: ["back"], equipment: ["BARBELL"] }),
    fakeExercise({ id: "pulldown", name: "Lat Pulldown", muscleGroups: ["back"], equipment: ["MACHINES"] }),
    fakeExercise({ id: "curl", name: "Bicep Curl", muscleGroups: ["biceps"], equipment: ["DUMBBELLS"] }),
    fakeExercise({ id: "squat", name: "Back Squat", muscleGroups: ["quads"], equipment: ["BARBELL"] }),
    fakeExercise({ id: "legpress", name: "Leg Press", muscleGroups: ["quads"], equipment: ["MACHINES"] }),
    fakeExercise({ id: "rdl", name: "Romanian Deadlift", muscleGroups: ["hamstrings"], equipment: ["BARBELL"] }),
    fakeExercise({ id: "calf", name: "Calf Raise", muscleGroups: ["calves"], equipment: ["MACHINES"] }),
  ];

  it("builds a Push/Pull/Legs split for an intermediate lifter training 3 days", () => {
    const plan = provider.generateWorkoutPlan(
      {
        userId: "u1",
        id: "profile_1",
        age: 28,
        sex: "MALE",
        heightCm: 178,
        weightKg: 80,
        weightGoalKg: 75,
        level: "INTERMEDIATE",
        primaryGoal: "GAIN_MUSCLE",
        secondaryGoals: [],
        daysPerWeek: 3,
        trainingDays: [1, 3, 5],
        sessionDurationMin: 60,
        equipment: ["FULL_GYM"],
        favoriteExerciseIds: [],
        excludedExerciseIds: [],
        priorityMuscles: [],
        cardioPreference: false,
        limitations: null,
        rirRpeMode: "RIR",
        unitPreference: "KG",
        onboardingCompletedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      pool
    );

    expect(plan.days).toHaveLength(3);
    expect(plan.days.map((d) => d.label)).toEqual(["Push", "Pull", "Legs"]);

    const allExerciseIds = plan.days.flatMap((d) => d.exercises.map((e) => e.exerciseId));
    expect(new Set(allExerciseIds).size).toBe(allExerciseIds.length);
  });

  it("never assigns excluded exercises", () => {
    const plan = provider.generateWorkoutPlan(
      {
        userId: "u1",
        id: "profile_1",
        age: 28,
        sex: "MALE",
        heightCm: 178,
        weightKg: 80,
        weightGoalKg: 75,
        level: "BEGINNER",
        primaryGoal: "GAIN_MUSCLE",
        secondaryGoals: [],
        daysPerWeek: 3,
        trainingDays: [1, 3, 5],
        sessionDurationMin: 60,
        equipment: ["FULL_GYM"],
        favoriteExerciseIds: [],
        excludedExerciseIds: ["bench"],
        priorityMuscles: [],
        cardioPreference: false,
        limitations: null,
        rirRpeMode: "RIR",
        unitPreference: "KG",
        onboardingCompletedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      pool
    );

    const allExerciseIds = plan.days.flatMap((d) => d.exercises.map((e) => e.exerciseId));
    expect(allExerciseIds).not.toContain("bench");
  });
});
