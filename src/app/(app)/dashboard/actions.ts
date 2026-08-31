"use server";

import { revalidatePath } from "next/cache";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}

export async function resolveRecommendation(
  recommendationId: string,
  status: "ACCEPTED" | "DISMISSED"
) {
  const session = await auth();
  if (!session?.user?.id) return;

  const recommendation = await prisma.aIRecommendation.findUnique({
    where: { id: recommendationId },
  });
  if (!recommendation || recommendation.userId !== session.user.id) return;

  await prisma.aIRecommendation.update({
    where: { id: recommendationId },
    data: { status, resolvedAt: new Date() },
  });

  revalidatePath("/dashboard");
}
