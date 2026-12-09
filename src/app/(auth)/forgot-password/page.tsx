import { RedirectIfSignedIn } from "@/src/features/auth/RedirectIfSignedIn";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/src/features/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password · Help Make Travel",
};

export default function ForgotPasswordPage() {
  return (
    <RedirectIfSignedIn waitForSession>
      <>
        <h1 className="font-display text-4xl font-medium">
          Forgot your password?
        </h1>
        <p className="mt-3 text-ink-soft">
          Enter the email you sign in with and we&apos;ll send you a link to
          choose a new one.
        </p>
        <Suspense fallback={null}>
          <ForgotPasswordForm />
        </Suspense>
      </>
    </RedirectIfSignedIn>
  );
}
