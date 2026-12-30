"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  adminAgencySources,
  adminDeleteLibraryItem,
  adminGetLibraryItem,
  adminListLibrary,
  adminPublish,
  adminRefreshLibraryItem,
  adminUpdateLibraryItem,
  getLibraryItem,
  importFromLibrary,
  listLibrary,
} from "../api/library";
import type { LibraryKind, LibraryStatus } from "../types/library";

// ---------- agencies ----------

export function useLibrary(
  q: { kind?: LibraryKind; search?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: ["library", "list", q],
    queryFn: () => listLibrary(q),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useLibraryItem(id: string | null) {
  return useQuery({
    queryKey: ["library", "item", id],
    queryFn: () => getLibraryItem(id!),
    enabled: !!id,
  });
}

/** Import, then refresh the agency's own lists. */
export function useImportFromLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: importFromLibrary,
    onSuccess: () => {
      for (const key of ["library", "hotels", "services", "itineraries"])
        queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
}

// ---------- HMT admin ----------

export function useAdminLibrary(q: {
  kind?: LibraryKind;
  search?: string;
  status?: LibraryStatus;
}) {
  return useQuery({
    queryKey: ["admin", "library", "list", q],
    queryFn: () => adminListLibrary(q),
    placeholderData: keepPreviousData,
  });
}

export function useAdminLibraryItem(id: string) {
  return useQuery({
    queryKey: ["admin", "library", "item", id],
    queryFn: () => adminGetLibraryItem(id),
  });
}

export function useAdminAgencySources(organizationId: string | null) {
  return useQuery({
    queryKey: ["admin", "library", "sources", organizationId],
    queryFn: () => adminAgencySources(organizationId!),
    enabled: !!organizationId,
  });
}

function useRefreshAdminLibrary() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "library"] });
}

export function useAdminPublish() {
  const refresh = useRefreshAdminLibrary();
  return useMutation({ mutationFn: adminPublish, onSuccess: refresh });
}

export function useAdminUpdateLibraryItem(id: string) {
  const refresh = useRefreshAdminLibrary();
  return useMutation({
    mutationFn: (input: {
      status?: LibraryStatus;
      fields?: Record<string, unknown>;
    }) => adminUpdateLibraryItem(id, input),
    onSuccess: refresh,
  });
}

export function useAdminRefreshLibraryItem(id: string) {
  const refresh = useRefreshAdminLibrary();
  return useMutation({
    mutationFn: () => adminRefreshLibraryItem(id),
    onSuccess: refresh,
  });
}

export function useAdminDeleteLibraryItem() {
  const refresh = useRefreshAdminLibrary();
  return useMutation({
    mutationFn: adminDeleteLibraryItem,
    onSuccess: refresh,
  });
}
