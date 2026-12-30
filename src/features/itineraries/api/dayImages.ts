import { postToStorage } from "../../booking-files/api/bookingFiles";
import type { DayImage } from "../types/itinerary";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

/** Same as the backend: at most 3 photos a day, JPG, PNG or WebP. */
export const MAX_DAY_IMAGES = 3;
export const DAY_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** Bigger photos are scaled down in the browser before uploading. */
const MAX_SIDE = 2400;
const SMALL_ENOUGH = 1.5 * 1024 * 1024;

/**
 * Scales a large photo down (longest side 2400 px, JPEG) so uploads stay
 * quick and the PDF small. Small photos are sent as they are.
 */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    if (longest <= MAX_SIDE && file.size <= SMALL_ENOUGH) return file;
    const scale = Math.min(1, MAX_SIDE / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.86),
    );
    return blob ?? file;
  } finally {
    bitmap.close();
  }
}

/**
 * Uploads one day photo: scaled down if large, then signed form → straight
 * to S3. Returns the file name to save with the day, and a local link to
 * show it until the itinerary or booking is saved.
 */
export async function uploadDayImage(
  file: File,
  onProgress: (fraction: number) => void = () => {},
  /** The signing endpoint: the agency's day photos, or the library's (admin). */
  endpoint = "/day-images/upload",
): Promise<DayImage> {
  if (!DAY_IMAGE_TYPES.includes(file.type))
    throw new Error("Use a JPG, PNG or WebP photo.");
  let blob: Blob;
  try {
    blob = await shrink(file);
  } catch {
    throw new Error("That photo couldn't be read. Try a JPG or PNG.");
  }
  const res = await fetch(`${BACKEND_URL}${endpoint}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contentType: blob.type, sizeBytes: blob.size }),
  });
  const result = await res.json().catch(() => null);
  if (!res.ok)
    throw new Error(result?.message || "Couldn't start the photo upload");
  const data = result.data as {
    file: string;
    upload: { url: string; fields: Record<string, string>; expiresIn: number };
  };
  await postToStorage(
    data.upload,
    new File([blob], file.name, { type: blob.type }),
    onProgress,
  );
  return { file: data.file, url: URL.createObjectURL(blob) };
}
