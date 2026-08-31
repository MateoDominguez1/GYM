"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { logSet, finishWorkoutSession } from "../actions";

type ExistingSet = {
  setNumber: number;
  weightKg: number;
  reps: number;
  rir: number | null;
  rpe: number | null;
  completed: boolean;
};

type ExerciseData = {
  workoutExerciseId: string;
  exerciseName: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  targetRir: number | null;
  targetRpe: number | null;
  suggestedWeightKg: number | null;
  suggestionReason: string;
  existingSets: ExistingSet[];
};

type SetRow = {
  weight: string;
  reps: string;
  rir: string;
  completed: boolean;
  saving?: boolean;
  error?: string;
};

function buildInitialRows(ex: ExerciseData): SetRow[] {
  return Array.from({ length: ex.targetSets }, (_, i) => {
    const existing = ex.existingSets.find((s) => s.setNumber === i + 1);
    if (existing) {
      return {
        weight: String(existing.weightKg),
        reps: String(existing.reps),
        rir: existing.rir !== null ? String(existing.rir) : "",
        completed: existing.completed,
      };
    }
    return {
      weight: ex.suggestedWeightKg !== null ? String(ex.suggestedWeightKg) : "",
      reps: String(ex.targetRepsMin),
      rir: ex.targetRir !== null ? String(ex.targetRir) : "",
      completed: false,
    };
  });
}

export function WorkoutSessionClient({
  sessionId,
  dayLabel,
  rirRpeMode,
  exercises,
}: {
  sessionId: string;
  dayLabel: string;
  rirRpeMode: string;
  exercises: ExerciseData[];
}) {
  const [rows, setRows] = useState<Record<string, SetRow[]>>(() =>
    Object.fromEntries(exercises.map((ex) => [ex.workoutExerciseId, buildInitialRows(ex)]))
  );
  const [pending, startTransition] = useTransition();

  function updateRow(exerciseId: string, index: number, patch: Partial<SetRow>) {
    setRows((prev) => ({
      ...prev,
      [exerciseId]: prev[exerciseId].map((r, i) => (i === index ? { ...r, ...patch } : r)),
    }));
  }

  function completeSet(exerciseId: string, index: number) {
    const row = rows[exerciseId][index];
    const weightKg = Number(row.weight);
    const reps = Number(row.reps);
    if (row.weight === "" || row.reps === "" || Number.isNaN(weightKg) || !reps) return;

    updateRow(exerciseId, index, { saving: true, error: undefined });

    startTransition(async () => {
      try {
        await logSet({
          sessionId,
          workoutExerciseId: exerciseId,
          setNumber: index + 1,
          weightKg,
          reps,
          rir: rirRpeMode === "RIR" && row.rir ? Number(row.rir) : undefined,
          rpe: rirRpeMode === "RPE" && row.rir ? Number(row.rir) : undefined,
        });
        updateRow(exerciseId, index, { completed: true, saving: false });
      } catch {
        updateRow(exerciseId, index, {
          saving: false,
          error: "Couldn't save — try again",
        });
      }
    });
  }

  const totalSets = exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
  const completedSets = Object.values(rows).reduce(
    (sum, list) => sum + list.filter((r) => r.completed).length,
    0
  );

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">{dayLabel}</h1>
        <span className="text-sm text-muted">
          {completedSets}/{totalSets} sets
        </span>
      </div>

      <div className="space-y-5">
        {exercises.map((ex) => (
          <Card key={ex.workoutExerciseId}>
            <div className="mb-3">
              <h2 className="font-semibold">{ex.exerciseName}</h2>
              <p className="text-xs text-muted">
                Target: {ex.targetRepsMin}-{ex.targetRepsMax} reps
                {ex.targetRir !== null ? ` @ RIR ${ex.targetRir}` : ""}
                {ex.targetRpe !== null ? ` @ RPE ${ex.targetRpe}` : ""} · Rest{" "}
                {ex.restSeconds}s
              </p>
              {ex.suggestionReason && (
                <p className="mt-1 text-xs text-accent-foreground/80">
                  💡 {ex.suggestionReason}
                </p>
              )}
            </div>

            <div className="space-y-2">
              {rows[ex.workoutExerciseId].map((row, i) => (
                <div key={i}>
                  <div className="flex items-center gap-2">
                    <span className="w-12 text-xs text-muted">Set {i + 1}</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="kg"
                      value={row.weight}
                      disabled={row.completed}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        updateRow(ex.workoutExerciseId, i, { weight: e.target.value })
                      }
                      className="w-16 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent disabled:opacity-60"
                    />
                    <span className="text-xs text-muted">×</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="reps"
                      value={row.reps}
                      disabled={row.completed}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        updateRow(ex.workoutExerciseId, i, { reps: e.target.value })
                      }
                      className="w-16 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent disabled:opacity-60"
                    />
                    {rirRpeMode !== "NONE" && (
                      <input
                        type="number"
                        inputMode="decimal"
                        placeholder={rirRpeMode}
                        value={row.rir}
                        disabled={row.completed}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          updateRow(ex.workoutExerciseId, i, { rir: e.target.value })
                        }
                        className="w-16 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent disabled:opacity-60"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => completeSet(ex.workoutExerciseId, i)}
                      disabled={row.completed || row.saving}
                      className={`ml-auto flex h-8 w-8 items-center justify-center rounded-full text-sm transition ${
                        row.completed
                          ? "bg-success text-white"
                          : "border border-border text-muted hover:border-accent"
                      }`}
                    >
                      {row.saving ? "…" : "✓"}
                    </button>
                  </div>
                  {row.error && (
                    <p className="ml-14 mt-1 text-xs text-danger">{row.error}</p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Button
        onClick={() => startTransition(() => finishWorkoutSession(sessionId))}
        disabled={pending}
        className="mt-6 w-full"
      >
        {pending ? "Saving..." : "Finish workout"}
      </Button>
    </main>
  );
}
