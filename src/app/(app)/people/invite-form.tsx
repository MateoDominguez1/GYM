"use client";

import { useActionState } from "react";
import { sendInvitation, type InviteState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: InviteState = {};

export function InviteForm() {
  const [state, formAction, pending] = useActionState(sendInvitation, initialState);

  return (
    <form action={formAction} className="space-y-2">
      <div className="flex gap-2">
        <Input name="email" type="email" placeholder="Email address" required />
        <Button type="submit" disabled={pending}>
          {pending ? "Sending..." : "Invite"}
        </Button>
      </div>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      {state.success && <p className="text-sm text-success">Invitation sent!</p>}
    </form>
  );
}
