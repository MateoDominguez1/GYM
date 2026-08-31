import { describe, expect, it, beforeAll, afterAll, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  sendInvitation,
  respondToInvitation,
  revokeConnection,
  updateSharingLevel,
} from "./service";

describe("people service", () => {
  let userA: string;
  let userB: string;
  let userAEmail: string;
  let userBEmail: string;

  beforeAll(async () => {
    userAEmail = `svc-a-${Date.now()}@example.com`;
    userBEmail = `svc-b-${Date.now()}@example.com`;
    const [a, b] = await Promise.all([
      prisma.user.create({ data: { email: userAEmail, passwordHash: "x" } }),
      prisma.user.create({ data: { email: userBEmail, passwordHash: "x" } }),
    ]);
    userA = a.id;
    userB = b.id;
  });

  afterAll(async () => {
    await prisma.connectionPermission.deleteMany({ where: { ownerId: { in: [userA, userB] } } });
    await prisma.notification.deleteMany({ where: { userId: { in: [userA, userB] } } });
    await prisma.personConnection.deleteMany({
      where: { OR: [{ initiatorId: userA }, { receiverId: userA }] },
    });
    await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
  });

  beforeEach(async () => {
    await prisma.personConnection.deleteMany({
      where: { OR: [{ initiatorId: userA }, { receiverId: userA }] },
    });
  });

  it("rejects inviting an email with no account", async () => {
    const result = await sendInvitation(userA, "nobody@example.com");
    expect(result.error).toMatch(/no account/i);
  });

  it("rejects inviting yourself", async () => {
    const result = await sendInvitation(userA, userAEmail);
    expect(result.error).toMatch(/yourself/i);
  });

  it("creates a pending connection and notifies the invitee", async () => {
    const result = await sendInvitation(userA, userBEmail);
    expect(result.success).toBe(true);

    const connection = await prisma.personConnection.findFirst({
      where: { initiatorId: userA, receiverId: userB },
    });
    expect(connection?.status).toBe("PENDING");

    const notification = await prisma.notification.findFirst({
      where: { userId: userB, type: "CONNECTION_REQUEST" },
    });
    expect(notification).not.toBeNull();
  });

  it("rejects a second invitation while one is already pending", async () => {
    await sendInvitation(userA, userBEmail);
    const result = await sendInvitation(userA, userBEmail);
    expect(result.error).toMatch(/already pending/i);
  });

  it("only lets the receiver accept an invitation", async () => {
    await sendInvitation(userA, userBEmail);
    const connection = await prisma.personConnection.findFirstOrThrow({
      where: { initiatorId: userA, receiverId: userB },
    });

    const result = await respondToInvitation(userA, connection.id, true);
    expect(result.error).toBeDefined();

    const unchanged = await prisma.personConnection.findUniqueOrThrow({
      where: { id: connection.id },
    });
    expect(unchanged.status).toBe("PENDING");
  });

  it("accepts an invitation and notifies the initiator", async () => {
    await sendInvitation(userA, userBEmail);
    const connection = await prisma.personConnection.findFirstOrThrow({
      where: { initiatorId: userA, receiverId: userB },
    });

    const result = await respondToInvitation(userB, connection.id, true);
    expect(result.success).toBe(true);

    const updated = await prisma.personConnection.findUniqueOrThrow({
      where: { id: connection.id },
    });
    expect(updated.status).toBe("ACCEPTED");

    const notification = await prisma.notification.findFirst({
      where: { userId: userA, type: "CONNECTION_ACCEPTED" },
    });
    expect(notification).not.toBeNull();
  });

  it("declines an invitation", async () => {
    await sendInvitation(userA, userBEmail);
    const connection = await prisma.personConnection.findFirstOrThrow({
      where: { initiatorId: userA, receiverId: userB },
    });

    await respondToInvitation(userB, connection.id, false);

    const updated = await prisma.personConnection.findUniqueOrThrow({
      where: { id: connection.id },
    });
    expect(updated.status).toBe("DECLINED");
  });

  it("allows either party to revoke an accepted connection", async () => {
    await sendInvitation(userA, userBEmail);
    const connection = await prisma.personConnection.findFirstOrThrow({
      where: { initiatorId: userA, receiverId: userB },
    });
    await respondToInvitation(userB, connection.id, true);

    const result = await revokeConnection(userB, connection.id);
    expect(result.success).toBe(true);

    const updated = await prisma.personConnection.findUniqueOrThrow({
      where: { id: connection.id },
    });
    expect(updated.status).toBe("REVOKED");
  });

  it("does not let an unrelated user revoke a connection", async () => {
    await sendInvitation(userA, userBEmail);
    const connection = await prisma.personConnection.findFirstOrThrow({
      where: { initiatorId: userA, receiverId: userB },
    });

    const stranger = await prisma.user.create({
      data: { email: `svc-stranger-${Date.now()}@example.com`, passwordHash: "x" },
    });
    const result = await revokeConnection(stranger.id, connection.id);
    expect(result.error).toBeDefined();
    await prisma.user.delete({ where: { id: stranger.id } });
  });

  it("upserts a sharing level preference", async () => {
    await updateSharingLevel(userA, "WEIGHT", "PEOPLE");
    let pref = await prisma.connectionPermission.findUniqueOrThrow({
      where: { ownerId_resourceType: { ownerId: userA, resourceType: "WEIGHT" } },
    });
    expect(pref.level).toBe("PEOPLE");

    await updateSharingLevel(userA, "WEIGHT", "PRIVATE");
    pref = await prisma.connectionPermission.findUniqueOrThrow({
      where: { ownerId_resourceType: { ownerId: userA, resourceType: "WEIGHT" } },
    });
    expect(pref.level).toBe("PRIVATE");
  });
});
