"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";

// Fades to white for COVER_MS, changes page, then fades the new page in (the cover's CSS
// transition, .page-cover in globals.css).
const COVER_MS = 280;
// If the new page hasn't arrived by then, uncover anyway rather than stay white.
const GIVE_UP_MS = 4000;
const EVENT = "page-transition";

/**
 * Goes to another page of the site through the white fade. For code that navigates without a
 * link (the navbar's section buttons on other pages); plain internal links are caught by
 * PageTransition itself.
 */
export function transitionTo(href: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: href }));
}

/**
 * Page changes fade to white and back, under the navbar: a white cover (z-40, the fixed navbar is
 * z-50) fades in over the old page, the route changes underneath it, and it fades out over the
 * new one. Internal link clicks are intercepted (capture phase), so `next/link` and plain links
 * both get it; browser back and forward change page directly. With reduced motion the cover just
 * blinks on and off.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  // The page that is being covered; the cover shows while that's still the current one.
  const [coveredFrom, setCoveredFrom] = useState<string | null>(null);
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    // The new page is here: uncover (the cover fades out).
    setPrevPath(pathname);
    setCoveredFrom(null);
  }
  const covered = coveredFrom !== null && coveredFrom === pathname;

  useEffect(() => {
    let pushTimer = 0;
    let giveUpTimer = 0;
    const go = (href: string) => {
      const url = new URL(href, window.location.href);
      // Same page (or just a hash on it): nothing to fade.
      if (url.pathname === window.location.pathname) {
        router.push(url.pathname + url.search + url.hash);
        return;
      }
      setCoveredFrom(window.location.pathname);
      window.clearTimeout(pushTimer);
      window.clearTimeout(giveUpTimer);
      pushTimer = window.setTimeout(() => router.push(url.pathname + url.search + url.hash), reduceMotion ? 0 : COVER_MS);
      giveUpTimer = window.setTimeout(() => setCoveredFrom(null), GIVE_UP_MS);
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      // Studio is a separate app; let it load normally.
      if (url.pathname.startsWith("/studio") || url.pathname.startsWith("/admin")) return;
      event.preventDefault();
      go(link.href);
    };
    const onTransition = (event: Event) => go((event as CustomEvent<string>).detail);

    document.addEventListener("click", onClick, true);
    window.addEventListener(EVENT, onTransition);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(EVENT, onTransition);
      window.clearTimeout(pushTimer);
      window.clearTimeout(giveUpTimer);
    };
  }, [router, reduceMotion]);

  return (
    <>
      {children}
      <div className="page-cover" data-covered={covered || undefined} aria-hidden="true" />
    </>
  );
}
