import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import type { PRType } from "@/generated/prisma/client";

const PR_LABELS: Record<PRType, string> = {
  MAX_WEIGHT: "Max weight",
  MAX_REPS: "Max reps",
  MAX_VOLUME: "Max volume",
  ESTIMATED_1RM: "Estimated 1RM",
};

const PR_UNITS: Record<PRType, string> = {
  MAX_WEIGHT: "kg",
  MAX_REPS: "reps",
  MAX_VOLUME: "kg",
  ESTIMATED_1RM: "kg",
};

export default async function RecordsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const records = await prisma.personalRecord.findMany({
    where: { userId: session.user.id },
    include: { exercise: true },
    orderBy: { achievedAt: "desc" },
  });

  const byExercise = new Map<string, typeof records>();
  for (const r of records) {
    const list = byExercise.get(r.exercise.name) ?? [];
    list.push(r);
    byExercise.set(r.exercise.name, list);
  }

  // Keep only the best (most recent, since value only ever increases) row per type per exercise
  const bestByExercise = Array.from(byExercise.entries()).map(([name, recs]) => {
    const byType = new Map<PRType, (typeof recs)[number]>();
    for (const r of recs) {
      const existing = byType.get(r.type);
      if (!existing || r.achievedAt > existing.achievedAt) byType.set(r.type, r);
    }
    return { name, records: Array.from(byType.values()) };
  });

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-8 pb-24">
      <h1 className="text-xl font-bold">Personal Records</h1>

      {bestByExercise.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">
            No records yet — complete a workout to start setting PRs.
          </p>
        </Card>
      ) : (
        bestByExercise
          .sort((a, b) => a.name.localeCompare(b.name))
          .map(({ name, records }) => (
            <Card key={name}>
              <p className="mb-2 font-semibold">{name}</p>
              <div className="grid grid-cols-2 gap-2">
                {records.map((r) => (
                  <div key={r.type} className="rounded-lg bg-surface-raised p-2">
                    <p className="text-xs text-muted">{PR_LABELS[r.type]}</p>
                    <p className="font-semibold">
                      {Math.round(r.value * 10) / 10} {PR_UNITS[r.type]}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          ))
      )}
    </main>
  );
}
