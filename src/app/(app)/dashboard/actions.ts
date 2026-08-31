"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logoutAction as sharedLogoutAction } from "@/lib/actions/logout";

export async function logoutAction() {
  await sharedLogoutAction();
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
