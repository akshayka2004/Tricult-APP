import { Global, Inject, Injectable, Module } from "@nestjs/common";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CONFIG, type Config } from "../config";

/** Media files: a local folder in development, Supabase Storage when configured. */
@Injectable()
export class Storage {
  constructor(@Inject(CONFIG) private readonly config: Config) {}

  url(path: string) {
    return this.config.STORAGE_DRIVER === "supabase"
      ? `${this.config.SUPABASE_URL}/storage/v1/object/public/${this.config.SUPABASE_STORAGE_BUCKET}/${path}`
      : `${this.config.PUBLIC_API_URL.replace(/\/$/, "")}/media/${path}`;
  }

  private async supabase(method: string, path: string, body?: Buffer, type?: string) {
    const key = this.config.SUPABASE_SERVICE_ROLE_KEY!;
    const response = await fetch(
      `${this.config.SUPABASE_URL}/storage/v1/object/${this.config.SUPABASE_STORAGE_BUCKET}/${path}`,
      {
        method,
        headers: {
          authorization: `Bearer ${key}`,
          apikey: key,
          ...(type ? { "content-type": type, "cache-control": "max-age=31536000" } : {}),
        },
        body: body ? new Uint8Array(body) : undefined,
      },
    );
    if (!response.ok) throw new Error(`Storage ${method} failed with ${response.status}`);
  }

  async put(path: string, body: Buffer, mimeType: string) {
    if (this.config.STORAGE_DRIVER === "supabase") {
      return this.supabase("POST", path, body, mimeType);
    }
    await mkdir(this.config.uploadDir, { recursive: true });
    await writeFile(join(this.config.uploadDir, path), body);
  }

  async remove(path: string) {
    if (this.config.STORAGE_DRIVER === "supabase") return this.supabase("DELETE", path);
    await rm(join(this.config.uploadDir, path), { force: true });
  }
}

@Global()
@Module({ providers: [Storage], exports: [Storage] })
export class StorageModule {}
