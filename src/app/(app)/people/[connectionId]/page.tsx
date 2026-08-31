import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { canViewResource } from "@/lib/privacy/authorize";
import { getWeekRange } from "@/lib/workout/today";

export default async function PersonProfilePage({
  params,
}: {
  params: Promise<{ connectionId: string }>;
}) {
  const { connectionId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const connection = await prisma.personConnection.findUnique({
    where: { id: connectionId },
    include: { initiator: true, receiver: true },
  });

  if (
    !connection ||
    connection.status !== "ACCEPTED" ||
    (connection.initiatorId !== userId && connection.receiverId !== userId)
  ) {
    notFound();
  }

  const other = connection.initiatorId === userId ? connection.receiver : connection.initiator;
  const label = connection.label || other.name || other.email;

  const [canSeeActivity, canSeeWeight, canSeeMeasurements, canSeePhotos, canSeePRs] =
    await Promise.all([
      canViewResource(userId, other.id, "WORKOUT_ACTIVITY"),
      canViewResource(userId, other.id, "WEIGHT"),
      canViewResource(userId, other.id, "MEASUREMENTS"),
      canViewResource(userId, other.id, "PHOTOS"),
      canViewResource(userId, other.id, "PRS"),
    ]);

  const { start, end } = getWeekRange();

  const [recentSessions, weeklyCount, latestWeight, latestMeasurements, photos, recentPRs] =
    await Promise.all([
      canSeeActivity
        ? prisma.workoutSession.findMany({
            where: { userId: other.id, completedAt: { not: null } },
            orderBy: { startedAt: "desc" },
            take: 5,
            include: { workoutDay: true },
          })
        : [],
      canSeeActivity
        ? prisma.workoutSession.count({
            where: { userId: other.id, completedAt: { gte: start, lt: end } },
          })
        : null,
      canSeeWeight
        ? prisma.weightEntry.findFirst({ where: { userId: other.id }, orderBy: { loggedAt: "desc" } })
        : null,
      canSeeMeasurements
        ? prisma.bodyMeasurement.findMany({
            where: { userId: other.id },
            orderBy: { loggedAt: "desc" },
            take: 3,
          })
        : [],
      canSeePhotos
        ? prisma.progressPhoto.findMany({
            where: { userId: other.id, privacy: { in: ["PEOPLE", "PUBLIC"] } },
            orderBy: { takenAt: "desc" },
            take: 4,
          })
        : [],
      canSeePRs
        ? prisma.personalRecord.findMany({
            where: { userId: other.id },
            orderBy: { achievedAt: "desc" },
            take: 5,
            include: { exercise: true },
          })
        : [],
    ]);

  const nothingShared =
    !canSeeActivity && !canSeeWeight && !canSeeMeasurements && !canSeePhotos && !canSeePRs;

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-8 pb-24">
      <h1 className="text-xl font-bold">❤️ {label}</h1>

      {nothingShared && (
        <Card>
          <p className="text-sm text-muted">
            {label} hasn&apos;t shared anything with you yet.
          </p>
        </Card>
      )}

      {canSeeActivity && (
        <Card>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            Activity
          </p>
          <p className="mb-3 text-sm">
            💪 {weeklyCount} workout{weeklyCount === 1 ? "" : "s"} this week
          </p>
          <div className="space-y-2">
            {recentSessions.map((s) => (
              <div key={s.id} className="flex justify-between text-sm">
                <span>{s.workoutDay?.label ?? "Workout"}</span>
                <span className="text-muted">
                  {s.completedAt?.toISOString().slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {canSeeWeight && latestWeight && (
        <Card>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Weight</p>
          <p className="text-lg font-semibold">{latestWeight.weightKg}kg</p>
        </Card>
      )}

      {canSeeMeasurements && latestMeasurements.length > 0 && (
        <Card>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            Measurements
          </p>
          <div className="space-y-1">
            {latestMeasurements.map((m) => (
              <div key={m.id} className="flex justify-between text-sm">
                <span>{m.customLabel || m.type}</span>
                <span className="text-muted">{m.valueCm}cm</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {canSeePhotos && photos.length > 0 && (
        <Card>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            Progress photos
          </p>
          <div className="grid grid-cols-2 gap-2">
            {photos.map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={p.id}
                src={`/api/photos/${p.id}`}
                alt="Shared progress"
                className="aspect-[3/4] w-full rounded-lg object-cover"
              />
            ))}
          </div>
        </Card>
      )}

      {canSeePRs && recentPRs.length > 0 && (
        <Card>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            🏆 Recent PRs
          </p>
          <div className="space-y-1">
            {recentPRs.map((pr) => (
              <div key={pr.id} className="flex justify-between text-sm">
                <span>{pr.exercise.name}</span>
                <span className="text-muted">{Math.round(pr.value * 10) / 10}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </main>
  );
}
