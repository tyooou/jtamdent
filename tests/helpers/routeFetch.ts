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
    "/api/companies": await import("@/app/api/companies/route"),
    "/api/testimonials": await import("@/app/api/testimonials/route"),
    "/api/services": await import("@/app/api/services/route"),
    "/api/team": await import("@/app/api/team/route"),
    "/api/faqs": await import("@/app/api/faqs/route"),
    "/api/contact-photo": (await import("@/app/api/contact-photo/route")) as { GET: Handler },
    "/api/email": await import("@/app/api/email/route"),
    "/api/unsubscribe": await import("@/app/api/unsubscribe/route"),
  };

  const calls: string[] = [];
  const pending = new Set<Promise<Response>>();

  const handle = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost");
    calls.push(url.pathname + url.search);
    const route = routes[url.pathname];
    const method = (init?.method ?? "GET").toUpperCase() as "GET" | "POST";
    const handler = route?.[method];
    if (!handler) return new Response("Not found", { status: 404 });
    return handler(new NextRequest(url, init as ConstructorParameters<typeof NextRequest>[1]));
  };

  const fetchImpl = (input: RequestInfo | URL, init?: RequestInit) => {
    const promise = handle(input, init);
    pending.add(promise);
    promise.finally(() => pending.delete(promise)).catch(() => {});
    return promise;
  };

  /** Waits for in-flight requests so they can't leak into the next test. */
  async function idle() {
    while (pending.size) await Promise.allSettled([...pending]);
    // Let components finish handling the responses.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return { fetch: fetchImpl, calls, idle };
}
