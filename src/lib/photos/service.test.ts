import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { rm } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { uploadPhoto, deletePhoto, setPhotoPrivacy } from "./service";

const ROOT = path.join(process.cwd(), ".local-storage");

function fakeFile(bytes: number, type: string) {
  const data = new Uint8Array(bytes).fill(1);
  return {
    size: bytes,
    type,
    arrayBuffer: async () => data.buffer,
  };
}

describe("photos service", () => {
  let userA: string;
  let userB: string;

  beforeAll(async () => {
    const [a, b] = await Promise.all([
      prisma.user.create({ data: { email: `photo-a-${Date.now()}@example.com`, passwordHash: "x" } }),
      prisma.user.create({ data: { email: `photo-b-${Date.now()}@example.com`, passwordHash: "x" } }),
    ]);
    userA = a.id;
    userB = b.id;
  });

  afterAll(async () => {
    await prisma.progressPhoto.deleteMany({ where: { userId: { in: [userA, userB] } } });
    await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
    await rm(ROOT, { recursive: true, force: true });
  });

  it("rejects a disallowed file type", async () => {
    const result = await uploadPhoto(userA, fakeFile(100, "application/pdf"), "FRONT");
    expect(result.error).toMatch(/JPEG, PNG, or WEBP/);
  });

  it("rejects a file over the size limit", async () => {
    const result = await uploadPhoto(userA, fakeFile(11 * 1024 * 1024, "image/jpeg"), "FRONT");
    expect(result.error).toMatch(/10MB/);
  });

  it("rejects an invalid angle", async () => {
    const result = await uploadPhoto(userA, fakeFile(100, "image/jpeg"), "DIAGONAL");
    expect(result.error).toMatch(/angle/i);
  });

  it("uploads a valid photo as private by default", async () => {
    const result = await uploadPhoto(userA, fakeFile(1000, "image/jpeg"), "FRONT", "test note");
    expect(result.success).toBe(true);
    expect(result.photoId).toBeDefined();

    const photo = await prisma.progressPhoto.findUniqueOrThrow({ where: { id: result.photoId! } });
    expect(photo.userId).toBe(userA);
    expect(photo.privacy).toBe("PRIVATE");
    expect(photo.notes).toBe("test note");
  });

  it("does not let another user delete someone else's photo", async () => {
    const upload = await uploadPhoto(userA, fakeFile(1000, "image/jpeg"), "SIDE");
    const result = await deletePhoto(userB, upload.photoId!);
    expect(result.error).toMatch(/not authorized/i);

    const stillThere = await prisma.progressPhoto.findUnique({ where: { id: upload.photoId! } });
    expect(stillThere).not.toBeNull();
  });

  it("lets the owner delete their own photo", async () => {
    const upload = await uploadPhoto(userA, fakeFile(1000, "image/jpeg"), "BACK");
    const result = await deletePhoto(userA, upload.photoId!);
    expect(result.success).toBe(true);

    const gone = await prisma.progressPhoto.findUnique({ where: { id: upload.photoId! } });
    expect(gone).toBeNull();
  });

  it("does not let another user change someone else's photo privacy", async () => {
    const upload = await uploadPhoto(userA, fakeFile(1000, "image/jpeg"), "FRONT");
    const result = await setPhotoPrivacy(userB, upload.photoId!, "PUBLIC");
    expect(result.error).toMatch(/not authorized/i);

    const unchanged = await prisma.progressPhoto.findUniqueOrThrow({ where: { id: upload.photoId! } });
    expect(unchanged.privacy).toBe("PRIVATE");
  });

  it("lets the owner change their own photo privacy", async () => {
    const upload = await uploadPhoto(userA, fakeFile(1000, "image/jpeg"), "FRONT");
    const result = await setPhotoPrivacy(userA, upload.photoId!, "PEOPLE");
    expect(result.success).toBe(true);

    const updated = await prisma.progressPhoto.findUniqueOrThrow({ where: { id: upload.photoId! } });
    expect(updated.privacy).toBe("PEOPLE");
  });
});
