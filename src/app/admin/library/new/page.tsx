import { Suspense } from "react";
import { AdminLibraryNewPage } from "@/src/features/library/ui/AdminLibraryItemPage";

// Reads ?kind=, so it sits inside <Suspense>.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <AdminLibraryNewPage />
    </Suspense>
  );
}
