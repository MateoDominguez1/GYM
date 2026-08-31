"use client";

import { useState, useTransition } from "react";
import { addExercise } from "./actions";
import { Button } from "@/components/ui/button";

export function AddExerciseForm({
  workoutDayId,
  exerciseOptions,
}: {
  workoutDayId: string;
  exerciseOptions: { id: string; name: string }[];
}) {
  const [selected, setSelected] = useState(exerciseOptions[0]?.id ?? "");
  const [pending, startTransition] = useTransition();

  if (exerciseOptions.length === 0) return null;

  return (
    <div className="flex gap-2">
      <select
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
      >
        {exerciseOptions.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </select>
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => startTransition(() => addExercise(workoutDayId, selected))}
      >
        Add
      </Button>
    </div>
  );
}
