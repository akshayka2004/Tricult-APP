import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { buildSchema, buildUpdateSchema, MEDIA_FIELDS, type SessionUser } from "@tricult/shared";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { CurrentUser, Require } from "../auth/guard";
import { Audit } from "../common/audit";
import { idPipeSchema, listQuerySchema, validate } from "../common/validation";
import { Database } from "../database/database.module";
import type { MediaAsset } from "../database/prisma";
import { Bundles } from "./bundle";
import { Storage } from "./storage";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_EDGE = 2400;
const ACCEPTED = ["jpeg", "png", "webp"];

interface Upload {
  buffer: Buffer;
  size: number;
}

/** Re-encodes an upload: strips metadata, limits dimensions and rejects anything not an image. */
export async function optimiseImage(input: Buffer) {
  const invalid = () => new BadRequestException("Upload a JPEG, PNG or WebP image");
  const image = sharp(input, { limitInputPixels: 64_000_000 });
  const meta = await image.metadata().catch(() => {
    throw invalid();
  });
  if (!meta.format || !ACCEPTED.includes(meta.format)) throw invalid();
  const { data, info } = await image
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true })
    .catch(() => {
      throw invalid();
    });
  return { data, width: info.width, height: info.height };
}

@ApiTags("admin media")
@ApiBearerAuth()
@Controller({ path: "admin/media", version: "1" })
class MediaController {
  constructor(
    private readonly database: Database,
    private readonly storage: Storage,
    private readonly audit: Audit,
    private readonly bundles: Bundles,
  ) {}

  private present = (m: MediaAsset) => ({ ...m, url: this.storage.url(m.storagePath) });

  @Get()
  @Require("media", "read")
  async list(@Query() raw: unknown) {
    const query = validate(listQuerySchema, raw);
    const where = query.q
      ? {
          OR: [
            { altText: { contains: query.q, mode: "insensitive" as const } },
            { rightsOwner: { contains: query.q, mode: "insensitive" as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.database.db.mediaAsset.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.database.db.mediaAsset.count({ where }),
    ]);
    return { items: items.map(this.present), page: query.page, pageSize: query.pageSize, total };
  }

  @Post()
  @Require("media", "write")
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 4 } }),
  )
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file", "altText", "rightsOwner"],
      properties: {
        file: { type: "string", format: "binary" },
        altText: { type: "string" },
        rightsOwner: { type: "string" },
      },
    },
  })
  async upload(
    @UploadedFile() file: Upload | undefined,
    @Body() body: Record<string, unknown>,
    @CurrentUser() user: SessionUser,
  ) {
    const meta = validate(buildSchema(MEDIA_FIELDS), { ...body }) as {
      altText: string;
      rightsOwner: string;
    };
    if (!file) throw new BadRequestException("Choose a file to upload");
    const image = await optimiseImage(file.buffer);
    const storagePath = `${randomUUID()}.webp`;
    await this.storage.put(storagePath, image.data, "image/webp");
    const asset = await this.database.db.mediaAsset.create({
      data: {
        ...meta,
        storagePath,
        mimeType: "image/webp",
        sizeBytes: image.data.length,
        width: image.width,
        height: image.height,
        uploadedBy: user.id,
      },
    });
    await this.audit.record(user, {
      action: "media.upload",
      targetType: "media",
      targetId: asset.id,
      summary: asset.altText,
    });
    return this.present(asset);
  }

  @Patch(":id")
  @Require("media", "write")
  async update(@Param("id") id: string, @Body() body: unknown, @CurrentUser() user: SessionUser) {
    const data = validate(buildUpdateSchema(MEDIA_FIELDS), body) as {
      altText?: string;
      rightsOwner?: string;
    };
    const asset = await this.database.db.mediaAsset.update({
      where: { id: validate(idPipeSchema, id) },
      data,
    });
    this.bundles.invalidate();
    await this.audit.record(user, {
      action: "media.update",
      targetType: "media",
      targetId: asset.id,
      summary: asset.altText,
    });
    return this.present(asset);
  }

  @Delete(":id")
  @HttpCode(204)
  @Require("media", "delete")
  async remove(@Param("id") raw: string, @CurrentUser() user: SessionUser) {
    const id = validate(idPipeSchema, raw);
    const db = this.database.db;
    const asset = await db.mediaAsset.findUniqueOrThrow({ where: { id } });
    const inGallery = { galleryMediaIds: { has: id } };
    const galleries =
      (await db.culture.count({ where: inGallery })) +
      (await db.business.count({ where: inGallery }));
    if (galleries) throw new ConflictException("This image is still used in a gallery");
    // Single-image links are foreign keys, so the database refuses while any remain.
    await db.mediaAsset.delete({ where: { id } });
    await this.storage.remove(asset.storagePath);
    this.bundles.invalidate();
    await this.audit.record(user, {
      action: "media.delete",
      targetType: "media",
      targetId: id,
      summary: asset.altText,
    });
  }
}

@Module({ controllers: [MediaController] })
export class MediaModule {}
