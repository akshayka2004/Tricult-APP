import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import {
  CONTENT_STATUSES,
  isResourceKey,
  RESOURCE_KEYS,
  type ResourceKey,
  type SessionUser,
} from "@tricult/shared";
import { z } from "zod";
import { CurrentUser, Require } from "../auth/guard";
import { idPipeSchema, listQuerySchema, validate } from "../common/validation";
import { ContentService } from "./content.service";

const statusBody = z.strictObject({ status: z.enum(CONTENT_STATUSES) });

function resourceKey(value: string): ResourceKey {
  if (!isResourceKey(value)) throw new NotFoundException("Unknown content type");
  return value;
}

const id = (value: string) => validate(idPipeSchema, value);

@ApiTags("admin content")
@ApiBearerAuth()
@ApiParam({ name: "resource", enum: [...RESOURCE_KEYS] })
@Controller({ path: "admin/content/:resource", version: "1" })
class ContentController {
  constructor(private readonly content: ContentService) {}

  @Get()
  @Require("resource", "read")
  @ApiOperation({ summary: "List with paging, search, status and field filters" })
  list(@Param("resource") resource: string, @Query() query: unknown) {
    return this.content.list(resourceKey(resource), validate(listQuerySchema, query));
  }

  @Get(":id")
  @Require("resource", "read")
  get(@Param("resource") resource: string, @Param("id") itemId: string) {
    return this.content.get(resourceKey(resource), id(itemId));
  }

  @Post()
  @Require("resource", "write")
  create(
    @Param("resource") resource: string,
    @Body() body: unknown,
    @Query("eventId") eventId: string | undefined,
    @CurrentUser() user: SessionUser,
  ) {
    return this.content.create(
      resourceKey(resource),
      body,
      user,
      eventId ? id(eventId) : undefined,
    );
  }

  @Patch(":id")
  @Require("resource", "write")
  update(
    @Param("resource") resource: string,
    @Param("id") itemId: string,
    @Body() body: unknown,
    @CurrentUser() user: SessionUser,
  ) {
    return this.content.update(resourceKey(resource), id(itemId), body, user);
  }

  @Post(":id/status")
  @HttpCode(200)
  // The service decides between "write" (submit for review) and "review" (everything else).
  @Require("resource", "read")
  status(
    @Param("resource") resource: string,
    @Param("id") itemId: string,
    @Body() body: unknown,
    @CurrentUser() user: SessionUser,
  ) {
    const { status } = validate(statusBody, body);
    return this.content.setStatus(resourceKey(resource), id(itemId), status, user);
  }

  @Delete(":id")
  @HttpCode(204)
  @Require("resource", "delete")
  remove(
    @Param("resource") resource: string,
    @Param("id") itemId: string,
    @CurrentUser() user: SessionUser,
  ) {
    return this.content.remove(resourceKey(resource), id(itemId), user);
  }
}

@ApiTags("admin content")
@ApiBearerAuth()
@Controller({ path: "admin/programme", version: "1" })
class ProgrammeToolsController {
  constructor(private readonly content: ContentService) {}

  @Get("conflicts")
  @Require("activities", "read")
  conflicts(@Query("eventId") eventId?: string) {
    return this.content.conflicts(eventId ? id(eventId) : undefined);
  }
}

@Module({
  controllers: [ContentController, ProgrammeToolsController],
  providers: [ContentService],
  exports: [ContentService],
})
export class ContentModule {}
