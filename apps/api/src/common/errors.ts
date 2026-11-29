import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from "@nestjs/common";
import type { ApiError } from "@tricult/shared";
import type { Response } from "express";
import { Prisma } from "../database/prisma";

const NAMES: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  413: "Payload Too Large",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

/** One error shape for the whole API. Internal details are logged, never returned. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger("Errors");

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    let status = 500;
    let message = "Something went wrong";
    let details: ApiError["details"];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === "string") message = body;
      else {
        const b = body as { message?: string | string[]; details?: ApiError["details"] };
        message = Array.isArray(b.message)
          ? b.message.join(", ")
          : (b.message ?? exception.message);
        details = b.details;
      }
      if (status === 429) message = "Too many requests. Wait a minute and try again.";
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === "P2025") [status, message] = [404, "Not found"];
      else if (exception.code === "P2002") [status, message] = [409, "That entry already exists"];
      else if (exception.code === "P2003") [status, message] = [409, "This item is still in use"];
    } else if (typeof (exception as { status?: number })?.status === "number") {
      // Body parser errors (malformed JSON, oversized body).
      status = (exception as { status: number }).status;
      message = status === 413 ? "The request is too large" : "The request could not be read";
    }

    if (status >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }
    const payload: ApiError = {
      statusCode: status,
      error: NAMES[status] ?? "Error",
      message,
      ...(details ? { details } : {}),
    };
    response.status(status).json(payload);
  }
}
