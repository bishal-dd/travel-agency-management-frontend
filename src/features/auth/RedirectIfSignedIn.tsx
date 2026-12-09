"use client";

import {
  HIDE_IF_SIGNED_IN_SCRIPT,
  endAuthCheck,
  rememberSignedIn,
} from "@/src/lib/signedInHint";
import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/src/lib/auth-client";
import { safeCallbackUrl } from "@/src/lib/redirect";
import { ADMIN_HOME, isSuperAdmin } from "@/src/lib/superAdmin";

/**
 * Sends someone who is already signed in away from the home page and the
 * sign-in / sign-up pages: to `?callbackURL=` when there is one, else the
 * admin home for super admins, else the dashboard (same as signing in).
 *
 * Only the first session check counts. Signing in or up on the page itself
 * is left to the form, which knows where to go next (e.g. onboarding).
 */
export function RedirectIfSignedIn({
  children,
  waitForSession = false,
}: {
  children: ReactNode;
  /**
   * Auth pages: show nothing until the session is known, so the form doesn't
   * flash. Without it (the home page) the page is server-rendered as usual and
   * hidden early only in browsers that were signed in last time.
   */
  waitForSession?: boolean;
}) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const decided = useRef(false);

  useEffect(() => {
    if (isPending || decided.current) return;
    decided.current = true;
    rememberSignedIn(!!session?.user);
    // Show the page again: signed out, it's the landing page; signed in,
    // the landing page is already gone (rendered null below) and the next
    // page must not stay hidden.
    endAuthCheck();
    if (!session?.user) return;
    const callback = new URLSearchParams(window.location.search).get(
      "callbackURL",
    );
    const fallback = isSuperAdmin(session.user) ? ADMIN_HOME : "/dashboard";
    router.replace(safeCallbackUrl(callback, fallback));
  }, [isPending, session, router]);

  if (waitForSession)
    return isPending ? <div className="min-h-80" aria-busy="true" /> : children;

  // Home page: signed in (e.g. clicked a link back here) → straight on.
  if (session?.user) return null;
  return (
    <>
      {/* On a fresh load, hides the page before it's drawn if this browser
          was signed in last time, until the session check above settles. */}
      <script dangerouslySetInnerHTML={{ __html: HIDE_IF_SIGNED_IN_SCRIPT }} />
      {children}
    </>
  );
}
