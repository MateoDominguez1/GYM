import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CompareView } from "./compare-view";

export default async function ComparePhotosPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const photos = await prisma.progressPhoto.findMany({
    where: { userId: session.user.id },
    orderBy: { takenAt: "desc" },
    select: { id: true, angle: true, takenAt: true, weightKgAtTime: true },
  });

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-8 pb-24">
      <h1 className="text-xl font-bold">Compare Progress</h1>
      <CompareView
        photos={photos.map((p) => ({
          id: p.id,
          angle: p.angle,
          takenAt: p.takenAt.toISOString().slice(0, 10),
          weightKgAtTime: p.weightKgAtTime,
        }))}
      />
    </main>
  );
}
