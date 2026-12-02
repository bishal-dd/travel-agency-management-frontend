"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authClient } from "@/src/lib/auth-client";
import { getBilling } from "../api/billing";

function useOrgId() {
  const { data } = authClient.useActiveOrganization();
  return data?.id;
}

/** The agency's trial / plan status. Refreshed every few minutes and on focus. */
export function useBilling() {
  const orgId = useOrgId();
  return useQuery({
    queryKey: ["billing", orgId],
    queryFn: getBilling,
    enabled: !!orgId,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
  });
}

export function useRefreshBilling() {
  const qc = useQueryClient();
  const orgId = useOrgId();
  return () => qc.invalidateQueries({ queryKey: ["billing", orgId] });
}
