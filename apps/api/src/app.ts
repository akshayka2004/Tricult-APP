import "reflect-metadata";
import { ConsoleLogger, Module, VersioningType } from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { buildSchema, RESOURCE_KEYS, RESOURCES } from "@tricult/shared";
import type { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import { AuthModule } from "./auth/auth.module";
import { AuditModule } from "./common/audit";
import { ErrorFilter } from "./common/errors";
import { openApiSchema } from "./common/validation";
import { CONFIG, type Config } from "./config";
import { DatabaseModule } from "./database/database.module";
import { AdminModule } from "./modules/admin.module";
import { BundleModule } from "./modules/bundle";
import { ContentModule } from "./modules/content.module";
import { MediaModule } from "./modules/media.module";
import { PublicModule } from "./modules/public.module";
import { StorageModule } from "./modules/storage";

@Module({
  imports: [
    ThrottlerModule.forRoot([
      { ttl: 60_000, limit: () => Number(process.env.RATE_LIMIT_PER_MINUTE || 3000) },
    ]),
    DatabaseModule,
    AuditModule,
    StorageModule,
    BundleModule,
    // Order matters: rate limiting runs before sign-in checks.
    AuthModule,
    ContentModule,
    MediaModule,
    AdminModule,
    // Last, so its collection routes never shadow the others.
    PublicModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
class AppModule {}

export async function createApp({ quiet = false } = {}) {
  const deployed = ["production", "staging"].includes(process.env.APP_ENV ?? "");
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: quiet ? ["error"] : new ConsoleLogger({ json: deployed }),
    abortOnError: false,
  });
  const config = app.get<Config>(CONFIG);

  if (config.TRUST_PROXY_HOPS) app.set("trust proxy", config.TRUST_PROXY_HOPS);
  // Media is loaded by the dashboard and the web build from other origins.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.enableCors({
    origin: config.corsOrigins,
    exposedHeaders: ["ETag"],
    maxAge: 600,
  });
  app.useBodyParser("json", { limit: "200kb" });

  if (!quiet) {
    // Method, path, status and duration only: no addresses, headers or bodies.
    const log = new ConsoleLogger("Http", { json: deployed });
    app.use((req: Request, res: Response, next: NextFunction) => {
      const started = Date.now();
      res.on("finish", () =>
        log.log(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`),
      );
      next();
    });
  }

  if (config.STORAGE_DRIVER === "local") {
    app.useStaticAssets(config.uploadDir, {
      prefix: "/media/",
      index: false,
      dotfiles: "deny",
      maxAge: "365d",
      immutable: true,
    });
  }

  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();

  if (!deployed) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle("TRICULT API")
        .setDescription("Public event content and the organiser administration API.")
        .setVersion("1.0")
        .addBearerAuth()
        .build(),
    );
    document.components ??= {};
    document.components.schemas = {
      ...document.components.schemas,
      ...Object.fromEntries(
        RESOURCE_KEYS.map((key) => [
          RESOURCES[key].singular.replace(/(^|\s)\w/g, (c) => c.trim().toUpperCase()),
          openApiSchema(buildSchema(RESOURCES[key].fields)) as object,
        ]),
      ),
    };
    SwaggerModule.setup("docs", app, document);
  }
  return app;
}
