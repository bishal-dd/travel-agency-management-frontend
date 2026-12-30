"use client";

import { rememberSignedIn } from "@/src/lib/signedInHint";
import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type ComponentType,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  ChartColumn,
  Library,
  History,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import { Logo } from "@/src/features/landing-page/ui/ui";
import { useAdminMe, useAdminOverview } from "../hooks/useAdmin";
import type { AgencyStatus } from "../types/admin";
import { STATUS } from "./format";

type Icon = ComponentType<{ size?: number; "aria-hidden"?: boolean }>;

const MAIN: { href: string; label: string; icon: Icon }[] = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/admin/analytics", label: "Analytics", icon: ChartColumn },
  { href: "/admin/agencies", label: "Agencies", icon: Building2 },
  { href: "/admin/payments", label: "Payments", icon: Wallet },
  { href: "/admin/library", label: "Library", icon: Library },
  { href: "/admin/activity", label: "Activity log", icon: History },
];

/**
 * Admin colours. Overrides the teal accent variables for the admin area only,
 * so links, focus rings and highlights go grey and the sidebar goes dark:
 * you can tell at a glance you're in admin, not an agency.
 */
const ADMIN_THEME = {
  "--color-lagoon": "#27272a",
  "--color-lagoon-deep": "#18181b",
  "--color-lagoon-tint": "#f4f4f5",
} as CSSProperties & Record<string, string>;
const SURFACE = "bg-zinc-900";

const BY_STATUS: { status: AgencyStatus; dot: string }[] = [
  { status: "trialing", dot: "bg-sky-400" },
  { status: "active", dot: "bg-emerald-400" },
  { status: "grace", dot: "bg-marigold" },
  { status: "expired", dot: "bg-red-400" },
];

const itemBase =
  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150";
const itemCls = (on: boolean) =>
  `${itemBase} ${on ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/10 hover:text-white"}`;

