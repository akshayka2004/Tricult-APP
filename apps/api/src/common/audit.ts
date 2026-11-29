import { Global, Injectable, Module } from "@nestjs/common";
import type { SessionUser } from "@tricult/shared";
import { Database } from "../database/database.module";

export interface AuditEntry {
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
}

@Injectable()
export class Audit {
  constructor(private readonly database: Database) {}

  async record(actor: Pick<SessionUser, "id" | "email">, entry: AuditEntry) {
    await this.database.db.auditLog.create({
      data: { actorId: actor.id, actorEmail: actor.email, ...entry },
    });
  }
}

@Global()
@Module({ providers: [Audit], exports: [Audit] })
export class AuditModule {}
