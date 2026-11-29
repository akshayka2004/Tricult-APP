import { Body, Controller, Get, HttpCode, Module, Post } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ApiBearerAuth, ApiBody, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { loginSchema, PASSWORD_MIN, type SessionUser } from "@tricult/shared";
import { z } from "zod";
import { Audit } from "../common/audit";
import { openApiSchema, validate, ZodPipe } from "../common/validation";
import { Database } from "../database/database.module";
import { AuthService } from "./auth.service";
import { AnyAdmin, AuthGuard, CurrentUser, Public } from "./guard";
import { hashPassword, verifyPassword } from "./password";
import { BadRequestException, Inject } from "@nestjs/common";
import { CONFIG, type Config } from "../config";

const login = loginSchema.extend({
  code: z
    .string()
    .regex(/^\d{6}$/, "Enter the 6-digit code")
    .optional(),
});

const changePassword = z.strictObject({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`).max(200),
});

@ApiTags("auth")
@Controller({ path: "auth", version: "1" })
class AuthController {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    private readonly auth: AuthService,
    private readonly database: Database,
    private readonly audit: Audit,
  ) {}

  @Public()
  @Throttle({
    default: { limit: () => Number(process.env.LOGIN_LIMIT_PER_MINUTE || 10), ttl: 60_000 },
  })
  @Post("login")
  @HttpCode(200)
  @ApiBody({ schema: openApiSchema(login) as object })
  login(@Body(new ZodPipe(login)) body: z.infer<typeof login>) {
    return this.auth.login(body.email, body.password, body.code);
  }

  @ApiBearerAuth()
  @AnyAdmin()
  @Get("me")
  me(@CurrentUser() user: SessionUser) {
    return user;
  }

  /** Ends every session for the signed-in account. */
  @ApiBearerAuth()
  @AnyAdmin()
  @Post("logout")
  @HttpCode(204)
  async logout(@CurrentUser() user: SessionUser) {
    await this.database.db.adminUser.update({
      where: { id: user.id },
      data: { sessionVersion: { increment: 1 } },
    });
  }

  @ApiBearerAuth()
  @AnyAdmin()
  @Post("password")
  @HttpCode(204)
  @ApiBody({ schema: openApiSchema(changePassword) as object })
  async password(@CurrentUser() user: SessionUser, @Body() raw: unknown) {
    if (this.config.AUTH_MODE !== "local") {
      throw new BadRequestException("Change your password with your sign-in provider");
    }
    const body = validate(changePassword, raw);
    const row = await this.database.db.adminUser.findUniqueOrThrow({ where: { id: user.id } });
    if (!row.passwordHash || !(await verifyPassword(body.currentPassword, row.passwordHash))) {
      throw new BadRequestException("The current password is incorrect");
    }
    await this.database.db.adminUser.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(body.newPassword),
        sessionVersion: { increment: 1 },
      },
    });
    await this.audit.record(user, {
      action: "auth.password",
      targetType: "users",
      targetId: user.id,
      summary: "Changed password",
    });
  }
}

@Module({
  controllers: [AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [AuthService],
})
export class AuthModule {}
