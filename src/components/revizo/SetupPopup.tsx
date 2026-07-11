import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ProtectedLink } from "@/components/revizo/ProtectedLink";

const SESSION_KEY = "revizo:setup-popup-dismissed";

export function SetupPopup({ incomplete }: { incomplete: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!incomplete) return;
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(SESSION_KEY) === "1") return;
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, [incomplete]);

  const skip = () => {
    try { sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* ignore */ }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : skip())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Complete your Revizo setup
          </DialogTitle>
          <DialogDescription>
            Choose your subjects, exam board, year and profile details so Revizo can personalise your dashboard.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={skip}>Skip for now</Button>
          <Button asChild className="bg-brand-gradient text-primary-foreground border-0" onClick={skip}>
            <ProtectedLink to="/settings">Set up now</ProtectedLink>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
