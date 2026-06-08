import { createStart, createMiddleware } from "@tanstack/react-start";
import { attachSupabaseAuth } from "@/integrations/clerk/auth-attacher";

import { renderErrorPage } from "./lib/error-page";

const errorMiddleware = createMiddleware().server(async ({ request, next }) => {
  try {
    // Bypass redirects/error wrapping for internal email routes and the
    // public one-click unsubscribe API — they handle their own auth/output.
    const url = new URL(request.url);
    if (url.pathname.startsWith("/lovable/") || url.pathname === "/email/unsubscribe") {
      return await next();
    }
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware],
  functionMiddleware: [attachSupabaseAuth],
}));
