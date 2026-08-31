import { describe, expect, it, afterAll } from "vitest";
import { rm } from "node:fs/promises";
import path from "node:path";
import { LocalStorageProvider } from "./local-provider";

const ROOT = path.join(process.cwd(), ".local-storage");

describe("LocalStorageProvider", () => {
  const provider = new LocalStorageProvider();

  afterAll(async () => {
    await rm(ROOT, { recursive: true, force: true });
  });

  it("round-trips an upload through read", async () => {
    const key = "photos/test-user/round-trip.png";
    const data = Buffer.from("fake-image-bytes");

    await provider.upload(key, data, "image/png");
    const result = await provider.read(key);

    expect(result).not.toBeNull();
    expect(result!.data.equals(data)).toBe(true);
    expect(result!.contentType).toBe("image/png");
  });

  it("returns null for a key that was never uploaded", async () => {
    const result = await provider.read("photos/test-user/missing.png");
    expect(result).toBeNull();
  });

  it("removes the file on delete", async () => {
    const key = "photos/test-user/to-delete.png";
    await provider.upload(key, Buffer.from("data"), "image/png");
    await provider.delete(key);

    const result = await provider.read(key);
    expect(result).toBeNull();
  });

  it("does not escape the storage root via path traversal", async () => {
    const key = "../../etc/passwd";
    const data = Buffer.from("should-be-contained");

    await provider.upload(key, data, "text/plain");
    const escapedPath = path.join(process.cwd(), "..", "etc", "passwd");

    const { access } = await import("node:fs/promises");
    await expect(access(escapedPath)).rejects.toThrow();
  });
});
