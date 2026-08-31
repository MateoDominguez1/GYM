import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";

export default async function HistoryPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const sessions = await prisma.workoutSession.findMany({
    where: { userId: session.user.id, completedAt: { not: null } },
    orderBy: { startedAt: "desc" },
    include: {
      workoutDay: true,
      sets: { where: { completed: true } },
    },
  });

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-8 pb-24">
      <h1 className="text-xl font-bold">Workout History</h1>

      {sessions.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">
            No completed workouts yet. Finish your first session to see it here.
          </p>
        </Card>
      ) : (
        sessions.map((s) => {
          const volume = s.sets.reduce((sum, set) => sum + set.weightKg * set.reps, 0);
          const uniqueExercises = new Set(s.sets.map((set) => set.workoutExerciseId)).size;
          return (
            <Link key={s.id} href={`/history/${s.id}`}>
              <Card className="hover:border-accent">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{s.workoutDay?.label ?? "Workout"}</p>
                    <p className="text-xs text-muted">
                      {s.completedAt?.toISOString().slice(0, 10)} ·{" "}
                      {s.durationSec ? `${Math.round(s.durationSec / 60)}m` : "—"}
                    </p>
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p>{uniqueExercises} exercises</p>
                    <p>{Math.round(volume)}kg volume</p>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })
      )}
    </main>
  );
}
