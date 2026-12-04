import { Suspense } from "react";
import { AgencyPage } from "@/src/features/admin/ui/AgencyPage";

// Reads the route params, so it sits inside <Suspense>.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <AgencyPage />
    </Suspense>
  );
}
