import { Suspense } from "react";
import { AdminLibraryItemPage } from "@/src/features/library/ui/AdminLibraryItemPage";

// Reads the route params, so it sits inside <Suspense>.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <AdminLibraryItemPage />
    </Suspense>
  );
}
