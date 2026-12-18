import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const response = await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    if (response.status === 101) return response;
    const headers = new Headers(response.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=(), payment=()");
    if (headers.get("Content-Type")?.includes("text/html")) {
      headers.set("Cache-Control", "private, no-store");
      headers.append("Content-Security-Policy", "object-src 'none'; base-uri 'self'");
      if (!import.meta.env.DEV) {
        headers.set("Content-Security-Policy-Report-Only", [
          "default-src 'self'", "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:", "frame-src https://www.google.com",
          "connect-src 'self'", "form-action 'self'", "frame-ancestors 'self'",
        ].join("; "));
      }
    }
    return new Response(response.body, {status:response.status,statusText:response.statusText,headers});
  },
};

export default worker;
