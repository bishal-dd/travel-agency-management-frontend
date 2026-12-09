/**
 * Fetches a file the backend generates (with the session cookie) and saves
 * it under `filename`. Throws with the backend's message when it fails.
 */
export async function downloadFile(url: string, filename: string) {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const result = await res.json().catch(() => null);
    throw new Error(result?.message || "Couldn't create the PDF");
  }
  const blobUrl = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
