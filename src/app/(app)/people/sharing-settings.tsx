"use client";

import { useTransition } from "react";
import { updateSharingLevel } from "./actions";
import type { PrivacyLevel, ResourceType } from "@/generated/prisma/client";

const RESOURCE_LABELS: Record<ResourceType, string> = {
  WORKOUT_ACTIVITY: "Workout activity",
  PROGRESS: "Progress",
  WEIGHT: "Weight",
  MEASUREMENTS: "Measurements",
  PHOTOS: "Progress photos",
  PRS: "Personal records",
};

const LEVELS: PrivacyLevel[] = ["PRIVATE", "PEOPLE", "PUBLIC"];

export function SharingSettings({
  levels,
}: {
  levels: Record<ResourceType, PrivacyLevel>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      {(Object.keys(RESOURCE_LABELS) as ResourceType[]).map((type) => (
        <div key={type} className="flex items-center justify-between">
          <span className="text-sm">{RESOURCE_LABELS[type]}</span>
          <select
            defaultValue={levels[type] ?? "PRIVATE"}
            disabled={pending}
            onChange={(e) =>
              startTransition(() => updateSharingLevel(type, e.target.value as PrivacyLevel))
            }
            className="rounded-lg border border-border bg-surface px-2 py-1 text-sm"
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l[0] + l.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}
