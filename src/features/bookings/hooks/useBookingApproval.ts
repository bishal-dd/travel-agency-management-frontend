import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authClient } from "@/src/lib/auth-client";
import {
  assignBooking,
  getBookingTeam,
  requestBookingApproval,
  respondToBookingApproval,
  withdrawBookingApproval,
} from "../api/booking";
import { storeBooking } from "./bookingCache";

/** Owners and managers assign bookings and approve them (mirrors the backend). */
export const isApproverRole = (role?: string | null) =>
  role === "owner" || role === "admin";

/** The signed-in user's id and role in the active agency. */
export function useMyMembership() {
  const { data: session } = authClient.useSession();
  const { data: org } = authClient.useActiveOrganization();
  const userId = session?.user.id;
  const role = (
    org as { members?: { userId: string; role: string }[] } | null | undefined
  )?.members?.find((m) => m.userId === userId)?.role;
  return { userId, role, isApprover: isApproverRole(role) };
}

/** Who a booking can be assigned to; canApprove marks owners and managers. */
export function useBookingTeam(enabled = true) {
  const { data, isPending } = useQuery({
    queryKey: ["booking-team"],
    queryFn: getBookingTeam,
    enabled,
    staleTime: 60_000,
  });
  return { team: data?.data ?? [], isPending };
}

export function useAssignBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { bookingId: string; userId: string | null }) =>
      assignBooking(v.bookingId, v.userId),
    onSuccess: (response) => storeBooking(queryClient, response),
  });
}

export function useRequestApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { bookingId: string; approverId: string; note: string }) =>
      requestBookingApproval(v.bookingId, v.approverId, v.note),
    onSuccess: (response) => storeBooking(queryClient, response),
  });
}

export function useWithdrawApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) => withdrawBookingApproval(bookingId),
    onSuccess: (response) => storeBooking(queryClient, response),
  });
}

export function useRespondToApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      bookingId: string;
      decision: "approve" | "return";
      note: string;
    }) => respondToBookingApproval(v.bookingId, v.decision, v.note),
    onSuccess: (response) => storeBooking(queryClient, response),
  });
}
