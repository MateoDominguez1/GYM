"use client";

import { useTransition } from "react";
import { deletePhoto, setPhotoPrivacy } from "./actions";

const PRIVACY_OPTIONS = ["PRIVATE", "PEOPLE", "PUBLIC"] as const;

export function PhotoCard({
  id,
  angle,
  takenAt,
  weightKgAtTime,
  notes,
  privacy,
}: {
  id: string;
  angle: string;
  takenAt: string;
  weightKgAtTime: number | null;
  notes: string | null;
  privacy: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/photos/${id}`} alt={`${angle} progress photo`} className="aspect-[3/4] w-full object-cover" />
      <div className="space-y-1 p-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-medium">{angle[0] + angle.slice(1).toLowerCase()}</span>
          <span className="text-muted">{takenAt}</span>
        </div>
        {weightKgAtTime && <p className="text-muted">{weightKgAtTime}kg</p>}
        {notes && <p className="text-muted">{notes}</p>}
        <div className="flex items-center justify-between pt-1">
          <select
            value={privacy}
            disabled={pending}
            onChange={(e) =>
              startTransition(() =>
                setPhotoPrivacy(id, e.target.value as (typeof PRIVACY_OPTIONS)[number])
              )
            }
            className="rounded-md border border-border bg-surface px-1 py-0.5 text-[11px]"
          >
            {PRIVACY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p[0] + p.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => deletePhoto(id))}
            className="text-danger"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
