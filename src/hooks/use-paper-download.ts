import { useCallback, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { triggerDownload, sharePaper, canSharePaper } from "@/lib/download";
import {
  startPaperDownload,
  advancePaperDownload,
  startGuestPaperDownload,
  advanceGuestPaperDownload,
  type DownloadStep,
  type PaperResourceKind,
} from "@/lib/paper-jobs.functions";

/**
 * Downloads a purchased paper, generating it in short stages if needed.
 *
 * Each poll runs one stage server-side, so nothing ever hangs past a request
 * timeout and the toast shows exactly which stage is running. A resource can be
 * requested explicitly ("question", "markscheme" or the paired "both" ZIP);
 * omitting it keeps the original question-paper behaviour.
 */
export function usePaperDownload(opts?: { guestId?: string }) {
  const start = useServerFn(startPaperDownload);
  const advance = useServerFn(advancePaperDownload);
  const startGuest = useServerFn(startGuestPaperDownload);
  const advanceGuest = useServerFn(advanceGuestPaperDownload);

  // Busy state is keyed by purchase + resource so preparing the mark scheme
  // never blocks a different button, but the same button can't double-fire.
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ stage: number; totalStages: number; message: string } | null>(null);
  // Last successful download, so a Share button can stay visible after the toast.
  const [shareUrl, setShareUrl] = useState<{ key: string; url: string } | null>(null);
  const cancelled = useRef(false);
  const inFlight = useRef<Set<string>>(new Set());

  const download = useCallback(
    async (purchaseId: string, resource: PaperResourceKind = "question") => {
      const guestId = opts?.guestId;
      const key = `${purchaseId}:${resource}`;
      if (inFlight.current.has(key)) return;
      inFlight.current.add(key);
      cancelled.current = false;
      setBusyKey(key);
      const toastId = `paper-${key}`;

      const call = (advanceStep: boolean): Promise<DownloadStep> =>
        guestId
          ? (advanceStep ? advanceGuest : startGuest)({ data: { purchaseId, guestId, resource } })
          : (advanceStep ? advance : start)({ data: { purchaseId, resource } });

      try {
        let step = await call(false);
        let polls = 0;

        while (!step.ready) {
          if (step.failed) throw new Error(step.message);
          if (polls > 60) throw new Error("This is taking longer than usual. Tap download again to carry on.");
          setProgress({ stage: step.stage, totalStages: step.totalStages, message: step.message });
          toast.loading(step.message, {
            id: toastId,
            description: `Step ${Math.min(step.stage + 1, step.totalStages)} of ${step.totalStages}`,
          });
          if (cancelled.current) return;
          step = await call(true);
          polls += 1;
        }

        const shareable = canSharePaper();
        const what =
          step.resource === "markscheme"
            ? "Your mark scheme is ready"
            : step.resource === "both"
              ? "Your paper and mark scheme are ready"
              : "Your question paper is ready";
        toast.success(what, {
          id: toastId,
          description: shareable
            ? "The download has started. Tap Share to save it to Files or send it to another app."
            : "The download should start now.",
          duration: shareable ? 12000 : 6000,
          ...(shareable
            ? {
                action: {
                  label: "Share",
                  onClick: () => {
                    void sharePaper(step.url, step.fileName);
                  },
                },
              }
            : {}),
        });
        setShareUrl({ key, url: step.url });
        triggerDownload(step.url, step.fileName);
      } catch (e) {
        toast.error("Download problem", {
          id: toastId,
          description: (e as Error)?.message ?? "Something went wrong. Please tap download again to retry.",
        });
      } finally {
        inFlight.current.delete(key);
        setBusyKey(null);
        setProgress(null);
      }
    },
    [advance, advanceGuest, opts?.guestId, start, startGuest],
  );

  const cancel = useCallback(() => {
    cancelled.current = true;
  }, []);

  const share = useCallback(
    async (purchaseId: string, resource: PaperResourceKind = "question") => {
      const key = `${purchaseId}:${resource}`;
      if (!shareUrl || shareUrl.key !== key) return;
      const result = await sharePaper(shareUrl.url);
      if (result === "copied") toast.success("Link copied", { description: "Paste it anywhere to open your paper." });
      if (result === "unsupported") toast.error("Sharing isn't supported on this device");
    },
    [shareUrl],
  );

  return {
    download,
    busyKey,
    /** True while any resource for this purchase is preparing. */
    isBusy: (id: string) => busyKey?.startsWith(`${id}:`) ?? false,
    isBusyResource: (id: string, resource: PaperResourceKind = "question") => busyKey === `${id}:${resource}`,
    progress,
    cancel,
    share,
    canShare: canSharePaper(),
    canShareId: (id: string, resource: PaperResourceKind = "question") => shareUrl?.key === `${id}:${resource}`,
    lastUrl: shareUrl?.url ?? null,
  };
}
