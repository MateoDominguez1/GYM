import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { getActiveProgram } from "@/lib/workout/today";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isSameLocalDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string }>;
}) {
  const { offset } = await searchParams;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const weekOffset = Number(offset) || 0;

  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay() + weekOffset * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);

  const [program, sessions] = await Promise.all([
    getActiveProgram(userId),
    prisma.workoutSession.findMany({
      where: { userId, startedAt: { gte: start, lt: end } },
      include: { workoutDay: true },
    }),
  ]);

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    const dow = date.getDay();
    const scheduledDay = program?.days.find((d) => d.dayOfWeek === dow) ?? null;
    const sessionForDay = sessions.find((s) => isSameLocalDay(s.startedAt, date));

    const isPast = date < new Date(new Date().setHours(0, 0, 0, 0));
    const isToday = isSameLocalDay(date, now);

    let status: "rest" | "completed" | "skipped" | "pending" = "rest";
    if (scheduledDay) {
      if (sessionForDay?.completedAt) status = "completed";
      else if (isPast) status = "skipped";
      else status = "pending";
    }

    return { date, dow, scheduledDay, status, isToday };
  });

  const STATUS_META = {
    rest: { icon: "💤", label: "Rest" },
    completed: { icon: "✅", label: "Completed" },
    skipped: { icon: "⚪", label: "Skipped" },
    pending: { icon: "🏋️", label: "Scheduled" },
  };

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-8 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Calendar</h1>
        <div className="flex gap-3 text-sm">
          <Link href={`/calendar?offset=${weekOffset - 1}`} className="underline">
            ← Prev
          </Link>
          <Link href={`/calendar?offset=${weekOffset + 1}`} className="underline">
            Next →
          </Link>
        </div>
      </div>

      <Card>
        <div className="space-y-2">
          {days.map(({ date, dow, scheduledDay, status, isToday }) => {
            const meta = STATUS_META[status];
            return (
              <div
                key={dow}
                className={`flex items-center justify-between rounded-lg px-2 py-2 ${
                  isToday ? "bg-surface-raised" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-10 text-xs text-muted">{DAY_LABELS[dow]}</span>
                  <span className="text-sm">
                    {scheduledDay ? `🏋️ ${scheduledDay.label}` : "Rest day"}
                  </span>
                </div>
                <span className="text-xs text-muted">
                  {meta.icon} {meta.label}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </main>
  );
}
