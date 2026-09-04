/**
 * "Open PDF" controls for a purchased paper.
 *
 * Question paper and mark scheme stay separate documents, each opened in the
 * secure /viewer route which re-checks ownership and issues short-lived links.
 */
import { ExternalLink, FileText, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";

export type OpenPdfTarget = {
  purchaseId: string;
  /** Bundle item slug when the PDF belongs to a bundle. */
  itemSlug?: string;
  /** True for guest (not signed-in) purchases. */
  guest?: boolean;
};

function viewerHref(t: OpenPdfTarget, resource: "question" | "markscheme" | "both") {
  const params = new URLSearchParams({ purchase: t.purchaseId, resource });
  if (t.itemSlug) params.set("item", t.itemSlug);
  if (t.guest) params.set("g", "1");
  return `/viewer?${params.toString()}`;
}

export function OpenPdfButtons({
  target,
  showMarkScheme = true,
  showPair = false,
  size = "sm",
  className,
}: {
  target: OpenPdfTarget;
  showMarkScheme?: boolean;
  showPair?: boolean;
  size?: "sm" | "default";
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className ?? ""}`}>
      <Button size={size} className="bg-brand-gradient border-0" asChild>
        <a href={viewerHref(target, "question")} target="_blank" rel="noopener noreferrer">
          <FileText className="h-3.5 w-3.5 mr-1.5" /> Open question paper
        </a>
      </Button>
      {showMarkScheme && (
        <Button size={size} variant="outline" className="glass border-border/60" asChild>
          <a href={viewerHref(target, "markscheme")} target="_blank" rel="noopener noreferrer">
            <ScrollText className="h-3.5 w-3.5 mr-1.5" /> Open mark scheme
          </a>
        </Button>
      )}
      {showPair && (
        <Button size={size} variant="ghost" className="text-muted-foreground" asChild>
          <a href={viewerHref(target, "both")} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Both as ZIP
          </a>
        </Button>
      )}
    </div>
  );
}
