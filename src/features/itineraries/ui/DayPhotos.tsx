"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ImagePlus, Loader2, X } from "lucide-react";
import {
  DAY_IMAGE_TYPES,
  MAX_DAY_IMAGES,
  uploadDayImage,
} from "../api/dayImages";
import type { DayImage } from "../types/itinerary";

/**
 * Up to 3 photos for a day. Each is uploaded as soon as it's picked; the day
 * keeps the file names and they're saved with the itinerary or booking.
 * The first photo is the large one in the "With images" PDF.
 */
export function DayPhotos({
  value,
  onChange,
  onAdd,
  onBusyChange,
  upload = uploadDayImage,
}: {
  value: DayImage[];
  /** Removing or reordering. */
  onChange: (images: DayImage[]) => void;
  /** A photo finished uploading (added after whatever is there by then). */
  onAdd: (image: DayImage) => void;
  /** True while a photo is uploading, so the dialog can wait before closing. */
  onBusyChange?: (busy: boolean) => void;
  /** Where photos go (the agency's folder by default; the library's in admin). */
  upload?: typeof uploadDayImage;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<{ name: string; done: number }[]>(
    [],
  );
  const [error, setError] = useState("");
  const room = MAX_DAY_IMAGES - value.length - uploading.length;

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const picked = [...files].slice(0, Math.max(room, 0));
    if (files.length > picked.length)
      setError(`A day can have at most ${MAX_DAY_IMAGES} photos.`);
    if (!picked.length) return;

    setUploading((u) => [
      ...u,
      ...picked.map((f) => ({ name: f.name, done: 0 })),
    ]);
    onBusyChange?.(true);
    for (const file of picked) {
      try {
        const image = await upload(file, (done) =>
          setUploading((u) =>
            u.map((x) => (x.name === file.name ? { ...x, done } : x)),
          ),
        );
        onAdd(image);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't upload the photo.");
      } finally {
        setUploading((u) => {
          const i = u.findIndex((x) => x.name === file.name);
          return i < 0 ? u : [...u.slice(0, i), ...u.slice(i + 1)];
        });
      }
    }
    onBusyChange?.(false);
  }

  function moveFirst(index: number) {
    const next = [...value];
    const [img] = next.splice(index, 1);
    onChange([img!, ...next]);
  }

  return (
    <div>
      <ul className="grid grid-cols-3 gap-2">
        {value.map((img, i) => (
          <li
            key={img.file}
            className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-mist ring-1 ring-inset ring-line"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.url}
              alt={`Photo ${i + 1}`}
              className="size-full object-cover"
            />
            {i === 0 && value.length > 1 && (
              <span className="absolute left-1.5 top-1.5 rounded-full bg-ink/75 px-2 py-0.5 text-[11px] font-semibold text-white">
                Main
              </span>
            )}
            <div className="absolute right-1.5 top-1.5 flex gap-1">
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => moveFirst(i)}
                  aria-label={`Make photo ${i + 1} the main photo`}
                  title="Make this the main photo"
                  className="grid size-7 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onChange(value.filter((_, k) => k !== i))}
                aria-label={`Remove photo ${i + 1}`}
                className="grid size-7 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-red-50 hover:text-red-600"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
        {uploading.map((u) => (
          <li
            key={`up-${u.name}`}
            className="grid aspect-[4/3] place-items-center rounded-lg bg-mist text-xs text-ink-soft ring-1 ring-inset ring-line"
          >
            <span className="flex flex-col items-center gap-1">
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              {Math.round(u.done * 100)}%
            </span>
          </li>
        ))}
        {room > 0 && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line text-sm font-semibold text-ink-soft transition-colors hover:border-lagoon-deep hover:text-lagoon-deep"
            >
              <ImagePlus size={18} aria-hidden="true" />
              Add photo
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept={DAY_IMAGE_TYPES.join(",")}
        multiple
        hidden
        onChange={(e) => {
          void add(e.target.files);
          e.target.value = "";
        }}
      />
      <p className="mt-1.5 text-xs text-ink-soft">
        {error ? (
          <span className="text-red-700">{error}</span>
        ) : (
          `Up to ${MAX_DAY_IMAGES} photos (JPG, PNG or WebP). They show in the "With images" PDF; the first is the largest.`
        )}
      </p>
    </div>
  );
}
