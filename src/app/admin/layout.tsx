import type { Metadata } from "next";
import { AdminShell } from "@/src/features/admin/ui/AdminShell";

export const metadata: Metadata = {
  title: "HMT Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
