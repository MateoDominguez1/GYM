"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import * as peopleService from "@/lib/people/service";
import type { ResourceType, PrivacyLevel } from "@/generated/prisma/client";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");
  return session.user.id;
}

export type InviteState = { error?: string; success?: boolean };

export async function sendInvitation(
  _prev: InviteState,
  formData: FormData
): Promise<InviteState> {
  const userId = await requireUserId();
  const result = await peopleService.sendInvitation(userId, formData.get("email"));
  revalidatePath("/people");
  return result;
}

export async function respondToInvitation(connectionId: string, accept: boolean) {
  const userId = await requireUserId();
  await peopleService.respondToInvitation(userId, connectionId, accept);
  revalidatePath("/people");
}

export async function revokeConnection(connectionId: string) {
  const userId = await requireUserId();
  await peopleService.revokeConnection(userId, connectionId);
  revalidatePath("/people");
}

export async function updateLabel(connectionId: string, label: string) {
  const userId = await requireUserId();
  await peopleService.updateLabel(userId, connectionId, label);
  revalidatePath("/people");
}

export async function updateSharingLevel(resourceType: ResourceType, level: PrivacyLevel) {
  const userId = await requireUserId();
  await peopleService.updateSharingLevel(userId, resourceType, level);
  revalidatePath("/people");
}
