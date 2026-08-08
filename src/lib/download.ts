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

/** True when this browser can share a downloaded file to other apps / Files. */
export function canSharePaper(): boolean {
  if (typeof navigator === "undefined") return false;
  return typeof navigator.share === "function";
}

/**
 * Shares a generated paper with the OS share sheet, so students can save it to
 * Files or send it to another app. Falls back to sharing the link, then to
 * copying it, so the button always does something useful.
 */
export async function sharePaper(url: string, filename = "Revizo-Practice-Paper.pdf"): Promise<"file" | "link" | "copied" | "unsupported"> {
  if (typeof navigator === "undefined") return "unsupported";
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };

  try {
    const res = await fetch(url);
    if (res.ok) {
      const blob = await res.blob();
      const file = new File([blob], filename, { type: blob.type || "application/pdf" });
      if (nav.canShare?.({ files: [file] }) && typeof nav.share === "function") {
        await nav.share({ files: [file], title: filename });
        return "file";
      }
    }
  } catch {
    // Fall through to link sharing (e.g. blocked fetch or cancelled share).
  }

  try {
    if (typeof nav.share === "function") {
      await nav.share({ title: filename, url });
      return "link";
    }
  } catch {
    return "unsupported";
  }

  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "unsupported";
  }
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
