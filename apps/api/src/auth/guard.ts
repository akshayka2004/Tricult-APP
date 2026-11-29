import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { type Action, can, isResourceKey, type SessionUser, type Subject } from "@tricult/shared";
import type { Request } from "express";
import { AuthService } from "./auth.service";

const PUBLIC = "auth:public";
const REQUIRE = "auth:require";

/** Opens a route to anonymous callers. Every other route needs a signed-in administrator. */
export const Public = () => SetMetadata(PUBLIC, true);

/** Subject "resource" means the `:resource` path parameter. */
export const Require = (subject: Subject | "resource", action: Action) =>
  SetMetadata(REQUIRE, { subject, action });

/** Marks a route open to any signed-in administrator. */
export const AnyAdmin = () => SetMetadata(REQUIRE, "any");

export type AuthedRequest = Request & { user: SessionUser };

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthedRequest>().user,
);

export function assertCan(user: SessionUser, subject: Subject, action: Action) {
  if (!can(user.roles, subject, action)) {
    throw new ForbiddenException("Your role does not allow this");
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, targets)) return true;

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const [scheme, token] = (request.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) throw new UnauthorizedException("Sign in to continue");
    request.user = await this.auth.authenticate(token);

    const rule = this.reflector.getAllAndOverride<
      "any" | { subject: Subject | "resource"; action: Action } | undefined
    >(REQUIRE, targets);
    // A protected route without a stated rule is a mistake, so it is refused.
    if (!rule) throw new ForbiddenException("This route has no access rule");
    if (rule === "any") return true;

    let subject = rule.subject;
    if (subject === "resource") {
      const key = String(request.params.resource);
      // Unknown resources fall through to the handler, which answers 404.
      if (!isResourceKey(key)) return true;
      subject = key;
    }
    assertCan(request.user, subject, rule.action);
    return true;
  }
}
