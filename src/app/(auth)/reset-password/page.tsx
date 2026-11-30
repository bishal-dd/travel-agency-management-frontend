import { Suspense } from "react";
import type { Metadata } from "next";
import { ResetPasswordForm } from "@/src/features/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a new password · Help Make Travel",
};

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-medium">
        Choose a new password
      </h1>
      <p className="mt-3 text-ink-soft">
        Pick something you don&apos;t use on other sites.
      </p>
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
