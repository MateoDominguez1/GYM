import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { UploadPhotoForm } from "./upload-form";
import { PhotoCard } from "./photo-card";

export default async function ProgressPhotosPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const photos = await prisma.progressPhoto.findMany({
    where: { userId },
    orderBy: { takenAt: "desc" },
  });

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-8 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Progress Photos</h1>
        {photos.length >= 2 && (
          <Link href="/progress-photos/compare" className="text-sm font-medium underline">
            Compare
          </Link>
        )}
      </div>

      <Card>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
          Add a photo
        </p>
        <UploadPhotoForm />
      </Card>

      {photos.length === 0 ? (
        <p className="text-sm text-muted">
          No photos yet. Photos are private by default — only you can see them.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {photos.map((p) => (
            <PhotoCard
              key={p.id}
              id={p.id}
              angle={p.angle}
              takenAt={p.takenAt.toISOString().slice(0, 10)}
              weightKgAtTime={p.weightKgAtTime}
              notes={p.notes}
              privacy={p.privacy}
            />
          ))}
        </div>
      )}
    </main>
  );
}
