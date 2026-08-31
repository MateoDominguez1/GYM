import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { aiProvider } from "@/lib/ai/rules-provider";
import { WorkoutSessionClient } from "./session-client";

export default async function WorkoutSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const workoutSession = await prisma.workoutSession.findUnique({
    where: { id: sessionId },
    include: {
      workoutDay: {
        include: {
          exercises: {
            where: { removedAt: null },
            orderBy: { order: "asc" },
            include: { exercise: true },
          },
        },
      },
      sets: true,
    },
  });

  if (!workoutSession || workoutSession.userId !== userId) notFound();
  if (workoutSession.completedAt) redirect(`/workout/${sessionId}/summary`);

  const profile = await prisma.userProfile.findUnique({ where: { userId } });

  const exercises = await Promise.all(
    (workoutSession.workoutDay?.exercises ?? []).map(async (we) => {
      const lastSession = await prisma.workoutSession.findFirst({
        where: {
          userId,
          completedAt: { not: null },
          id: { not: sessionId },
          sets: { some: { workoutExercise: { exerciseId: we.exerciseId } } },
        },
        orderBy: { startedAt: "desc" },
        include: {
          sets: { where: { workoutExercise: { exerciseId: we.exerciseId } } },
        },
      });

      const history = lastSession?.sets ?? [];
      const suggestion = aiProvider.suggestWeight(
        we.targetRepsMin,
        we.targetRepsMax,
        we.targetRir,
        history
      );

      const acceptedDeload = await prisma.aIRecommendation.findFirst({
        where: {
          userId,
          type: "PLATEAU_DETECTED",
          status: "ACCEPTED",
          payload: { path: ["exerciseId"], equals: we.exerciseId },
        },
      });

      if (acceptedDeload && history.length > 0) {
        const lastWeight = Math.max(...history.map((s) => s.weightKg));
        const deloadWeight = Math.round((lastWeight * 0.9) / 2.5) * 2.5;
        suggestion.action = "decrease";
        suggestion.suggestedWeightKg = deloadWeight;
        suggestion.reason = `Deload as agreed after a plateau — try ${deloadWeight}kg and rebuild your reps from there.`;
      }

      const existingSets = workoutSession.sets
        .filter((s) => s.workoutExerciseId === we.id)
        .map((s) => ({
          setNumber: s.setNumber,
          weightKg: s.weightKg,
          reps: s.reps,
          rir: s.rir,
          rpe: s.rpe,
          completed: s.completed,
        }));

      return {
        workoutExerciseId: we.id,
        exerciseName: we.exercise.name,
        targetSets: we.targetSets,
        targetRepsMin: we.targetRepsMin,
        targetRepsMax: we.targetRepsMax,
        restSeconds: we.restSeconds,
        targetRir: we.targetRir,
        targetRpe: we.targetRpe,
        suggestedWeightKg: suggestion.suggestedWeightKg,
        suggestionReason: suggestion.reason,
        existingSets,
      };
    })
  );

  return (
    <WorkoutSessionClient
      sessionId={sessionId}
      dayLabel={workoutSession.workoutDay?.label ?? "Workout"}
      rirRpeMode={profile?.rirRpeMode ?? "RIR"}
      exercises={exercises}
    />
  );
}
