import type {
  FestivalInput,
  FestivalRangeResponse,
  FestivalResponse,
  FestivalsResponse,
} from "../types/festival";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

/** The server's own message ("The dates … overlap"), not its raw JSON. */
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    let message = text;
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? text;
    } catch {
      // not JSON: use the text as it is
    }
    throw new Error(message || "Something went wrong");
  }
  return res.json();
}

export async function getFestivals(): Promise<FestivalsResponse> {
  const res = await fetch(`${BACKEND_URL}/festivals`, {
    credentials: "include",
  });
  return handleResponse(res);
}

/** Festivals held during from–to, or within `nearbyDays` of it. */
export async function getFestivalsInRange(
  from: string,
  to: string,
  nearbyDays: number,
): Promise<FestivalRangeResponse> {
  const query = new URLSearchParams({
    from,
    to,
    nearbyDays: String(nearbyDays),
  });
  const res = await fetch(`${BACKEND_URL}/festivals/range?${query}`, {
    credentials: "include",
  });
  return handleResponse(res);
}

export async function createFestival(
  data: FestivalInput,
): Promise<FestivalResponse> {
  const res = await fetch(`${BACKEND_URL}/festivals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function updateFestival(
  festivalId: string,
  data: FestivalInput,
): Promise<FestivalResponse> {
  const res = await fetch(`${BACKEND_URL}/festivals/${festivalId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function deleteFestival(
  festivalId: string,
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${BACKEND_URL}/festivals/${festivalId}`, {
    method: "DELETE",
    credentials: "include",
  });
  return handleResponse(res);
}
