import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, ExternalLink, FileText, ScrollText, AlertTriangle } from "lucide-react";
import type { PastPaper } from "@/lib/exam-data";

interface Props {
  paper: PastPaper | null;
  onOpenChange: (open: boolean) => void;
}

export function PaperPreviewModal({ paper, onOpenChange }: Props) {
  const open = !!paper;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl glass-strong border-border/60">
        <DialogHeader>
          <DialogTitle className="text-xl">{paper?.subject}</DialogTitle>
          <DialogDescription>
            {paper?.qualification} · {paper?.board} · {paper?.year}
          </DialogDescription>
        </DialogHeader>

        {paper && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Info label="Paper" value={paper.paper} />
              <Info label="Paper number" value={paper.paperNumber ?? "—"} />
              <Info label="Year" value={String(paper.year)} />
              <Info label="Exam board" value={paper.board} />
            </div>

            <div className="rounded-2xl overflow-hidden bg-background/40 border border-border/60">
              {paper.isDirectFile ? (
                <iframe
                  src={paper.url}
                  title={`${paper.subject} preview`}
                  className="w-full h-[420px]"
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

            <div className="flex flex-wrap gap-2">
              <Button asChild className="bg-brand-gradient border-0">
                <a href={paper.url} target="_blank" rel="noopener noreferrer">
                  <Download className="h-4 w-4 mr-2" /> Download paper
                </a>
              </Button>
              {paper.markSchemeUrl ? (
                <Button asChild variant="outline" className="glass border-border/60">
                  <a href={paper.markSchemeUrl} target="_blank" rel="noopener noreferrer">
                    <ScrollText className="h-4 w-4 mr-2" /> Mark scheme
                  </a>
                </Button>
              ) : (
                <Button variant="outline" disabled className="glass border-border/60 opacity-60">
                  <AlertTriangle className="h-4 w-4 mr-2" /> Mark scheme not yet available
                </Button>
              )}
              {paper.examinerReportUrl && (
                <Button asChild variant="outline" className="glass border-border/60">
                  <a href={paper.examinerReportUrl} target="_blank" rel="noopener noreferrer">
                    <FileText className="h-4 w-4 mr-2" /> Examiner report
                  </a>
                </Button>
              )}
              {paper.sourceUrl && (
                <Button asChild variant="ghost">
                  <a href={paper.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 mr-2" /> Open {paper.board} archive
                  </a>
                </Button>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Source: <span className="text-foreground/80">official {paper.board} archive</span>.
              Revizo links to authentic exam board materials — we do not host or redistribute exam papers.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="font-medium mt-0.5">{value}</div>
    </div>
  );
}
