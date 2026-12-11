import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultStatements,
  ownerAc,
  memberAc,
} from "better-auth/plugins/organization/access";

/**
 * All permissions available within a travel agency.
 */
export const statement = {
  ...defaultStatements,

  agency: ["read", "update", "delete"],
  teamManagement: ["read", "invite", "update", "remove"],
  customer: ["read", "create", "update", "delete"],
  quote: ["read", "create", "update", "delete"],
  /** assign: set who handles it. approve: answer approval requests. */
  booking: ["read", "create", "update", "cancel", "assign", "approve"],
  itinerary: ["read", "create", "update", "delete"],
  guest: ["read", "create", "update", "delete"],
  visa: ["read", "update"],

  hotel: ["read", "create", "update", "delete"],
  guide: ["read", "create", "update", "delete"],
  driver: ["read", "create", "update", "delete"],
  vehicle: ["read", "create", "update", "delete"],
  service: ["read", "create", "update", "delete"],
  /** Festivals and their dates, shown on bookings. */
  festival: ["read", "create", "update", "delete"],

  rate: ["read", "create", "update", "delete"],
  operation: ["read", "assign", "update"],

  payment: ["read", "create", "update"],
  invoice: ["read", "create", "update", "delete"],
  payable: ["read", "create", "update", "delete"],
  report: ["read"],

  subscription: ["read", "manage"],

  /** The trips a guide is assigned to (read-only, no prices). */
  myTrips: ["read"],
} as const;

/**
 * Type-safe permission requirements for authorization middleware.
 */
export type PermissionInput = Partial<{
  [Resource in keyof typeof statement]: Array<
    (typeof statement)[Resource][number]
  >;
}>;

/**
 * Creates the access control instance.
 */
export const ac = createAccessControl(statement);

/**
 * Shared application permissions.
 */
const agencyRead = {
  agency: ["read"],
} as const;

const teamManagement = {
  teamManagement: ["read", "invite", "update", "remove"],
} as const;

const salesPermissions = {
  customer: ["read", "create", "update", "delete"],
  itinerary: ["read", "create", "update", "delete"],
  quote: ["read", "create", "update", "delete"],
  booking: ["read", "create", "update", "cancel", "assign", "approve"],
  guest: ["read", "create", "update", "delete"],
  visa: ["read", "update"],
} as const;

const resourceManagement = {
  hotel: ["read", "create", "update", "delete"],
  guide: ["read", "create", "update", "delete"],
  driver: ["read", "create", "update", "delete"],
  vehicle: ["read", "create", "update", "delete"],
  service: ["read", "create", "update", "delete"],
  festival: ["read", "create", "update", "delete"],
} as const;

const financialPermissions = {
  payment: ["read", "create", "update"],
  invoice: ["read", "create", "update", "delete"],
  payable: ["read", "create", "update", "delete"],
  report: ["read"],
} as const;

/**
 * Owner:
 * Full agency access, including agency deletion and subscription management.
 */
export const owner = ac.newRole({
  ...ownerAc.statements,

  agency: ["read", "update", "delete"],
  ...teamManagement,
  ...salesPermissions,
  ...resourceManagement,

  rate: ["read", "create", "update", "delete"],
  operation: ["read", "assign", "update"],

  ...financialPermissions,

  subscription: ["read", "manage"],
});

/**
 * Manager:
 * Manages agency operations and staff but cannot delete the agency,
 * manage subscriptions, or directly change member roles through
 * Better Auth's built-in member-management endpoints.
 */
export const manager = ac.newRole({
  organization: ["update"],
  invitation: ["create", "cancel"],

  ...agencyRead,
  agency: ["read", "update"],

  ...teamManagement,
  ...salesPermissions,
  ...resourceManagement,

  rate: ["read", "create", "update", "delete"],
  operation: ["read", "assign", "update"],

  ...financialPermissions,

  subscription: ["read"],
});

/**
 * Staff:
 * Handles sales, reservations, guest information and visa tracking.
 * Resource information is read-only.
 */
export const staff = ac.newRole({
  ...memberAc.statements,

  ...agencyRead,
  customer: ["read", "create", "update"],
  itinerary: ["read"],
  quote: ["read", "create", "update"],
  booking: ["read", "create", "update"],
  guest: ["read", "create", "update"],
  visa: ["read", "update"],

  hotel: ["read"],
  guide: ["read"],
  driver: ["read"],
  vehicle: ["read"],
  service: ["read"],
  festival: ["read"],
});

/**
 * Accountant:
 * Handles financial records and reports.
 * Booking access is read-only.
 */
export const accountant = ac.newRole({
  ...memberAc.statements,

  ...agencyRead,

  itinerary: ["read"],
  booking: ["read"],
  // The booking page shows festivals around the trip.
  festival: ["read"],

  payment: ["read", "create", "update"],
  invoice: ["read", "create", "update"],
  payable: ["read", "create", "update"],
  report: ["read"],
});

/**
 * Guide:
 * Sees only the trips they're assigned to (matched by the email on their
 * guide profile): day plan, hotels, guests and crew. No prices, nothing else.
 */
export const guide = ac.newRole({
  ...memberAc.statements,

  myTrips: ["read"],
});

/**
 * Organization roles registered with Better Auth.
 *
 * owner: Owner
 * admin: Manager
 * guide: Guide
 * member: Staff (legacy compatibility)
 */
export const organizationRoles = {
  owner,
  admin: manager,
  staff,
  accountant,
  guide,
  member: staff,
} as const;
