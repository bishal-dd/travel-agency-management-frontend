import { Suspense } from "react";
import { AgenciesPage } from "@/src/features/admin/ui/AgenciesPage";

// Reads the URL (?status=), so it sits inside <Suspense>.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <AgenciesPage />
    </Suspense>
  );
}
