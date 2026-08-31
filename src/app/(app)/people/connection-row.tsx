"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { respondToInvitation, revokeConnection, updateLabel } from "./actions";
import { Button } from "@/components/ui/button";

export function PendingReceivedRow({
  id,
  fromName,
}: {
  id: string;
  fromName: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">{fromName} wants to connect</span>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => startTransition(() => respondToInvitation(id, true))}
        >
          Accept
        </Button>
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() => startTransition(() => respondToInvitation(id, false))}
        >
          Decline
        </Button>
      </div>
    </div>
  );
}

export function PendingSentRow({ id, toName }: { id: string; toName: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted">Invited {toName} · pending</span>
      <Button
        variant="ghost"
        disabled={pending}
        onClick={() => startTransition(() => revokeConnection(id))}
      >
        Cancel
      </Button>
    </div>
  );
}

export function ConnectedPersonRow({
  id,
  name,
  label,
}: {
  id: string;
  name: string;
  label: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(label ?? "");
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        {editing ? (
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={() => {
              setEditing(false);
              startTransition(() => updateLabel(id, value));
            }}
            placeholder={name}
            className="w-full rounded-md border border-border bg-surface px-2 py-1 text-sm"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="truncate text-left text-sm font-medium"
          >
            {label || name} {label && <span className="text-muted">({name})</span>}
          </button>
        )}
      </div>
      <div className="flex shrink-0 gap-2">
        <Link href={`/people/${id}`} className="text-sm underline">
          View
        </Link>
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() => startTransition(() => revokeConnection(id))}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}
