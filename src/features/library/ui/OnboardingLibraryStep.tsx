"use client";

import { useEffect } from "react";
import { Logo, Spinner } from "@/src/components/ui";
import { useLibrary } from "../hooks/useLibrary";
import { LibraryPicker } from "./LibraryPicker";

/**
 * The last onboarding step: start the new agency with hotels, services and
 * itineraries from the shared library. Skipped when the library is empty.
 */
export function OnboardingLibraryStep({
  agencyName,
  onFinish,
}: {
  agencyName: string;
  onFinish: () => void;
}) {
  const library = useLibrary({});
  const empty = library.isSuccess && library.data.length === 0;
  useEffect(() => {
    if (empty) onFinish();
  }, [empty, onFinish]);

  return (
    <div className="contours flex min-h-dvh flex-col px-5 py-6 sm:px-10">
      <header>
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col py-8">
        <p className="text-sm font-semibold text-lagoon">
          {agencyName} is ready
        </p>
        <h1 className="font-display mt-2 text-4xl leading-tight font-medium">
          Start with our library
        </h1>
        <p className="mt-3 text-ink-soft">
          Hotels, services and itineraries most agencies in Bhutan use, ready to
          import so you don&apos;t type them in. Pick what you use; you can
          change them afterwards, and import more any time from the Hotels,
          Services and Itineraries pages.
        </p>
        {library.isPending || empty ? (
          <div className="mt-10 flex justify-center">
            <Spinner label="Loading the library..." />
          </div>
        ) : (
          <div className="mt-6 flex max-h-[min(40rem,calc(100dvh-16rem))] min-h-[24rem] flex-col overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-line">
            <LibraryPicker
              onCancel={onFinish}
              cancelLabel="Skip for now"
              onDone={onFinish}
              doneLabel="Open my dashboard"
            />
          </div>
        )}
      </main>
    </div>
  );
}
