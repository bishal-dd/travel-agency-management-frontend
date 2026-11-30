"use client";

import { useLayoutEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Field, SubmitButton, isEmail } from "./fields";
import { authClient } from "@/src/lib/auth-client";

const ROUTES = {
  signIn: "/sign-in",
  /** The page the emailed link opens. */
  resetPassword: "/reset-password",
} as const;

type Status = "idle" | "submitting" | "sent";

/**
 * Asks for an email and sends a reset link to it.
 * Uses `useSearchParams` (for `?email=`), so render it inside <Suspense>.
 */
export function ForgotPasswordForm() {
  const prefilledEmail = useSearchParams().get("email") ?? undefined;

  const [status, setStatus] = useState<Status>("idle");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [sentTo, setSentTo] = useState("");
  /** Changing the key remounts the form, clearing every field. */
  const [formKey, setFormKey] = useState(0);

  // Reset when Next.js hides this page with <Activity>, so coming back
  // shows a fresh form instead of an old "check your email" message.
  useLayoutEffect(() => {
    return () => {
      setStatus("idle");
      setEmailError("");
      setFormError("");
      setSentTo("");
      setFormKey((key) => key + 1);
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;

    const email = String(
      new FormData(event.currentTarget).get("email") ?? "",
    ).trim();

    setFormError("");
    if (!isEmail(email)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailError("");
    setStatus("submitting");

    try {
      const { error } = await authClient.requestPasswordReset({
        email,
        // Must be a full URL on the frontend: the email link goes to the
        // backend first, which checks the token and sends people here.
        redirectTo: new URL(ROUTES.resetPassword, window.location.origin)
          .href,
      });

      if (error) {
        setFormError(
          error.status === 429
            ? "Too many tries. Wait a minute and try again."
            : (error.message ?? "Unable to send the reset link."),
        );
        setStatus("idle");
        return;
      }

      // Same answer whether or not the account exists, so this page can't
      // be used to check who has an account.
      setSentTo(email);
      setStatus("sent");
    } catch {
      setFormError("Unable to connect to the server. Please try again.");
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <>
        <div
          role="status"
          className="mt-8 rounded-2xl bg-lagoon-tint p-5 text-lagoon-deep"
        >
          <p className="font-semibold">Check your email</p>
          <p className="mt-1 text-sm">
            If there&apos;s an account for{" "}
            <span className="font-semibold">{sentTo}</span>, we sent it a link
            to choose a new password. The link expires in 1 hour.
          </p>
          <p className="mt-3 text-sm">
            Nothing after a few minutes? Check your spam folder, or{" "}
            <button
              type="button"
              onClick={() => {
                setStatus("idle");
                setFormKey((key) => key + 1);
              }}
              className="font-semibold underline underline-offset-2"
            >
              try another email
            </button>
            .
          </p>
        </div>

        <p className="mt-8 text-center text-sm text-ink-soft">
          <Link
            href={ROUTES.signIn}
            className="font-semibold text-lagoon hover:text-lagoon-deep"
          >
            Back to sign in
          </Link>
        </p>
      </>
    );
  }

  const isBusy = status === "submitting";

  return (
    <>
      <form
        key={formKey}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isBusy}
        className="mt-8 space-y-5"
      >
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@youragency.com"
          defaultValue={sentTo || prefilledEmail}
          error={emailError}
        />

        {formError && (
          <p role="alert" className="text-sm text-red-600">
            {formError}
          </p>
        )}

        <SubmitButton disabled={isBusy}>
          {isBusy ? "Sending link..." : "Send reset link"}
        </SubmitButton>
      </form>

      <p className="mt-8 text-center text-sm text-ink-soft">
        Remembered it?{" "}
        <Link
          href={ROUTES.signIn}
          className="font-semibold text-lagoon hover:text-lagoon-deep"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}
