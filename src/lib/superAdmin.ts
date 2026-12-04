/**
 * Is this signed-in user an HMT super admin (Better Auth admin plugin role)?
 * Only for routing and showing links: the backend checks every /admin request.
 */
export function isSuperAdmin(user: unknown) {
  const role = (user as { role?: string | null } | null | undefined)?.role;
  return (
    !!role &&
    role
      .split(",")
      .map((r) => r.trim())
      .includes("admin")
  );
}

export const ADMIN_HOME = "/admin";
