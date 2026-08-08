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
} from "@/lib/paper-jobs.functions";


/**
 * Downloads a purchased paper, generating it in short stages if needed.
 *
 * Each poll runs one stage server-side, so nothing ever hangs past a request
 * timeout and the toast shows exactly which stage is running.
 */
export function usePaperDownload(opts?: { guestId?: string }) {
  const start = useServerFn(startPaperDownload);
  const advance = useServerFn(advancePaperDownload);
  const startGuest = useServerFn(startGuestPaperDownload);
  const advanceGuest = useServerFn(advanceGuestPaperDownload);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ stage: number; totalStages: number; message: string } | null>(null);
  // Last successful download, so a Share button can stay visible after the toast.
  const [shareUrl, setShareUrl] = useState<{ purchaseId: string; url: string } | null>(null);
  const cancelled = useRef(false);


  const download = useCallback(
    async (purchaseId: string) => {
      const guestId = opts?.guestId;
      cancelled.current = false;
      setBusyId(purchaseId);
      const toastId = `paper-${purchaseId}`;

      const call = (advanceStep: boolean): Promise<DownloadStep> =>
        guestId
          ? (advanceStep ? advanceGuest : startGuest)({ data: { purchaseId, guestId } })
          : (advanceStep ? advance : start)({ data: { purchaseId } });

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
        toast.success("Your paper is ready", {
          id: toastId,
          description: shareable
            ? "The download has started. Tap Share to save it to Files or send it to another app."
            : "The download should start now.",
          duration: shareable ? 12000 : 6000,
          ...(shareable
            ? {
                action: {
                  label: "Share",
                  onClick: () => { void sharePaper(step.url); },
                },
              }
            : {}),
        });
        setShareUrl({ purchaseId, url: step.url });
        triggerDownload(step.url);

      } catch (e) {
        toast.error("Download problem", { id: toastId, description: (e as Error)?.message ?? "Please try again." });
      } finally {
        setBusyId(null);
        setProgress(null);
      }
    },
    [advance, advanceGuest, opts?.guestId, start, startGuest],
  );

  const cancel = useCallback(() => {
    cancelled.current = true;
  }, []);

  const share = useCallback(
    async (purchaseId: string) => {
      if (!shareUrl || shareUrl.purchaseId !== purchaseId) return;
      const result = await sharePaper(shareUrl.url);
      if (result === "copied") toast.success("Link copied", { description: "Paste it anywhere to open your paper." });
      if (result === "unsupported") toast.error("Sharing isn't supported on this device");
    },
    [shareUrl],
  );

  return {
    download,
    busyId,
    isBusy: (id: string) => busyId === id,
    progress,
    cancel,
    share,
    canShare: canSharePaper(),
    canShareId: (id: string) => shareUrl?.purchaseId === id,
  };
}

