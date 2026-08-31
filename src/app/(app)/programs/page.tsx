import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { getActiveProgram } from "@/lib/workout/today";
import { ExerciseRow } from "./exercise-row";
import { AddExerciseForm } from "./add-exercise-form";

const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function ProgramsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [program, allExercises] = await Promise.all([
    getActiveProgram(userId),
    prisma.exercise.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!program) {
    return (
      <main className="mx-auto max-w-lg px-4 py-8 pb-24">
        <h1 className="mb-4 text-xl font-bold">Programs</h1>
        <Card>
          <p className="text-sm text-muted">
            No active program yet — complete onboarding to generate one.
          </p>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-8 pb-24">
      <div>
        <h1 className="text-xl font-bold">{program.name}</h1>
        <p className="text-sm text-muted">
          Tune your plan — add, remove, or reorder exercises, and adjust sets/reps/rest.
        </p>
      </div>

      {program.days.map((day) => {
        const existingIds = new Set(day.exercises.map((e) => e.exerciseId));
        const options = allExercises.filter((e) => !existingIds.has(e.id));

        return (
          <Card key={day.id}>
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
              {DAY_LABELS[day.dayOfWeek]} · {day.label}
            </p>
            <div className="space-y-2">
              {day.exercises.map((we, i) => (
                <ExerciseRow
                  key={we.id}
                  workoutDayId={day.id}
                  workoutExerciseId={we.id}
                  name={we.exercise.name}
                  targetSets={we.targetSets}
                  targetRepsMin={we.targetRepsMin}
                  targetRepsMax={we.targetRepsMax}
                  restSeconds={we.restSeconds}
                  isFirst={i === 0}
                  isLast={i === day.exercises.length - 1}
                />
              ))}
            </div>
            <div className="mt-3">
              <AddExerciseForm workoutDayId={day.id} exerciseOptions={options} />
            </div>
          </Card>
        );
      })}
    </main>
  );
}
