/**
 * Wraps a promise so a stalled network/server call can never leave a loading
 * spinner up forever. On timeout the promise rejects, so callers land in their
 * normal error path ("couldn't load") instead of hanging.
 */
export function withTimeout<T>(promise: Promise<T>, ms = 15_000, label = "Request"): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = setTimeout(
      () => reject(new Error(`${label} took too long. Check your connection and try again.`)),
      ms,
    );
    promise.then(
      (value) => { clearTimeout(id); resolve(value); },
      (error) => { clearTimeout(id); reject(error); },
    );
  });
}
