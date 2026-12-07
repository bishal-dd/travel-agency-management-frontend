import { postToStorage } from "../../booking-files/api/bookingFiles";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

/** Same as the backend: PNG, JPG or WebP up to 2 MB. */
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;

async function send<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BACKEND_URL}/agency/logo${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await res.json().catch(() => null);
  if (!res.ok) throw new Error(result?.message || "Something went wrong");
  return result as T;
}

/** Upload a new logo: signed form → straight to S3 → make it the agency's logo. */
export async function uploadLogo(file: File, onProgress: (f: number) => void) {
  const { data } = await send<{
    data: {
      file: string;
      upload: {
        url: string;
        fields: Record<string, string>;
        expiresIn: number;
      };
    };
  }>("POST", "/upload", { contentType: file.type, sizeBytes: file.size });
  await postToStorage(data.upload, file, onProgress);
  const done = await send<{ data: { logo: string } }>("POST", "/complete", {
    file: data.file,
  });
  return done.data.logo;
}

export const removeLogo = () => send<unknown>("DELETE", "");
