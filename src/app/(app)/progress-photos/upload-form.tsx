"use client";

import { useActionState, useState } from "react";
import { uploadPhoto, type UploadPhotoState } from "./actions";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";

const initialState: UploadPhotoState = {};

export function UploadPhotoForm() {
  const [state, formAction, pending] = useActionState(uploadPhoto, initialState);
  const [angle, setAngle] = useState<"FRONT" | "SIDE" | "BACK">("FRONT");
  const [preview, setPreview] = useState<string | null>(null);

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex gap-2">
        {(["FRONT", "SIDE", "BACK"] as const).map((a) => (
          <Chip key={a} type="button" selected={angle === a} onClick={() => setAngle(a)}>
            {a[0] + a.slice(1).toLowerCase()}
          </Chip>
        ))}
      </div>
      <input type="hidden" name="angle" value={angle} />

      <input
        type="file"
        name="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files?.[0];
          setPreview(file ? URL.createObjectURL(file) : null);
        }}
        className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-surface-raised file:px-4 file:py-2 file:text-sm file:font-medium"
      />

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Preview" className="h-40 w-full rounded-xl object-cover" />
      )}

      <textarea
        name="notes"
        placeholder="Notes (optional)"
        rows={2}
        className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-accent"
      />

      {state.error && <p className="text-sm text-danger">{state.error}</p>}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Uploading..." : "Upload photo"}
      </Button>
    </form>
  );
}
