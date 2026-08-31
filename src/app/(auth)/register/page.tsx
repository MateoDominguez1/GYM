"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type RegisterState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

const initialState: RegisterState = {};

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(
    registerAction,
    initialState
  );

  return (
    <Card>
      <h1 className="mb-1 text-xl font-semibold">Let&apos;s build your training plan 💪</h1>
      <p className="mb-6 text-sm text-muted">Create your account to get started.</p>
      <form action={formAction} className="space-y-4">
        <Input name="name" type="text" placeholder="Name" required />
        <Input name="email" type="email" placeholder="Email" required />
        <Input
          name="password"
          type="password"
          placeholder="Password (min. 8 characters)"
          required
          minLength={8}
        />
        {state.error && (
          <p className="text-sm text-danger">{state.error}</p>
        )}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Creating account..." : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-foreground underline">
          Log in
        </Link>
      </p>
    </Card>
  );
}
