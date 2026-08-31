import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import type { StorageProvider } from "./types";

const ROOT = path.join(process.cwd(), ".local-storage");

function resolvePath(key: string) {
  const normalized = path.normalize(key).replace(/^(\.\.[/\\])+/, "");
  return path.join(ROOT, normalized);
}

/**
 * Filesystem-backed storage for local development so photo upload/download
 * can be built and tested without cloud credentials. Swap in S3Provider
 * (same interface) once STORAGE_* env vars are configured — no call sites
 * change.
 */
export class LocalStorageProvider implements StorageProvider {
  async upload(key: string, data: Buffer, contentType: string): Promise<void> {
    const filePath = resolvePath(key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, data);
    await writeFile(`${filePath}.meta`, JSON.stringify({ contentType }));
  }

  async read(key: string): Promise<{ data: Buffer; contentType: string } | null> {
    try {
      const filePath = resolvePath(key);
      const data = await readFile(filePath);
      const meta = JSON.parse(await readFile(`${filePath}.meta`, "utf-8"));
      return { data, contentType: meta.contentType };
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    const filePath = resolvePath(key);
    await unlink(filePath).catch(() => {});
    await unlink(`${filePath}.meta`).catch(() => {});
  }
}
