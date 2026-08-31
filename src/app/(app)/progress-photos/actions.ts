"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export type UploadPhotoState = { error?: string };

export async function uploadPhoto(
  _prev: UploadPhotoState,
  formData: FormData
): Promise<UploadPhotoState> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not authenticated" };
  const userId = session.user.id;

  const file = formData.get("file");
  const angle = formData.get("angle");
  const notes = formData.get("notes");

  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a photo to upload" };
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { error: "Only JPEG, PNG, or WEBP images are allowed" };
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { error: "Photo must be under 10MB" };
  }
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

  await prisma.progressPhoto.create({
    data: {
      userId,
      storageKey: key,
      angle,
      notes: typeof notes === "string" && notes.trim() ? notes.trim() : null,
      weightKgAtTime: latestWeight?.weightKg,
    },
  });

  revalidatePath("/progress-photos");
  return {};
}

export async function deletePhoto(photoId: string) {
  const session = await auth();
  if (!session?.user?.id) return;

  const photo = await prisma.progressPhoto.findUnique({ where: { id: photoId } });
  if (!photo || photo.userId !== session.user.id) return;

  await storage.delete(photo.storageKey);
  await prisma.progressPhoto.delete({ where: { id: photoId } });

  revalidatePath("/progress-photos");
}

export async function setPhotoPrivacy(photoId: string, privacy: "PRIVATE" | "PEOPLE" | "PUBLIC") {
  const session = await auth();
  if (!session?.user?.id) return;

  const photo = await prisma.progressPhoto.findUnique({ where: { id: photoId } });
  if (!photo || photo.userId !== session.user.id) return;

  await prisma.progressPhoto.update({ where: { id: photoId }, data: { privacy } });
  revalidatePath("/progress-photos");
}
