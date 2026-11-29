import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import type { Role, SessionUser } from "@tricult/shared";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import { Audit } from "../common/audit";
import { CONFIG, type Config } from "../config";
import { Database } from "../database/database.module";
import type { AdminUser } from "../database/prisma";
import { hashPassword, verifyPassword } from "./password";

const SESSION_HOURS = 8;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
const ISSUER = "tricult-api";
const PRIVILEGED: readonly Role[] = ["SUPER_ADMIN", "OPERATIONS_ADMIN"];
const WRONG = "Email or password is incorrect";

export interface Session {
  token: string;
  expiresAt: string;
  user: SessionUser;
}

const toSessionUser = (u: AdminUser): SessionUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  roles: u.roles,
});

@Injectable()
export class AuthService {
  private jwks?: ReturnType<typeof createRemoteJWKSet>;
  private dummyHash?: Promise<string>;

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    private readonly database: Database,
    private readonly audit: Audit,
  ) {}

  private get secret() {
    return new TextEncoder().encode(this.config.AUTH_JWT_SECRET);
  }

  async login(email: string, password: string, code?: string): Promise<Session> {
    return this.config.AUTH_MODE === "supabase"
      ? this.supabaseLogin(email, password, code)
      : this.localLogin(email, password);
  }

  private async localLogin(email: string, password: string): Promise<Session> {
    const db = this.database.db;
    const user = await db.adminUser.findUnique({ where: { email } });
    if (!user?.passwordHash || !user.active) {
      // Spend the same time as a real check so accounts cannot be discovered by timing.
      this.dummyHash ??= hashPassword("not-a-real-password");
      await verifyPassword(password, await this.dummyHash);
      throw new UnauthorizedException(WRONG);
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException(`Too many attempts. Try again in ${LOCK_MINUTES} minutes.`);
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      const failed = user.failedLogins + 1;
      const lock = failed >= MAX_FAILURES;
      await db.adminUser.update({
        where: { id: user.id },
        data: {
          failedLogins: lock ? 0 : failed,
          lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
        },
      });
      if (lock) {
        await this.audit.record(user, {
          action: "auth.locked",
          targetType: "users",
          targetId: user.id,
          summary: "Account locked after repeated failed sign-ins",
        });
      }
      throw new UnauthorizedException(WRONG);
    }
    const expires = new Date(Date.now() + SESSION_HOURS * 3_600_000);
    const token = await new SignJWT({ sv: user.sessionVersion })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user.id)
      .setIssuer(ISSUER)
      .setIssuedAt()
      .setExpirationTime(expires)
      .sign(this.secret);
    await this.signedIn(user);
    return { token, expiresAt: expires.toISOString(), user: toSessionUser(user) };
  }

  private async supabase(path: string, body: unknown, bearer?: string) {
    const response = await fetch(`${this.config.SUPABASE_URL}/auth/v1/${path}`, {
      method: "POST",
      headers: {
        apikey: this.config.SUPABASE_ANON_KEY!,
        "content-type": "application/json",
        ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new UnauthorizedException(WRONG);
    return (await response.json()) as Record<string, any>;
  }

  private async supabaseLogin(email: string, password: string, code?: string): Promise<Session> {
    let session = await this.supabase("token?grant_type=password", { email, password });
    const factor = session.user?.factors?.find(
      (f: { status: string; factor_type: string }) =>
        f.status === "verified" && f.factor_type === "totp",
    );
    if (factor) {
      if (!code) throw new UnauthorizedException("Enter the code from your authenticator app");
      const token = session.access_token as string;
      const challenge = await this.supabase(`factors/${factor.id}/challenge`, {}, token);
      session = await this.supabase(
        `factors/${factor.id}/verify`,
        { challenge_id: challenge.id, code },
        token,
      );
    }
    const user = await this.authenticate(session.access_token);
    await this.signedIn(
      await this.database.db.adminUser.findUniqueOrThrow({ where: { id: user.id } }),
    );
    return {
      token: session.access_token,
      expiresAt: new Date(Date.now() + Number(session.expires_in) * 1000).toISOString(),
      user,
    };
  }

  private async signedIn(user: AdminUser) {
    await this.database.db.adminUser.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
    await this.audit.record(user, {
      action: "auth.login",
      targetType: "users",
      targetId: user.id,
      summary: "Signed in",
    });
  }

  /** Resolves a bearer token to an active administrator. Roles are read fresh every time. */
  async authenticate(token: string): Promise<SessionUser> {
    try {
      return this.config.AUTH_MODE === "supabase"
        ? await this.authenticateSupabase(token)
        : await this.authenticateLocal(token);
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException("Sign in again");
    }
  }

  private async authenticateLocal(token: string) {
    const { payload } = await jwtVerify(token, this.secret, {
      issuer: ISSUER,
      algorithms: ["HS256"],
    });
    const user = await this.database.db.adminUser.findUnique({ where: { id: payload.sub } });
    if (!user?.active || user.sessionVersion !== payload.sv) {
      throw new UnauthorizedException("Sign in again");
    }
    return toSessionUser(user);
  }

  private async authenticateSupabase(token: string) {
    const issuer = `${this.config.SUPABASE_URL}/auth/v1`;
    this.jwks ??= createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
    const { payload } = await jwtVerify(token, this.jwks, {
      issuer,
      audience: "authenticated",
      algorithms: ["ES256", "RS256"],
    });
    const db = this.database.db;
    const email = String(payload.email ?? "").toLowerCase();
    let user = await db.adminUser.findUnique({ where: { externalId: payload.sub! } });
    if (!user && email) {
      // First sign-in of an invited administrator links the provider account.
      const invited = await db.adminUser.findUnique({ where: { email } });
      if (invited && !invited.externalId) {
        user = await db.adminUser.update({
          where: { id: invited.id },
          data: { externalId: payload.sub },
        });
      }
    }
    if (!user?.active) throw new UnauthorizedException("This account has no dashboard access");
    const privileged = user.roles.some((r) => PRIVILEGED.includes(r));
    if (this.config.REQUIRE_ADMIN_MFA && privileged && payload.aal !== "aal2") {
      throw new UnauthorizedException("Multi-factor sign-in is required for this account");
    }
    return toSessionUser(user);
  }
}
