import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const PR_LABELS: Record<string, string> = {
  MAX_WEIGHT: "Heaviest weight",
  MAX_REPS: "Most reps",
  MAX_VOLUME: "Most volume",
  ESTIMATED_1RM: "Estimated 1RM",
};

export default async function WorkoutSummaryPage({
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
      sets: { where: { completed: true } },
    },
  });

  if (!workoutSession || workoutSession.userId !== session.user.id) notFound();

  const newPRs = await prisma.personalRecord.findMany({
    where: { sessionId },
    include: { exercise: true },
  });

  const totalVolume = workoutSession.sets.reduce(
    (sum, s) => sum + s.weightKg * s.reps,
    0
  );
  const durationMin = workoutSession.durationSec
    ? Math.round(workoutSession.durationSec / 60)
    : 0;

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold">Workout complete 🎉</h1>
        <p className="text-sm text-muted">{workoutSession.workoutDay?.label}</p>
      </div>

      <Card className="mb-4 grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-lg font-semibold">{durationMin}m</p>
          <p className="text-xs text-muted">Duration</p>
        </div>
        <div>
          <p className="text-lg font-semibold">{workoutSession.sets.length}</p>
          <p className="text-xs text-muted">Sets</p>
        </div>
        <div>
          <p className="text-lg font-semibold">{Math.round(totalVolume)}kg</p>
          <p className="text-xs text-muted">Volume</p>
        </div>
      </Card>

      {newPRs.length > 0 && (
        <Card className="mb-4 border-accent">
          <h2 className="mb-2 font-semibold">🏆 New Personal Records!</h2>
          <ul className="space-y-1 text-sm">
            {newPRs.map((pr) => (
              <li key={pr.id} className="flex justify-between">
                <span>
                  {pr.exercise.name} — {PR_LABELS[pr.type]}
                </span>
                <span className="font-medium">{Math.round(pr.value * 10) / 10}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Link href="/dashboard">
        <Button className="w-full">Back to dashboard</Button>
      </Link>
    </main>
  );
}
