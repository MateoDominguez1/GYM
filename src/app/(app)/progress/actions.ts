"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { weightEntrySchema, measurementSchema } from "@/lib/validations/progress";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not authenticated");
  return session.user.id;
}

export async function logWeight(input: { weightKg: number; note?: string }) {
  const userId = await requireUserId();
  const parsed = weightEntrySchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await prisma.weightEntry.create({
    data: { userId, weightKg: parsed.data.weightKg, note: parsed.data.note },
  });
  await prisma.userProfile.update({
    where: { userId },
    data: { weightKg: parsed.data.weightKg },
  });

  revalidatePath("/progress");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function logMeasurement(input: {
  type: string;
  customLabel?: string;
  valueCm: number;
}) {
  const userId = await requireUserId();
  const parsed = measurementSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  await prisma.bodyMeasurement.create({
    data: {
      userId,
      type: parsed.data.type,
      customLabel: parsed.data.customLabel,
      valueCm: parsed.data.valueCm,
    },
  });

  revalidatePath("/progress");
  return { success: true };
}
