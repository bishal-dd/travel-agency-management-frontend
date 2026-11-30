"use client";

import { useLayoutEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Field, SubmitButton } from "./fields";
import { authClient } from "@/src/lib/auth-client";

const ROUTES = {
  signIn: "/sign-in",
  forgotPassword: "/forgot-password",
} as const;

const MIN_PASSWORD_LENGTH = 8;

type Status = "idle" | "submitting" | "done";
type FieldErrors = Partial<Record<"password" | "confirm", string>>;

/** The link was used, expired, or is missing its token. */
function LinkProblem() {
  return (
    <>
      <div role="alert" className="mt-8 rounded-2xl bg-red-50 p-5 text-red-800">
        <p className="font-semibold">This link doesn&apos;t work anymore</p>
        <p className="mt-1 text-sm">
          Reset links work once and expire after 1 hour. Ask for a new one and
          use the latest email.
        </p>
      </div>
      <p className="mt-8 text-center text-sm text-ink-soft">
        <Link
          href={ROUTES.forgotPassword}
          className="font-semibold text-lagoon hover:text-lagoon-deep"
        >
          Send a new link
        </Link>
      </p>
    </>
  );
}

/**
 * Opened from the reset email: the backend checks the link and sends people
 * here with `?token=…` (or `?error=INVALID_TOKEN`).
 * Uses `useSearchParams`, so render it inside <Suspense>.
 */
export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const linkError = searchParams.get("error");

  const [status, setStatus] = useState<Status>("idle");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [badLink, setBadLink] = useState(false);
  const [formKey, setFormKey] = useState(0);

  // Reset when Next.js hides this page with <Activity>.
  useLayoutEffect(() => {
    return () => {
      setStatus("idle");
      setFieldErrors({});
      setFormError("");
      setBadLink(false);
      setFormKey((key) => key + 1);
    };
  }, []);

  if (status === "done") {
    return (
      <>
        <div
          role="status"
          className="mt-8 rounded-2xl bg-lagoon-tint p-5 text-lagoon-deep"
        >
          <p className="font-semibold">Password changed</p>
          <p className="mt-1 text-sm">
            Sign in with your new password. For your safety, you&apos;ve been
            signed out on your other devices.
          </p>
        </div>
        <Link
          href={ROUTES.signIn}
          className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-ink text-sm font-semibold text-white hover:bg-ink/90"
        >
          Sign in
        </Link>
      </>
    );
  }

  if (!token || linkError || badLink) return <LinkProblem />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting" || !token) return;

    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");

    const errors: FieldErrors = {};
    if (password.length < MIN_PASSWORD_LENGTH)
      errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    else if (confirm !== password) errors.confirm = "The passwords don't match.";

    setFieldErrors(errors);
    setFormError("");
    if (Object.keys(errors).length > 0) return;

    setStatus("submitting");
    try {
      const { error } = await authClient.resetPassword({
        newPassword: password,
        token,
      });

      if (error) {
        if (error.code === "INVALID_TOKEN") setBadLink(true);
        else setFormError(error.message ?? "Unable to change your password.");
        setStatus("idle");
        return;
      }
      setStatus("done");
    } catch {
      setFormError("Unable to connect to the server. Please try again.");
      setStatus("idle");
    }
  }

  const isBusy = status === "submitting";

  return (
    <form
      key={formKey}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isBusy}
      className="mt-8 space-y-5"
    >
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        error={fieldErrors.password}
      />

      <Field
        label="Type it again"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={fieldErrors.confirm}
      />

      {formError && (
        <p role="alert" className="text-sm text-red-600">
          {formError}
        </p>
      )}

      <SubmitButton disabled={isBusy}>
        {isBusy ? "Saving..." : "Save new password"}
      </SubmitButton>
    </form>
  );
}
