import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OnboardingWizard } from "./onboarding-wizard";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (profile?.onboardingCompletedAt) {
    redirect("/dashboard");
  }

  const exercises = await prisma.exercise.findMany({
    include: { category: true },
    orderBy: { name: "asc" },
  });

  const exerciseOptions = exercises.map((e) => ({
    id: e.id,
    name: e.name,
    categoryName: e.category?.name ?? "Other",
  }));

  return <OnboardingWizard exerciseOptions={exerciseOptions} />;
}
