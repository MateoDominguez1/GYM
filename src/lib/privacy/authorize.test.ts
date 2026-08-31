import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { areConnected, getSharingLevel, canViewResource } from "./authorize";

describe("privacy authorization", () => {
  let userA: string;
  let userB: string;
  let stranger: string;

  beforeAll(async () => {
    const [a, b, c] = await Promise.all([
      prisma.user.create({
        data: { email: `test-a-${Date.now()}@example.com`, passwordHash: "x" },
      }),
      prisma.user.create({
        data: { email: `test-b-${Date.now()}@example.com`, passwordHash: "x" },
      }),
      prisma.user.create({
        data: { email: `test-c-${Date.now()}@example.com`, passwordHash: "x" },
      }),
    ]);
    userA = a.id;
    userB = b.id;
    stranger = c.id;

    await prisma.personConnection.create({
      data: { initiatorId: userA, receiverId: userB, status: "ACCEPTED" },
    });
    await prisma.connectionPermission.create({
      data: { ownerId: userA, resourceType: "WEIGHT", level: "PEOPLE" },
    });
  });

  afterAll(async () => {
    await prisma.connectionPermission.deleteMany({ where: { ownerId: userA } });
    await prisma.personConnection.deleteMany({
      where: { OR: [{ initiatorId: userA }, { receiverId: userA }] },
    });
    await prisma.user.deleteMany({ where: { id: { in: [userA, userB, stranger] } } });
  });

  it("treats an accepted connection as connected regardless of direction", async () => {
    expect(await areConnected(userA, userB)).toBe(true);
    expect(await areConnected(userB, userA)).toBe(true);
  });

  it("treats users without a connection as not connected", async () => {
    expect(await areConnected(userA, stranger)).toBe(false);
  });

  it("defaults sharing level to PRIVATE when the owner never set one", async () => {
    expect(await getSharingLevel(userA, "PHOTOS")).toBe("PRIVATE");
  });

  it("returns the owner's configured sharing level", async () => {
    expect(await getSharingLevel(userA, "WEIGHT")).toBe("PEOPLE");
  });

  it("always allows the owner to view their own resource", async () => {
    expect(await canViewResource(userA, userA, "PHOTOS", "PRIVATE")).toBe(true);
  });

  it("never allows a stranger to view a private resource", async () => {
    expect(await canViewResource(stranger, userA, "PHOTOS", "PRIVATE")).toBe(false);
  });

  it("allows a connected person to view a PEOPLE-level resource", async () => {
    expect(await canViewResource(userB, userA, "PHOTOS", "PEOPLE")).toBe(true);
  });

  it("does not allow an unconnected person to view a PEOPLE-level resource", async () => {
    expect(await canViewResource(stranger, userA, "PHOTOS", "PEOPLE")).toBe(false);
  });

  it("falls back to the owner's account-wide level when none is given explicitly", async () => {
    expect(await canViewResource(userB, userA, "WEIGHT")).toBe(true);
    expect(await canViewResource(stranger, userA, "WEIGHT")).toBe(false);
  });

  it("allows anyone to view a PUBLIC resource", async () => {
    expect(await canViewResource(stranger, userA, "PHOTOS", "PUBLIC")).toBe(true);
  });
});
