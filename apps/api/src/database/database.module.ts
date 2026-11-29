import { Global, Inject, Injectable, Module, type OnModuleDestroy } from "@nestjs/common";
import { CONFIG, type Config, loadConfig } from "../config";
import { createPrisma, type PrismaClient } from "./prisma";

@Injectable()
export class Database implements OnModuleDestroy {
  readonly db: PrismaClient;

  constructor(@Inject(CONFIG) config: Config) {
    this.db = createPrisma(config.DATABASE_URL);
  }

  async onModuleDestroy() {
    await this.db.$disconnect();
  }
}

/** Configuration and database, available to every module. */
@Global()
@Module({
  providers: [{ provide: CONFIG, useFactory: () => loadConfig() }, Database],
  exports: [CONFIG, Database],
})
export class DatabaseModule {}
