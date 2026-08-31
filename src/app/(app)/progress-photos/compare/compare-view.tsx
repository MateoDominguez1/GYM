"use client";

import { useMemo, useState } from "react";
import { Chip } from "@/components/ui/chip";

type Photo = {
  id: string;
  angle: string;
  takenAt: string;
  weightKgAtTime: number | null;
};

export function CompareView({ photos }: { photos: Photo[] }) {
  const [angle, setAngle] = useState<string>(photos[0]?.angle ?? "FRONT");

  const filtered = useMemo(
    () => photos.filter((p) => p.angle === angle),
    [photos, angle]
  );

  const [beforeId, setBeforeId] = useState<string | undefined>(
    filtered[filtered.length - 1]?.id
  );
  const [afterId, setAfterId] = useState<string | undefined>(filtered[0]?.id);

  const before = filtered.find((p) => p.id === beforeId) ?? filtered[filtered.length - 1];
  const after = filtered.find((p) => p.id === afterId) ?? filtered[0];

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {["FRONT", "SIDE", "BACK"].map((a) => (
          <Chip
            key={a}
            selected={angle === a}
            onClick={() => {
              setAngle(a);
              setBeforeId(undefined);
              setAfterId(undefined);
            }}
          >
            {a[0] + a.slice(1).toLowerCase()}
          </Chip>
        ))}
      </div>

      {filtered.length < 2 ? (
        <p className="text-sm text-muted">
          You need at least two {angle.toLowerCase()} photos to compare.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <select
                value={before?.id}
                onChange={(e) => setBeforeId(e.target.value)}
                className="mb-2 w-full rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
              >
                {filtered.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.takenAt}
                  </option>
                ))}
              </select>
              {before && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/photos/${before.id}`}
                  alt="Before"
                  className="aspect-[3/4] w-full rounded-xl object-cover"
                />
              )}
              {before?.weightKgAtTime && (
                <p className="mt-1 text-center text-xs text-muted">{before.weightKgAtTime}kg</p>
              )}
            </div>
            <div>
              <select
                value={after?.id}
                onChange={(e) => setAfterId(e.target.value)}
                className="mb-2 w-full rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
              >
                {filtered.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.takenAt}
                  </option>
                ))}
              </select>
              {after && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/photos/${after.id}`}
                  alt="After"
                  className="aspect-[3/4] w-full rounded-xl object-cover"
                />
              )}
              {after?.weightKgAtTime && (
                <p className="mt-1 text-center text-xs text-muted">{after.weightKgAtTime}kg</p>
              )}
            </div>
          </div>
          <p className="text-xs text-muted">
            Visual comparisons are approximate — lighting, pose, and camera distance all affect
            how a photo looks.
          </p>
        </>
      )}
    </div>
  );
}