/** Nav links. `pathname`/`status` are null in the prerendered fallback. */
function NavList({
  pathname,
  status,
}: {
  pathname: string | null;
  status: string | null;
}) {
  const { data: o } = useAdminOverview();
  const onList = pathname === "/admin/agencies";

  return (
    <>
      <ul className="space-y-0.5">
        {MAIN.map(({ href, label, icon: Icon }) => {
          const on =
            pathname !== null &&
            (href === "/admin"
              ? pathname === "/admin"
              : href === "/admin/agencies"
                ? (onList && !status) || pathname.startsWith(`${href}/`)
                : pathname.startsWith(href));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={itemCls(on)}
              >
                <Icon size={16} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="mt-7 mb-1.5 px-3 text-xs font-semibold text-white/40">
        Agencies by status
      </p>
      <ul className="space-y-0.5">
        {BY_STATUS.map(({ status: s, dot }) => {
          const on = onList && status === s;
          const n = o?.byStatus[s];
          return (
            <li key={s}>
              <Link
                href={`/admin/agencies?status=${s}`}
                aria-current={on ? "page" : undefined}
                className={itemCls(on)}
              >
                <span
                  className={`ml-1 size-2 shrink-0 rounded-full ${dot}`}
                  aria-hidden="true"
                />
                <span className="ml-1">{STATUS[s].label}</span>
                <span className="ml-auto text-xs tabular-nums text-white/45">
                  {n ?? ""}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ActiveNavList() {
  return (
    <NavList
      pathname={usePathname()}
      status={useSearchParams().get("status")}
    />
  );
}

function Sidebar({
  email,
  signingOut,
  onSignOut,
}: {
  email: string;
  signingOut: boolean;
  onSignOut: () => void;
}) {
  return (
    <aside className={`flex h-full flex-col gap-6 p-5 text-white ${SURFACE}`}>
      <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] px-3.5 py-3 text-white ring-1 ring-inset ring-white/10">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/15">
          <ShieldCheck size={18} aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold">HMT Admin</span>
          <span className="block text-xs text-white/55">All agencies</span>
        </span>
      </div>

      <nav aria-label="Admin" className="-mx-2 flex-1 overflow-y-auto px-2">
        {/* usePathname()/useSearchParams() must sit inside <Suspense> */}
        <Suspense fallback={<NavList pathname={null} status={null} />}>
          <ActiveNavList />
        </Suspense>
      </nav>

      <div className="space-y-3 border-t border-white/10 pt-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-marigold text-sm font-bold"
          >
            {email.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Super admin</p>
            <p className="truncate text-xs text-white/55">{email}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            aria-label={signingOut ? "Signing out" : "Sign out"}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-white ring-1 ring-inset ring-white/20 transition-colors hover:bg-white/10 hover:ring-white/40 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <LogOut size={15} />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}

/** Top bar search: jumps to the agency list with the search filled in. */
function AgencySearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className="relative min-w-0 flex-1 lg:max-w-md lg:pl-12"
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim();
        router.push(
          v
            ? `/admin/agencies?search=${encodeURIComponent(v)}`
            : "/admin/agencies",
        );
        setQ(""); // the agency list shows the search from here on
      }}
    >
      <Search
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-white/50 lg:left-[3.875rem]"
      />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Find an agency by name, email or ID"
        aria-label="Find an agency"
        className="h-10 w-full rounded-full bg-white/10 pr-4 pl-10 text-sm text-white outline-none placeholder:text-white/50 focus:bg-white/15 focus:ring-2 focus:ring-white/40"
      />
    </form>
  );
}

function CloseOnNavigate({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    onNavigate();
  }, [pathname, search, onNavigate]);
  return null;
}

function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 text-center">
      <div>
        <p className="text-sm font-semibold text-ink-soft">404</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
          Page not found
        </h1>
        <Link
          href="/"
          className="mt-4 inline-block text-sm font-semibold text-lagoon-deep hover:underline"
        >
          Go to Help Make Travel
        </Link>
      </div>
    </main>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { data: me, isPending, isError } = useAdminMe();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  async function signOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      rememberSignedIn(false);
    } finally {
      queryClient.clear();
      window.location.replace("/sign-in");
    }
  }

  // Dialogs render on <body>, outside this wrapper: give them the admin colours
  // too while admin is open, and put the agency colours back on the way out.
  useEffect(() => {
    const style = document.body.style;
    for (const [k, v] of Object.entries(ADMIN_THEME)) style.setProperty(k, v);
    return () => {
      for (const k of Object.keys(ADMIN_THEME)) style.removeProperty(k);
    };
  }, []);

  // Drawer open: lock page scroll, close on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeMenu();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, closeMenu]);

  // Always render {children} (hidden until we know): Next.js layouts must keep
  // their segment, see DashboardShell.
  if (isPending || isError || !me)
    return (
      <>
        {isPending ? (
          <main
            className="grid min-h-dvh place-items-center bg-paper"
            aria-busy="true"
          >
            <Loader2
              className="animate-spin text-ink-soft"
              aria-label="Loading"
            />
          </main>
        ) : (
          <NotFound />
        )}
        <div hidden>{children}</div>
      </>
    );

  const sidebar = (
    <Sidebar email={me.email} signingOut={signingOut} onSignOut={signOut} />
  );

  return (
    <div className="min-h-dvh bg-zinc-50" style={ADMIN_THEME}>
      <Suspense fallback={null}>
        <CloseOnNavigate onNavigate={closeMenu} />
      </Suspense>

      <header
        className={`sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/10 px-4 text-white lg:gap-0 lg:px-0 ${SURFACE}`}
      >
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation"
          className="grid size-9 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <Menu size={18} />
        </button>
        {/* Exactly the sidebar's width on desktop, so search lines up with the content */}
        <div className="hidden shrink-0 items-center gap-2.5 sm:flex lg:h-full lg:w-[17rem] lg:px-5">
          <Logo tone="dark" />
          <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-semibold text-zinc-900">
            Admin
          </span>
        </div>
        <AgencySearch />
        <span className="hidden lg:block lg:w-8" aria-hidden="true" />
      </header>

      <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div
          className={`hidden lg:sticky lg:top-16 lg:block lg:h-[calc(100dvh-4rem)] ${SURFACE}`}
        >
          {sidebar}
        </div>
        <main className="min-w-0 p-5 sm:p-8 lg:p-12">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>

      {menuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
        >
          <div
            className="absolute inset-0 bg-ink/40"
            onClick={closeMenu}
            aria-hidden="true"
          />
          <div
            className={`animate-rise relative flex h-dvh w-[17rem] max-w-[85vw] flex-col shadow-deep [animation-duration:0.25s] ${SURFACE}`}
          >
            <div className="flex h-16 shrink-0 items-center justify-end border-b border-white/10 px-3">
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close navigation"
                className="grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="min-h-0 flex-1">{sidebar}</div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Page title row used by every admin page. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-ink-soft">{description}</p>
        )}
      </div>
      {actions}
    </div>
  );
}

export function StatusPill({
  status,
  free,
}: {
  status: keyof typeof STATUS;
  free?: boolean;
}) {
  const s = free ? { label: "Free", cls: "bg-mist text-ink" } : STATUS[status];
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}
    >
      {s.label}
    </span>
  );
}
