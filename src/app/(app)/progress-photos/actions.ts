"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import * as photoService from "@/lib/photos/service";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");
  return session.user.id;
}

export type UploadPhotoState = { error?: string };

export async function uploadPhoto(
  _prev: UploadPhotoState,
  formData: FormData
): Promise<UploadPhotoState> {
  const userId = await requireUserId();

  const file = formData.get("file");
  const angle = formData.get("angle");
  const notes = formData.get("notes");

  if (!(file instanceof File)) {
    return { error: "Choose a photo to upload" };
  }

  const result = await photoService.uploadPhoto(
    userId,
    file,
    typeof angle === "string" ? angle : "",
    typeof notes === "string" ? notes : undefined
  );

  if (result.error) return { error: result.error };

  revalidatePath("/progress-photos");
  return {};
}

export async function deletePhoto(photoId: string) {
  const userId = await requireUserId();
  await photoService.deletePhoto(userId, photoId);
  revalidatePath("/progress-photos");
}

export async function setPhotoPrivacy(photoId: string, privacy: "PRIVATE" | "PEOPLE" | "PUBLIC") {
  const userId = await requireUserId();
  await photoService.setPhotoPrivacy(userId, photoId, privacy);
  revalidatePath("/progress-photos");
}
