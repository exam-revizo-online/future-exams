import { useIsMobile } from "@/hooks/use-mobile";
import { coverUrlForSubject } from "@/lib/paper-cover-urls";
import { Button } from "@/components/ui/button";
import { ExternalLink, FileText } from "lucide-react";

/**
 * Sample preview renderer.
 *
 * The sample is a generated PDF. Mobile browsers (iOS Safari, Android Chrome)
 * refuse to render PDFs inside an <iframe>, so the preview appeared blank /
 * "missing" on phones. On mobile we show the real cover plus an explicit
 * open-in-new-tab action, which hands the PDF to the OS viewer.
 */
export function SamplePaperViewer({
  subject,
  coverSubject,
}: {
  subject: string;
  coverSubject: string;
}) {
  const isMobile = useIsMobile();
  const src = `/api/public/sample-paper/${encodeURIComponent(coverSubject)}`;
  const cover = coverUrlForSubject(coverSubject);

  if (isMobile) {
    return (
      <div className="flex flex-col gap-4">
        <div className="relative mx-auto w-full max-w-[220px] overflow-hidden rounded-xl border border-border/60 bg-secondary/40 aspect-[3/4]">
          {cover ? (
            <img
              src={cover}
              alt={`Revizo GCSE ${subject} Practice Paper front cover`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-muted-foreground">
              <FileText className="h-8 w-8" />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-background/80 backdrop-blur px-2 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Sample preview
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          Opens a watermarked 3-page sample: the cover plus example questions.
        </p>
        <Button asChild className="w-full">
          <a href={src} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-2 h-4 w-4" /> Open sample questions
          </a>
        </Button>
      </div>
    );
  }

  return (
    <>
      <iframe
        title={`GCSE ${subject} sample preview`}
        src={`${src}#toolbar=0&navpanes=0&scrollbar=0`}
        className="w-full h-[min(65vh,560px)] rounded-xl border border-border/60 bg-background/40"
      />
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ExternalLink className="h-3.5 w-3.5" /> Open sample in a new tab
      </a>
    </>
  );
}
