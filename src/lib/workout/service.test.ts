import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { startWorkoutSession, logSet, finishWorkoutSession } from "./service";

describe("workout service", () => {
  let userId: string;
  let otherUserId: string;
  let exerciseId: string;
  let workoutDayId: string;
  let workoutExerciseId: string;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: { email: `wk-${Date.now()}@example.com`, passwordHash: "x" },
    });
    userId = user.id;

    const other = await prisma.user.create({
      data: { email: `wk-other-${Date.now()}@example.com`, passwordHash: "x" },
    });
    otherUserId = other.id;

    const exercise = await prisma.exercise.create({
      data: { name: `Test Bench ${Date.now()}`, muscleGroups: ["chest"], equipment: ["BARBELL"] },
    });
    exerciseId = exercise.id;

    const program = await prisma.workoutProgram.create({
      data: { userId, name: "Test Program", active: true, source: "MANUAL" },
    });

    const day = await prisma.workoutDay.create({
      data: { programId: program.id, dayOfWeek: new Date().getDay(), label: "Test Day" },
    });
    workoutDayId = day.id;

    const we = await prisma.workoutExercise.create({
      data: {
        workoutDayId,
        exerciseId,
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        restSeconds: 90,
      },
    });
    workoutExerciseId = we.id;
  });

  afterAll(async () => {
    await prisma.workoutSet.deleteMany({ where: { workoutExerciseId } });
    await prisma.personalRecord.deleteMany({ where: { exerciseId } });
    await prisma.aIRecommendation.deleteMany({ where: { userId } });
    await prisma.workoutSession.deleteMany({ where: { userId } });
    await prisma.workoutProgram.deleteMany({ where: { userId } });
    await prisma.exercise.deleteMany({ where: { id: exerciseId } });
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherUserId] } } });
  });

  it("creates a new workout session", async () => {
    const result = await startWorkoutSession(userId, workoutDayId);
    expect(result.success).toBe(true);
    expect(result.sessionId).toBeDefined();
  });

  it("reuses an in-progress session for the same day within the week instead of duplicating", async () => {
    const first = await startWorkoutSession(userId, workoutDayId);
    const second = await startWorkoutSession(userId, workoutDayId);
    expect(second.sessionId).toBe(first.sessionId);
  });

  it("logs a set and marks it completed", async () => {
    const { sessionId } = await startWorkoutSession(userId, workoutDayId);
    const result = await logSet(userId, {
      sessionId: sessionId!,
      workoutExerciseId,
      setNumber: 1,
      weightKg: 80,
      reps: 8,
      rir: 2,
    });
    expect(result.success).toBe(true);

    const set = await prisma.workoutSet.findFirst({
      where: { sessionId, workoutExerciseId, setNumber: 1 },
    });
    expect(set?.completed).toBe(true);
    expect(set?.weightKg).toBe(80);
  });

  it("edits a set by re-logging the same set number", async () => {
    const { sessionId } = await startWorkoutSession(userId, workoutDayId);
    await logSet(userId, {
      sessionId: sessionId!,
      workoutExerciseId,
      setNumber: 1,
      weightKg: 80,
      reps: 8,
    });
    await logSet(userId, {
      sessionId: sessionId!,
      workoutExerciseId,
      setNumber: 1,
      weightKg: 85,
      reps: 6,
    });

    const sets = await prisma.workoutSet.findMany({
      where: { sessionId, workoutExerciseId, setNumber: 1 },
    });
    expect(sets).toHaveLength(1);
    expect(sets[0].weightKg).toBe(85);
    expect(sets[0].reps).toBe(6);
  });

  it("does not let another user log a set on someone else's session", async () => {
    const { sessionId } = await startWorkoutSession(userId, workoutDayId);
    const result = await logSet(otherUserId, {
      sessionId: sessionId!,
      workoutExerciseId,
      setNumber: 1,
      weightKg: 80,
      reps: 8,
    });
    expect(result.error).toMatch(/not authorized/i);
  });

  it("completes a workout session and records duration", async () => {
    const { sessionId } = await startWorkoutSession(userId, workoutDayId);
    await logSet(userId, {
      sessionId: sessionId!,
      workoutExerciseId,
      setNumber: 1,
      weightKg: 80,
      reps: 8,
    });

    const result = await finishWorkoutSession(userId, sessionId!);
    expect(result.success).toBe(true);

    const session = await prisma.workoutSession.findUniqueOrThrow({ where: { id: sessionId! } });
    expect(session.completedAt).not.toBeNull();
    expect(session.durationSec).not.toBeNull();
  });

  it("does not let another user finish someone else's session", async () => {
    const { sessionId } = await startWorkoutSession(userId, workoutDayId);
    const result = await finishWorkoutSession(otherUserId, sessionId!);
    expect(result.error).toMatch(/not authorized/i);
  });

  it("rejects logging a set on an already-finished session", async () => {
    const { sessionId } = await startWorkoutSession(userId, workoutDayId);
    await finishWorkoutSession(userId, sessionId!);

    const result = await logSet(userId, {
      sessionId: sessionId!,
      workoutExerciseId,
      setNumber: 1,
      weightKg: 80,
      reps: 8,
    });
    expect(result.error).toMatch(/already finished/i);
  });
});
