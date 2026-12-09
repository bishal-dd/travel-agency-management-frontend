import { Suspense } from "react";
import {
  ServiceConfirmationsPage,
  ServiceConfirmationsSkeleton,
} from "@/src/features/confirmations/ServiceConfirmationsPage";

// must sit inside <Suspense> (Next.js instant navigation). The skeleton is prerendered.
export default function Page() {
  return (
    <Suspense fallback={<ServiceConfirmationsSkeleton />}>
      <ServiceConfirmationsPage />
    </Suspense>
  );
}
