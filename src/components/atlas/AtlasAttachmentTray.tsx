import { FileText, Image as ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { type AtlasAttachment, attachmentTypeLabel, formatBytes } from "@/lib/atlas/attachments";
import type { PendingAttachment } from "./useAtlasAttachments";
import { cn } from "@/lib/utils";

/** Composer tray: thumbnails for images, compact cards for documents. */
export function AtlasAttachmentTray({
  items,
  onRemove,
}: {
  items: PendingAttachment[];
  onRemove: (id: string) => void;
}) {
  if (!items.length) return null;
  return (
    <div className="mb-2 flex flex-wrap gap-2">
      {items.map((a) => (
        <div
          key={a.id}
          className={cn(
            "group relative flex items-center gap-2 overflow-hidden rounded-xl border bg-background/70 p-1.5 pr-7",
            a.status === "error" ? "border-destructive/60" : "border-border/60",
          )}
        >
          {a.previewUrl ? (
            <img src={a.previewUrl} alt={a.name} className="h-10 w-10 rounded-lg object-cover" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-[hsl(220_90%_35%)] to-[hsl(285_85%_45%)] text-white">
              <FileText className="h-5 w-5" />
            </span>
          )}
          <div className="min-w-0 max-w-[140px]">
            <p className="truncate text-[11px] font-medium text-foreground">{a.name}</p>
            <p className="text-[10px] text-muted-foreground">
              {a.status === "uploading"
                ? `Uploading ${a.progress}%`
                : a.status === "error"
                  ? (a.error ?? "Upload failed")
                  : `${attachmentTypeLabel(a)} · ${formatBytes(a.size)}`}
            </p>
          </div>
          {a.status === "uploading" && (
            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-muted">
              <span
                className="block h-full bg-gradient-to-r from-primary to-[hsl(285_85%_60%)] transition-all"
                style={{ width: `${a.progress}%` }}
              />
            </span>
          )}
          {a.status === "uploading" && (
            <Loader2 className="absolute right-6 top-1.5 h-3 w-3 animate-spin text-primary" />
          )}
          <button
            type="button"
            onClick={() => onRemove(a.id)}
            aria-label={`Remove ${a.name}`}
            className="absolute right-1 top-1 rounded-md p-0.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

/** Read-only attachment chips shown inside a sent message bubble. */
export function AtlasMessageAttachments({
  attachments,
  previews,
  isUser,
}: {
  attachments: AtlasAttachment[];
  previews?: Record<string, string>;
  isUser: boolean;
}) {
  if (!attachments.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {attachments.map((a) => {
        const preview = previews?.[a.path];
        if (a.kind === "image" && preview) {
          return (
            <img
              key={a.path}
              src={preview}
              alt={a.name}
              className="max-h-32 max-w-[160px] rounded-lg border border-white/20 object-cover"
            />
          );
        }
        return (
          <span
            key={a.path}
            className={cn(
              "inline-flex max-w-[190px] items-center gap-1.5 rounded-lg px-2 py-1 text-[11px]",
              isUser ? "bg-white/15 text-white" : "bg-background/70 text-foreground",
            )}
          >
            {a.kind === "image" ? <ImageIcon className="h-3.5 w-3.5 shrink-0" /> : <Paperclip className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate font-medium">{a.name}</span>
            <span className="shrink-0 opacity-70">{formatBytes(a.size)}</span>
          </span>
        );
      })}
    </div>
  );
}
