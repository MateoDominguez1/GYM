import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { computeWeightTrend } from "@/lib/progress/weight-trend";
import {
  getWeightHistory,
  getMeasurementHistory,
  getStrengthHistory,
  getWeeklyVolume,
  getWeeklyFrequency,
  getMuscleGroupVolume,
} from "@/lib/progress/analytics";
import {
  WeightChart,
  MeasurementChart,
  StrengthChart,
  VolumeChart,
  FrequencyChart,
  MuscleGroupChart,
} from "./charts";
import { QuickAddWeight, QuickAddMeasurement } from "./quick-forms";

const TREND_LABEL: Record<string, string> = {
  up: "trending up",
  down: "trending down",
  stable: "stable",
};

export default async function ProgressPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const profile = await prisma.userProfile.findUnique({ where: { userId } });
  if (!profile?.onboardingCompletedAt) redirect("/onboarding");

  const [
    weightHistory,
    measurementHistory,
    strengthHistory,
    weeklyVolume,
    weeklyFrequency,
    muscleGroupVolume,
    weightEntries,
  ] = await Promise.all([
    getWeightHistory(userId),
    getMeasurementHistory(userId),
    getStrengthHistory(userId),
    getWeeklyVolume(userId),
    getWeeklyFrequency(userId),
    getMuscleGroupVolume(userId),
    prisma.weightEntry.findMany({ where: { userId } }),
  ]);

  const trend = computeWeightTrend(weightEntries.map((e) => ({ weightKg: e.weightKg, loggedAt: e.loggedAt })));
  const diff =
    trend.latest !== null && profile.weightGoalKg
      ? Math.round((trend.latest - profile.weightGoalKg) * 10) / 10
      : null;

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-8 pb-24">
      <h1 className="text-xl font-bold">Progress</h1>

      <Card>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Weight</p>
        <div className="mb-3 flex flex-wrap items-baseline gap-3">
          <span className="text-2xl font-bold">
            {trend.latest !== null ? `${trend.latest}kg` : "—"}
          </span>
          {profile.weightGoalKg && (
            <span className="text-sm text-muted">goal {profile.weightGoalKg}kg</span>
          )}
          {diff !== null && (
            <span className="text-sm text-muted">
              {diff > 0 ? `${diff}kg above goal` : `${Math.abs(diff)}kg below goal`}
            </span>
          )}
          {trend.direction && (
            <span className="text-sm text-muted">
              {TREND_LABEL[trend.direction]} this week
            </span>
          )}
        </div>
        <WeightChart data={weightHistory} />
        <div className="mt-3">
          <QuickAddWeight />
        </div>
      </Card>

      <Card>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
          Body measurements
        </p>
        {Object.keys(measurementHistory).length === 0 ? (
          <p className="mb-3 text-sm text-muted">No measurements logged yet.</p>
        ) : (
          <div className="mb-3 space-y-4">
            {Object.entries(measurementHistory).map(([label, entries]) => (
              <div key={label}>
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="text-sm font-medium">{label}</span>
                  <span className="text-sm text-muted">
                    {entries[entries.length - 1].valueCm}cm
                  </span>
                </div>
                <MeasurementChart data={entries} />
              </div>
            ))}
          </div>
        )}
        <QuickAddMeasurement />
      </Card>

      <Card>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">Strength</p>
        {Object.keys(strengthHistory).length === 0 ? (
          <p className="text-sm text-muted">Complete a few workouts to see strength trends.</p>
        ) : (
          <div className="space-y-4">
            {Object.entries(strengthHistory).map(([name, data]) => (
              <div key={name}>
                <p className="mb-1 text-sm font-medium">{name}</p>
                <StrengthChart data={data} />
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
          Weekly volume
        </p>
        <VolumeChart data={weeklyVolume} />
      </Card>

      <Card>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
          Workout frequency
        </p>
        <FrequencyChart data={weeklyFrequency} />
      </Card>

      <Card>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
          Muscle groups (last 4 weeks)
        </p>
        <MuscleGroupChart data={muscleGroupVolume} />
      </Card>
    </main>
  );
}
