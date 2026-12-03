"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  AdminApiError,
  getAgency,
  getAnalytics,
  getMe,
  getOverview,
  listActivity,
  listAgencies,
  listPayments,
  runAgencyAction,
  type AgencyAction,
} from "../api/admin";
import type { AgencyStatus, AnalyticsRange, AuditAction } from "../types/admin";

export function useAdminMe() {
  return useQuery({
    queryKey: ["admin", "me"],
    queryFn: getMe,
    retry: (n, e) => !(e instanceof AdminApiError && e.status === 404) && n < 2,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminOverview() {
  return useQuery({ queryKey: ["admin", "overview"], queryFn: getOverview });
}

export function useAdminAgencies(q: {
  search: string;
  status: AgencyStatus | "";
  page: number;
}) {
  return useQuery({
    queryKey: ["admin", "agencies", q],
    queryFn: () => listAgencies(q),
    placeholderData: keepPreviousData,
  });
}

export function useAdminAgency(id: string) {
  return useQuery({
    queryKey: ["admin", "agency", id],
    queryFn: () => getAgency(id),
  });
}

export function useAgencyAction(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: AgencyAction) => runAgencyAction(id, a),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
}

export function useAdminPayments(q: { search: string; page: number }) {
  return useQuery({
    queryKey: ["admin", "payments", q],
    queryFn: () => listPayments(q),
    placeholderData: keepPreviousData,
  });
}

export function useAdminActivity(q: {
  action: AuditAction | "";
  page: number;
}) {
  return useQuery({
    queryKey: ["admin", "activity", q],
    queryFn: () => listActivity(q),
    placeholderData: keepPreviousData,
  });
}

export function useAdminAnalytics(range: AnalyticsRange) {
  return useQuery({
    queryKey: ["admin", "analytics", range],
    queryFn: () => getAnalytics(range),
    placeholderData: keepPreviousData,
  });
}
