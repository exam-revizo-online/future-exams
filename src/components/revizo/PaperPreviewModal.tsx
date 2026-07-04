import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, ExternalLink, FileText, ScrollText, AlertTriangle } from "lucide-react";
import type { PastPaper } from "@/lib/exam-data";

interface Props {
  paper: PastPaper | null;
  onOpenChange: (open: boolean) => void;
}

function inferTier(paper: PastPaper): string | null {
  const s = `${paper.paper} ${paper.paperNumber ?? ""}`.toLowerCase();
  if (s.includes("higher") || /\/1h|\/2h|\/3h/.test(s)) return "Higher tier";
  if (s.includes("foundation") || /\/1f|\/2f|\/3f/.test(s)) return "Foundation tier";
  return null;
}

function inferCalc(paper: PastPaper): string | null {
  const s = paper.paper.toLowerCase();
  if (s.includes("non-calculator") || s.includes("non calculator")) return "Non-calculator";
  if (s.includes("calculator")) return "Calculator allowed";
  return null;
}

export function PaperPreviewModal({ paper, onOpenChange }: Props) {
  const open = !!paper;
  const tier = paper ? inferTier(paper) : null;
  const calc = paper ? inferCalc(paper) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl w-[calc(100vw-1.5rem)] p-0 glass-strong border-border/60 max-h-[90vh] flex flex-col overflow-hidden">
        {paper && (
          <>
            {/* Header — embedded, not floating */}
            <DialogHeader className="px-5 pt-5 pb-3 border-b border-border/40 shrink-0">
              <DialogTitle className="text-lg md:text-xl pr-8 leading-tight">
                {paper.subject}
              </DialogTitle>
              <DialogDescription className="text-xs md:text-sm">
                {paper.qualification} · {paper.board} · {paper.year}
              </DialogDescription>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <Info label="Paper" value={paper.paper} />
                <Info label="Code" value={paper.paperNumber ?? "—"} />
                <Info label="Year" value={String(paper.year)} />
                <Info label="Board" value={paper.board} />
                {tier && <Info label="Tier" value={tier} />}
                {calc && <Info label="Calculator" value={calc} />}
                <Info label="Type" value={paper.paperType} />
                <Info
                  label="Files"
                  value={[
                    "Paper",
                    paper.markSchemeUrl ? "Mark scheme" : null,
                    paper.examinerReportUrl ? "Examiner report" : null,
                  ].filter(Boolean).join(", ")}
                />
              </div>
            </DialogHeader>

            {/* Scrollable body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
              <div className="rounded-xl overflow-hidden bg-background/40 border border-border/60">
                {paper.isDirectFile ? (
                  <iframe
                    src={paper.url}
                    title={`${paper.subject} preview`}
                    className="w-full h-[min(60vh,520px)] block"
                  />
                ) : (
                  <div className="p-8 text-center">
                    <FileText className="h-10 w-10 mx-auto text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mt-3">
                      A direct preview isn't available for this paper.
                      Open it on the official {paper.board} archive below.
                    </p>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-muted-foreground">
                Source: <span className="text-foreground/80">official {paper.board} archive</span>.
                Revizo links to authentic exam board materials — we do not host or redistribute exam papers.
              </p>
            </div>

            {/* Footer — always visible, never overlaps PDF */}
            <div className="px-5 py-3 border-t border-border/40 flex flex-wrap gap-2 shrink-0 bg-background/30 backdrop-blur-sm">
              <Button asChild size="sm" className="bg-brand-gradient border-0">
                <a href={paper.url} target="_blank" rel="noopener noreferrer">
                  <Download className="h-4 w-4 mr-2" /> Download paper
                </a>
              </Button>
              {paper.markSchemeUrl ? (
                <Button asChild size="sm" variant="outline" className="glass border-border/60">
                  <a href={paper.markSchemeUrl} target="_blank" rel="noopener noreferrer">
                    <ScrollText className="h-4 w-4 mr-2" /> Mark scheme
                  </a>
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled className="glass border-border/60 opacity-60">
                  <AlertTriangle className="h-4 w-4 mr-2" /> No mark scheme yet
                </Button>
              )}
              {paper.examinerReportUrl && (
                <Button asChild size="sm" variant="outline" className="glass border-border/60">
                  <a href={paper.examinerReportUrl} target="_blank" rel="noopener noreferrer">
                    <FileText className="h-4 w-4 mr-2" /> Examiner report
                  </a>
                </Button>
              )}
              {paper.sourceUrl && (
                <Button asChild size="sm" variant="ghost">
                  <a href={paper.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" /> Open {paper.board} archive
                  </a>
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-lg px-2.5 py-1.5 min-w-0">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground truncate">{label}</div>
      <div className="font-medium mt-0.5 text-xs truncate" title={value}>{value}</div>
    </div>
  );
}
