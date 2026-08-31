import { prisma } from "@/lib/prisma";
import { inviteSchema } from "@/lib/validations/people";
import type { ResourceType, PrivacyLevel } from "@/generated/prisma/client";

export type ServiceResult = { error?: string; success?: boolean };

export async function sendInvitation(userId: string, rawEmail: unknown): Promise<ServiceResult> {
  const parsed = inviteSchema.safeParse({ email: rawEmail });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const email = parsed.data.email.toLowerCase().trim();
  const target = await prisma.user.findUnique({ where: { email } });
  if (!target) {
    return { error: "No account with that email yet. Ask them to sign up first." };
  }
  if (target.id === userId) {
    return { error: "You can't invite yourself" };
  }

  const existing = await prisma.personConnection.findFirst({
    where: {
      OR: [
        { initiatorId: userId, receiverId: target.id },
        { initiatorId: target.id, receiverId: userId },
      ],
    },
  });

  if (existing) {
    if (existing.status === "ACCEPTED") return { error: "You're already connected" };
    if (existing.status === "PENDING") return { error: "An invitation is already pending" };
    if (existing.status === "BLOCKED") return { error: "Can't send an invitation to this person" };

    await prisma.personConnection.update({
      where: { id: existing.id },
      data: { initiatorId: userId, receiverId: target.id, status: "PENDING", respondedAt: null },
    });
  } else {
    await prisma.personConnection.create({
      data: { initiatorId: userId, receiverId: target.id, status: "PENDING" },
    });
  }

  await prisma.notification.create({
    data: {
      userId: target.id,
      type: "CONNECTION_REQUEST",
      title: "New connection request",
      body: "Someone wants to connect with you on AI Workout Coach.",
    },
  });

  return { success: true };
}

export async function respondToInvitation(
  userId: string,
  connectionId: string,
  accept: boolean
): Promise<ServiceResult> {
  const connection = await prisma.personConnection.findUnique({ where: { id: connectionId } });
  if (!connection || connection.receiverId !== userId || connection.status !== "PENDING") {
    return { error: "Invitation not found" };
  }

  await prisma.personConnection.update({
    where: { id: connectionId },
    data: { status: accept ? "ACCEPTED" : "DECLINED", respondedAt: new Date() },
  });

  if (accept) {
    await prisma.notification.create({
      data: {
        userId: connection.initiatorId,
        type: "CONNECTION_ACCEPTED",
        title: "Connection accepted",
        body: "Your connection request was accepted.",
      },
    });
  }

  return { success: true };
}

export async function revokeConnection(
  userId: string,
  connectionId: string
): Promise<ServiceResult> {
  const connection = await prisma.personConnection.findUnique({ where: { id: connectionId } });
  if (!connection) return { error: "Connection not found" };
  if (connection.initiatorId !== userId && connection.receiverId !== userId) {
    return { error: "Not authorized" };
  }

  await prisma.personConnection.update({
    where: { id: connectionId },
    data: { status: "REVOKED", respondedAt: new Date() },
  });

  return { success: true };
}

export async function updateLabel(
  userId: string,
  connectionId: string,
  label: string
): Promise<ServiceResult> {
  const connection = await prisma.personConnection.findUnique({ where: { id: connectionId } });
  if (!connection) return { error: "Connection not found" };
  if (connection.initiatorId !== userId && connection.receiverId !== userId) {
    return { error: "Not authorized" };
  }

  await prisma.personConnection.update({
    where: { id: connectionId },
    data: { label: label.trim() || null },
  });

  return { success: true };
}

const RESOURCE_TYPES: ResourceType[] = [
  "WORKOUT_ACTIVITY",
  "PROGRESS",
  "WEIGHT",
  "MEASUREMENTS",
  "PHOTOS",
  "PRS",
];

export async function updateSharingLevel(
  userId: string,
  resourceType: ResourceType,
  level: PrivacyLevel
): Promise<ServiceResult> {
  if (!RESOURCE_TYPES.includes(resourceType)) return { error: "Invalid resource type" };

  await prisma.connectionPermission.upsert({
    where: { ownerId_resourceType: { ownerId: userId, resourceType } },
    update: { level },
    create: { ownerId: userId, resourceType, level },
  });

  return { success: true };
}
