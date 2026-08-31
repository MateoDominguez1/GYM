import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { InviteForm } from "./invite-form";
import { PendingReceivedRow, PendingSentRow, ConnectedPersonRow } from "./connection-row";
import { SharingSettings } from "./sharing-settings";
import type { PrivacyLevel, ResourceType } from "@/generated/prisma/client";

export default async function PeoplePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [connections, permissions] = await Promise.all([
    prisma.personConnection.findMany({
      where: {
        OR: [{ initiatorId: userId }, { receiverId: userId }],
        status: { in: ["PENDING", "ACCEPTED"] },
      },
      include: { initiator: true, receiver: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.connectionPermission.findMany({ where: { ownerId: userId } }),
  ]);

  const receivedPending = connections.filter(
    (c) => c.status === "PENDING" && c.receiverId === userId
  );
  const sentPending = connections.filter(
    (c) => c.status === "PENDING" && c.initiatorId === userId
  );
  const accepted = connections.filter((c) => c.status === "ACCEPTED");

  const levels = Object.fromEntries(
    permissions.map((p) => [p.resourceType, p.level])
  ) as Record<ResourceType, PrivacyLevel>;

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-8 pb-24">
      <h1 className="text-xl font-bold">People</h1>

      <Card>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
          Add person
        </p>
        <InviteForm />
      </Card>

      {receivedPending.length > 0 && (
        <Card>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
            Invitations
          </p>
          <div className="space-y-3">
            {receivedPending.map((c) => (
              <PendingReceivedRow
                key={c.id}
                id={c.id}
                fromName={c.initiator.name ?? c.initiator.email}
              />
            ))}
          </div>
        </Card>
      )}

      {sentPending.length > 0 && (
        <Card>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
            Sent invitations
          </p>
          <div className="space-y-3">
            {sentPending.map((c) => (
              <PendingSentRow key={c.id} id={c.id} toName={c.receiver.name ?? c.receiver.email} />
            ))}
          </div>
        </Card>
      )}

      <Card>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
          My people
        </p>
        {accepted.length === 0 ? (
          <p className="text-sm text-muted">
            No connections yet. Invite someone to share your journey with.
          </p>
        ) : (
          <div className="space-y-3">
            {accepted.map((c) => {
              const other = c.initiatorId === userId ? c.receiver : c.initiator;
              return (
                <ConnectedPersonRow
                  key={c.id}
                  id={c.id}
                  name={other.name ?? other.email}
                  label={c.label}
                />
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
          Share with people
        </p>
        <p className="mb-3 text-xs text-muted">
          Choose what your connections can see. Private by default.
        </p>
        <SharingSettings levels={levels} />
      </Card>
    </main>
  );
}
