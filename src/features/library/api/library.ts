import { uploadDayImage } from "@/src/features/itineraries/api/dayImages";
import type {
  AdminLibraryRow,
  AgencyLibraryRow,
  ImportResult,
  LibraryData,
  LibraryItem,
  LibraryKind,
  LibraryStatus,
} from "../types/library";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL;

export class LibraryApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function send<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BACKEND}${path}`, {
    method,
    credentials: "include",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok)
    throw new LibraryApiError(
      json?.message ?? "Something went wrong",
      res.status,
    );
  return json as T;
}

const query = (q: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};

// ---------- agencies ----------

export const listLibrary = (q: { kind?: LibraryKind; search?: string }) =>
  send<{ data: AgencyLibraryRow[] }>("GET", `/library${query(q)}`).then(
    (r) => r.data,
  );

export const getLibraryItem = (id: string) =>
  send<{ data: LibraryItem }>("GET", `/library/${id}`).then((r) => r.data);

export const importFromLibrary = (ids: string[]) =>
  send<{ data: ImportResult }>("POST", "/library/import", { ids }).then(
    (r) => r.data,
  );

// ---------- HMT admin ----------

export const adminListLibrary = (q: {
  kind?: LibraryKind;
  search?: string;
  status?: LibraryStatus;
}) =>
  send<{ data: AdminLibraryRow[] }>("GET", `/admin/library${query(q)}`).then(
    (r) => r.data,
  );

export const adminGetLibraryItem = (id: string) =>
  send<{ data: LibraryItem }>("GET", `/admin/library/${id}`).then(
    (r) => r.data,
  );

export const adminCreateLibraryItem = (input: {
  kind: LibraryKind;
  data: LibraryData;
  status?: LibraryStatus;
}) =>
  send<{ data: { id: string } }>("POST", "/admin/library", input).then(
    (r) => r.data,
  );

export const adminUpdateLibraryItem = (
  id: string,
  input: { status?: LibraryStatus; data?: LibraryData },
) =>
  send<{ data: LibraryItem }>("PATCH", `/admin/library/${id}`, input).then(
    (r) => r.data,
  );

export const adminDeleteLibraryItem = (id: string) =>
  send<unknown>("DELETE", `/admin/library/${id}`);

/** A day photo for a library itinerary (the library's own folder). */
export const uploadLibraryImage = (
  file: File,
  onProgress?: (fraction: number) => void,
) => uploadDayImage(file, onProgress, "/admin/library/images/upload");
