"use client";

import { useState, useTransition } from "react";
import { updateExerciseTargets, removeExercise, moveExercise } from "./actions";

export function ExerciseRow({
  workoutDayId,
  workoutExerciseId,
  name,
  targetSets,
  targetRepsMin,
  targetRepsMax,
  restSeconds,
  isFirst,
  isLast,
}: {
  workoutDayId: string;
  workoutExerciseId: string;
  name: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [sets, setSets] = useState(targetSets);
  const [repsMin, setRepsMin] = useState(targetRepsMin);
  const [repsMax, setRepsMax] = useState(targetRepsMax);
  const [rest, setRest] = useState(restSeconds);
  const [pending, startTransition] = useTransition();

  function save(patch: Partial<{ sets: number; repsMin: number; repsMax: number; rest: number }>) {
    const next = {
      sets: patch.sets ?? sets,
      repsMin: patch.repsMin ?? repsMin,
      repsMax: patch.repsMax ?? repsMax,
      rest: patch.rest ?? rest,
    };
    startTransition(() =>
      updateExerciseTargets(workoutExerciseId, {
        targetSets: next.sets,
        targetRepsMin: next.repsMin,
        targetRepsMax: next.repsMax,
        restSeconds: next.rest,
      })
    );
  }

  return (
    <div className="rounded-lg border border-border p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-medium">{name}</p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={isFirst || pending}
            onClick={() => startTransition(() => moveExercise(workoutDayId, workoutExerciseId, "up"))}
            className="text-muted disabled:opacity-30"
          >
            ↑
          </button>
          <button
            type="button"
            disabled={isLast || pending}
            onClick={() => startTransition(() => moveExercise(workoutDayId, workoutExerciseId, "down"))}
            className="text-muted disabled:opacity-30"
          >
            ↓
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => removeExercise(workoutExerciseId))}
            className="ml-2 text-danger"
          >
            Remove
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
        <label className="flex items-center gap-1">
          Sets
          <input
            type="number"
            value={sets}
            onChange={(e) => setSets(Number(e.target.value))}
            onBlur={() => save({ sets })}
            className="w-12 rounded-md border border-border bg-surface px-1 py-0.5 text-center"
          />
        </label>
        <label className="flex items-center gap-1">
          Reps
          <input
            type="number"
            value={repsMin}
            onChange={(e) => setRepsMin(Number(e.target.value))}
            onBlur={() => save({ repsMin })}
            className="w-12 rounded-md border border-border bg-surface px-1 py-0.5 text-center"
          />
          -
          <input
            type="number"
            value={repsMax}
            onChange={(e) => setRepsMax(Number(e.target.value))}
            onBlur={() => save({ repsMax })}
            className="w-12 rounded-md border border-border bg-surface px-1 py-0.5 text-center"
          />
        </label>
        <label className="flex items-center gap-1">
          Rest (s)
          <input
            type="number"
            value={rest}
            onChange={(e) => setRest(Number(e.target.value))}
            onBlur={() => save({ rest })}
            className="w-16 rounded-md border border-border bg-surface px-1 py-0.5 text-center"
          />
        </label>
      </div>
    </div>
  );
}
