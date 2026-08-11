import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ATLAS_MAX_ATTACHMENTS,
  ATLAS_MAX_FILE_BYTES,
  type AtlasAttachment,
  getAtlasGuestOwnerId,
  resolveAtlasType,
} from "@/lib/atlas/attachments";

export type PendingAttachment = {
  id: string;
  name: string;
  type: string;
  size: number;
  previewUrl: string | null;
  status: "uploading" | "ready" | "error";
  progress: number;
  error?: string;
  uploaded?: AtlasAttachment;
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Handles picking, validating, uploading and removing Atlas attachments.
 * Uploads start immediately on selection so sending is always instant.
 */
export function useAtlasAttachments(getToken: () => Promise<string | null>) {
  const [items, setItems] = useState<PendingAttachment[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setInterval>>>({});

  useEffect(() => {
    return () => {
      Object.values(timers.current).forEach(clearInterval);
      items.forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const patch = useCallback((id: string, next: Partial<PendingAttachment>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...next } : i)));
  }, []);

  const upload = useCallback(
    async (id: string, file: File) => {
      // Optimistic progress: real byte-level progress isn't available on fetch,
      // so we ease towards 90% and snap to 100% on completion.
      timers.current[id] = setInterval(() => {
        setItems((prev) =>
          prev.map((i) => (i.id === id && i.status === "uploading" ? { ...i, progress: Math.min(90, i.progress + 9) } : i)),
        );
      }, 220);

      try {
        let token: string | null = null;
        try {
          token = await getToken();
        } catch {
          token = null;
        }
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/atlas/attachment", {
          method: "POST",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            "x-atlas-guest": getAtlasGuestOwnerId(),
          },
          body: form,
        });
        const payload = (await res.json().catch(() => null)) as
          | (AtlasAttachment & { error?: string })
          | { error?: string }
          | null;
        if (!res.ok || !payload || !("path" in payload)) {
          const message = (payload && "error" in payload && payload.error) || "Upload failed. Tap to retry.";
          patch(id, { status: "error", error: message, progress: 0 });
          toast.error(message);
          return;
        }
        patch(id, { status: "ready", progress: 100, uploaded: payload as AtlasAttachment });
      } catch {
        patch(id, { status: "error", error: "Upload failed. Check your connection and retry.", progress: 0 });
      } finally {
        clearInterval(timers.current[id]);
        delete timers.current[id];
      }
    },
    [getToken, patch],
  );

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;

      setItems((prev) => {
        const room = ATLAS_MAX_ATTACHMENTS - prev.length;
        if (room <= 0) {
          toast.error(`You can attach up to ${ATLAS_MAX_ATTACHMENTS} files per message.`);
          return prev;
        }
        const accepted: PendingAttachment[] = [];
        for (const file of list.slice(0, room)) {
          const type = resolveAtlasType(file.name, file.type);
          if (!type) {
            toast.error(`"${file.name}" isn't supported. Try PNG, JPG, WEBP, PDF, TXT or DOCX.`);
            continue;
          }
          if (file.size > ATLAS_MAX_FILE_BYTES) {
            toast.error(`"${file.name}" is too large (max ${Math.round(ATLAS_MAX_FILE_BYTES / (1024 * 1024))} MB).`);
            continue;
          }
          if (file.size === 0) {
            toast.error(`"${file.name}" is empty.`);
            continue;
          }
          const id = uid();
          accepted.push({
            id,
            name: file.name,
            type,
            size: file.size,
            previewUrl: type.startsWith("image/") ? URL.createObjectURL(file) : null,
            status: "uploading",
            progress: 8,
          });
          void upload(id, file);
        }
        if (list.length > room) toast.error(`Only ${room} more file${room === 1 ? "" : "s"} could be added.`);
        return [...prev, ...accepted];
      });
    },
    [upload],
  );

  const remove = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      clearInterval(timers.current[id]);
      delete timers.current[id];
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clear = useCallback(() => {
    setItems((prev) => {
      prev.forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl));
      return [];
    });
  }, []);

  /** Clears the tray but keeps object URLs alive for already-sent bubbles. */
  const clearKeepPreviews = useCallback(() => {
    Object.values(timers.current).forEach(clearInterval);
    timers.current = {};
    setItems([]);
  }, []);

  const uploading = items.some((i) => i.status === "uploading");

  const ready = items.filter((i) => i.status === "ready" && i.uploaded).map((i) => i.uploaded!) as AtlasAttachment[];

  return { items, addFiles, remove, clear, clearKeepPreviews, uploading, ready };
}
