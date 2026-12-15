import type { Instrumentation } from "next";
import { logger } from "@/lib/logger";

/**
 * ACX.4: every unhandled server error (page, route handler, Server Action, middleware) as one
 * structured log line. Logs the route pattern, never the URL: /trip/access/<token> and
 * /proposal/<token> carry secrets.
 * shortcut: errors reach the platform logs only; send them to an error tracker here once one is chosen (Blockers).
 */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  logger.error("unhandled request error", error, {
    method: request.method,
    route: context.routePath,
    routeType: context.routeType,
    digest: error && typeof error === "object" && "digest" in error ? String(error.digest) : undefined,
  });
};
