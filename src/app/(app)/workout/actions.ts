"use server";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import * as workoutService from "@/lib/workout/service";
import type { LogSetInput } from "@/lib/workout/service";

export type { LogSetInput };

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

export async function startWorkoutSession(workoutDayId: string) {
  const userId = await requireUserId();
  const result = await workoutService.startWorkoutSession(userId, workoutDayId);
  if (result.error || !result.sessionId) throw new Error(result.error ?? "Failed to start workout");
  redirect(`/workout/${result.sessionId}`);
}

export async function logSet(input: LogSetInput) {
  const userId = await requireUserId();
  const result = await workoutService.logSet(userId, input);
  if (result.error) throw new Error(result.error);
}

export async function finishWorkoutSession(sessionId: string) {
  const userId = await requireUserId();
  const result = await workoutService.finishWorkoutSession(userId, sessionId);
  if (result.error) throw new Error(result.error);
  redirect(`/workout/${sessionId}/summary`);
}
