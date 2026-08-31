import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { logoutAction, resolveRecommendation } from "./actions";
import { startWorkoutSession } from "@/app/(app)/workout/actions";
import { getTodaysWorkoutDay, getWeekRange } from "@/lib/workout/today";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const userId = session.user.id;

  const profile = await prisma.userProfile.findUnique({ where: { userId } });
  if (!profile?.onboardingCompletedAt) {
    redirect("/onboarding");
  }

  const result = await getTodaysWorkoutDay(userId);
  const { start, end } = getWeekRange();

  const [weeklyCompleted, latestWeight, todaysSession] = await Promise.all([
    prisma.workoutSession.count({
      where: { userId, completedAt: { gte: start, lt: end } },
    }),
    prisma.weightEntry.findFirst({
      where: { userId },
      orderBy: { loggedAt: "desc" },
    }),
    result?.day
      ? prisma.workoutSession.findFirst({
          where: {
            userId,
            workoutDayId: result.day.id,
            startedAt: { gte: start, lt: end },
          },
          orderBy: { startedAt: "desc" },
        })
      : null,
  ]);

  const weeklyGoal = profile.daysPerWeek ?? 3;
  const estimatedMin = profile.sessionDurationMin ?? 60;

  const pendingRecommendations = await prisma.aIRecommendation.findMany({
    where: { userId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-8 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{greeting()} 👋</h1>
        <form action={logoutAction}>
          <button type="submit" className="text-xs text-muted underline">
            Log out
          </button>
        </form>
      </div>

      <Card>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
          Today&apos;s workout
        </p>
        {result?.day ? (
          <>
            <h2 className="mb-1 text-lg font-semibold">{result.day.label}</h2>
            <p className="mb-4 text-sm text-muted">
              {result.day.exercises.length} exercises · ~{estimatedMin} min
            </p>
            {todaysSession?.completedAt ? (
              <Link href={`/workout/${todaysSession.id}/summary`}>
                <Button variant="secondary" className="w-full">
                  Completed ✓ — view summary
                </Button>
              </Link>
            ) : (
              <form action={startWorkoutSession.bind(null, result.day.id)}>
                <Button type="submit" className="w-full">
                  {todaysSession ? "Continue workout" : "Start workout"}
                </Button>
              </form>
            )}
          </>
        ) : (
          <>
            <h2 className="mb-1 text-lg font-semibold">Rest day</h2>
            <p className="text-sm text-muted">
              No workout scheduled today — recovery is part of the plan.
            </p>
          </>
        )}
      </Card>

      {pendingRecommendations.length > 0 && (
        <div className="space-y-3">
          {pendingRecommendations.map((rec) => {
            const payload = rec.payload as {
              exerciseName?: string;
              message?: string;
            };
            return (
              <Card key={rec.id} className="border-accent">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
                  Insight · {payload.exerciseName ?? "Your routine"}
                </p>
                <p className="mb-3 text-sm">{payload.message}</p>
                <div className="flex gap-2">
                  <form
                    action={resolveRecommendation.bind(null, rec.id, "ACCEPTED")}
                  >
                    <Button type="submit" variant="secondary">
                      Accept
                    </Button>
                  </form>
                  <form
                    action={resolveRecommendation.bind(null, rec.id, "DISMISSED")}
                  >
                    <Button type="submit" variant="ghost">
                      Dismiss
                    </Button>
                  </form>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Weekly progress
        </p>
        <div className="mb-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold">{weeklyCompleted}</span>
          <span className="text-muted">/ {weeklyGoal} workouts</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full bg-accent transition-all"
            style={{
              width: `${Math.min((weeklyCompleted / weeklyGoal) * 100, 100)}%`,
            }}
          />
        </div>
      </Card>

      <Card>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Body
        </p>
        {latestWeight ? (
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold">{latestWeight.weightKg}kg</span>
            {profile.weightGoalKg && (
              <span className="text-sm text-muted">
                goal {profile.weightGoalKg}kg
              </span>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">No weight logged yet.</p>
        )}
      </Card>
    </main>
  );
}
