const LOOPBACK_HOSTNAMES = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

function parseHostHeader(rawHost: string): { hostname: string; host: string } | null {
  const trimmed = rawHost.trim();
  if (!trimmed || /[\s/@?#\\]/.test(trimmed)) return null;
  try {
    const parsed = new URL(`http://${trimmed}`);
    if (parsed.username || parsed.password || parsed.pathname !== "/") {
      return null;
    }
    return {
      hostname: parsed.hostname.toLowerCase(),
      host: parsed.host.toLowerCase(),
    };
  } catch {
    return null;
  }
}

export function isLoopbackHostname(hostname: string): boolean {
  return LOOPBACK_HOSTNAMES.has(hostname.toLowerCase());
}

/**
 * Protects Drawlel's local-only API against DNS rebinding and cross-origin CSRF
 * from arbitrary websites open in the creator's browser.
 *
 * Non-browser local callers (such as `mcp/server.mjs` and `curl`) send no
 * `Origin` header and are allowed as long as `Host` is a loopback address.
 */
export function guardLocalRequest(
  request: Request,
  options: { requireSameOrigin?: boolean } = {}
): Response | null {
  const rawHost = request.headers.get("host");
  let parsedHost: { hostname: string; host: string } | null = null;

  if (rawHost) {
    parsedHost = parseHostHeader(rawHost);
    if (!parsedHost || !isLoopbackHostname(parsedHost.hostname)) {
      return Response.json(
        { error: "Forbidden: Drawlel API accepts loopback hosts only." },
        { status: 403 }
      );
    }
  }

  if (options.requireSameOrigin) {
    const origin = request.headers.get("origin");
    if (origin !== null) {
      const trimmedOrigin = origin.trim();
      if (!trimmedOrigin || trimmedOrigin.toLowerCase() === "null") {
        return Response.json(
          { error: "Forbidden: cross-origin mutation rejected." },
          { status: 403 }
        );
      }
      let originUrl: URL;
      try {
        originUrl = new URL(trimmedOrigin);
      } catch {
        return Response.json(
          { error: "Forbidden: invalid Origin header." },
          { status: 403 }
        );
      }
      if (
        (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") ||
        !isLoopbackHostname(originUrl.hostname)
      ) {
        return Response.json(
          { error: "Forbidden: cross-origin mutation rejected." },
          { status: 403 }
        );
      }
      if (parsedHost && originUrl.host.toLowerCase() !== parsedHost.host) {
        return Response.json(
          { error: "Forbidden: Origin does not match Host." },
          { status: 403 }
        );
      }
    }
  }

  return null;
}
