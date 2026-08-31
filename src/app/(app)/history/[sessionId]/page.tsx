import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";

export default async function HistoryDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const workoutSession = await prisma.workoutSession.findUnique({
    where: { id: sessionId },
    include: {
      workoutDay: true,
      sets: {
        where: { completed: true },
        include: { workoutExercise: { include: { exercise: true } } },
        orderBy: { setNumber: "asc" },
      },
    },
  });

  if (!workoutSession || workoutSession.userId !== session.user.id) notFound();

  const byExercise = new Map<string, typeof workoutSession.sets>();
  for (const set of workoutSession.sets) {
    const name = set.workoutExercise.exercise.name;
    const list = byExercise.get(name) ?? [];
    list.push(set);
    byExercise.set(name, list);
  }

  const totalVolume = workoutSession.sets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-8 pb-24">
      <div>
        <h1 className="text-xl font-bold">{workoutSession.workoutDay?.label ?? "Workout"}</h1>
        <p className="text-sm text-muted">
          {workoutSession.completedAt?.toISOString().slice(0, 10)} ·{" "}
          {workoutSession.durationSec ? `${Math.round(workoutSession.durationSec / 60)}m` : "—"} ·{" "}
          {Math.round(totalVolume)}kg volume
        </p>
      </div>

      {Array.from(byExercise.entries()).map(([name, sets]) => (
        <Card key={name}>
          <p className="mb-2 font-semibold">{name}</p>
          <div className="space-y-1">
            {sets.map((s) => (
              <div key={s.id} className="flex justify-between text-sm text-muted">
                <span>Set {s.setNumber}</span>
                <span>
                  {s.weightKg}kg × {s.reps}
                  {s.rir !== null ? ` @ RIR ${s.rir}` : ""}
                  {s.rpe !== null ? ` @ RPE ${s.rpe}` : ""}
                </span>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </main>
  );
}
