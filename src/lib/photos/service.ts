import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import type { PrivacyLevel } from "@/generated/prisma/client";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export type ServiceResult = { error?: string; success?: boolean; photoId?: string };

export async function uploadPhoto(
  userId: string,
  file: { size: number; type: string; arrayBuffer: () => Promise<ArrayBuffer> },
  angle: string,
  notes?: string
): Promise<ServiceResult> {
  if (file.size === 0) return { error: "Choose a photo to upload" };
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { error: "Only JPEG, PNG, or WEBP images are allowed" };
  }
  if (file.size > MAX_SIZE_BYTES) return { error: "Photo must be under 10MB" };
  if (angle !== "FRONT" && angle !== "SIDE" && angle !== "BACK") {
    return { error: "Invalid angle" };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const key = `photos/${userId}/${randomUUID()}.${ext}`;

  await storage.upload(key, buffer, file.type);

  const latestWeight = await prisma.weightEntry.findFirst({
    where: { userId },
    orderBy: { loggedAt: "desc" },
  });

  const photo = await prisma.progressPhoto.create({
    data: {
      userId,
      storageKey: key,
      angle,
      notes: notes?.trim() || null,
      weightKgAtTime: latestWeight?.weightKg,
    },
  });

  return { success: true, photoId: photo.id };
}

export async function deletePhoto(userId: string, photoId: string): Promise<ServiceResult> {
  const photo = await prisma.progressPhoto.findUnique({ where: { id: photoId } });
  if (!photo) return { error: "Photo not found" };
  if (photo.userId !== userId) return { error: "Not authorized" };

  await storage.delete(photo.storageKey);
  await prisma.progressPhoto.delete({ where: { id: photoId } });

  return { success: true };
}

export async function setPhotoPrivacy(
  userId: string,
  photoId: string,
  privacy: PrivacyLevel
): Promise<ServiceResult> {
  const photo = await prisma.progressPhoto.findUnique({ where: { id: photoId } });
  if (!photo) return { error: "Photo not found" };
  if (photo.userId !== userId) return { error: "Not authorized" };

  await prisma.progressPhoto.update({ where: { id: photoId }, data: { privacy } });
  return { success: true };
}
