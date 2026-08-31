import { prisma } from "@/lib/prisma";
import type { PrivacyLevel, ResourceType } from "@/generated/prisma/client";

/**
 * Two users are "connected" only via an ACCEPTED PersonConnection, checked
 * in both directions since a connection has an initiator and a receiver.
 */
export async function areConnected(userAId: string, userBId: string): Promise<boolean> {
  if (userAId === userBId) return true;
  const connection = await prisma.personConnection.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { initiatorId: userAId, receiverId: userBId },
        { initiatorId: userBId, receiverId: userAId },
      ],
    },
  });
  return connection !== null;
}

/** Defaults to PRIVATE when the owner never set a preference for this resource type. */
export async function getSharingLevel(
  ownerId: string,
  resourceType: ResourceType
): Promise<PrivacyLevel> {
  const permission = await prisma.connectionPermission.findUnique({
    where: { ownerId_resourceType: { ownerId, resourceType } },
  });
  return permission?.level ?? "PRIVATE";
}

/**
 * Central authorization check for any owner-scoped resource. Pass
 * `explicitLevel` for resources that carry their own privacy field (e.g. a
 * single ProgressPhoto); omit it to fall back to the owner's account-wide
 * sharing preference for that resource type.
 */
export async function canViewResource(
  viewerId: string,
  ownerId: string,
  resourceType: ResourceType,
  explicitLevel?: PrivacyLevel
): Promise<boolean> {
  if (viewerId === ownerId) return true;

  const level = explicitLevel ?? (await getSharingLevel(ownerId, resourceType));

  if (level === "PRIVATE") return false;
  if (level === "PUBLIC") return true;
  return areConnected(viewerId, ownerId);
}
