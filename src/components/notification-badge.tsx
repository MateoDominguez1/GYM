import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function NotificationBadge() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const unread = await prisma.notification.count({
    where: { userId: session.user.id, read: false },
  });

  return (
    <Link
      href="/notifications"
      className="fixed right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-sm shadow-sm"
    >
      🔔
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
