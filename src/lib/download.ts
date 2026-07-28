/**
 * Mobile-safe file download.
 *
 * `window.open(..., "_blank")` is silently blocked by mobile Safari/Chrome when
 * it happens after an await (the user-gesture has expired), which left the
 * download button spinning forever. Using a same-tab anchor with `download`
 * works reliably on every browser.
 */
export function triggerDownload(url: string, filename?: string) {
  if (typeof document === "undefined") return;
  const a = document.createElement("a");
  a.href = url;
  if (filename) a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 0);
}

/** Rejects if a promise doesn't settle in time, so buttons never spin forever. */
export function withTimeout<T>(promise: Promise<T>, ms = 15000, message = "Download failed, tap to retry"): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}
