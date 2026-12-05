import { NextRequest } from "next/server";

type Handler = (req: NextRequest) => Promise<Response>;

/**
 * Routes the components' relative `fetch("/api/...")` calls to the real Next route handlers,
 * so component tests exercise the same contract the browser does.
 */
export async function createRouteFetch() {
  const routes: Record<string, { GET?: Handler; POST?: Handler }> = {
    "/api/photos": await import("@/app/api/photos/route"),
    "/api/videos": await import("@/app/api/videos/route"),
    "/api/about": (await import("@/app/api/about/route")) as { GET: Handler },
    "/api/profile": (await import("@/app/api/profile/route")) as { GET: Handler },
    "/api/landing-videos": await import("@/app/api/landing-videos/route"),
    "/api/recent-works": await import("@/app/api/recent-works/route"),
    "/api/metrics": await import("@/app/api/metrics/route"),
    "/api/email": await import("@/app/api/email/route"),
    "/api/unsubscribe": await import("@/app/api/unsubscribe/route"),
  };

  const calls: string[] = [];

  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost");
    calls.push(url.pathname + url.search);
    const route = routes[url.pathname];
    const method = (init?.method ?? "GET").toUpperCase() as "GET" | "POST";
    const handler = route?.[method];
    if (!handler) return new Response("Not found", { status: 404 });
    return handler(new NextRequest(url, init as ConstructorParameters<typeof NextRequest>[1]));
  };

  return { fetch: fetchImpl, calls };
}
