import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { gcseStorefront } from "@/lib/exam-data";
import { getPassPlan } from "@/lib/pass-plan";
import type { PassState } from "@/lib/pass-plan";
import { setPassSubjectSelection } from "@/lib/pass.functions";
import { cn } from "@/lib/utils";

interface PassSubjectPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pass: PassState;
  /** Called after a successful save so the page can refresh entitlements. */
  onSaved?: (selectedKeys: string[]) => void;
}

/**
 * Lets a capped Pass member choose exactly which GCSE subjects their
 * subscription covers. The cap is re-checked server-side on save, so this is a
 * convenience layer, not the enforcement point.
 */
export function PassSubjectPicker({ open, onOpenChange, pass, onSaved }: PassSubjectPickerProps) {
  const plan = getPassPlan(pass.planKey);
  const cap = pass.subjectCap;
  const save = useServerFn(setPassSubjectSelection);
  const [chosen, setChosen] = useState<string[]>(pass.selectedKeys);
  const [busy, setBusy] = useState(false);

  // Re-sync whenever the dialog opens so a cancelled edit doesn't linger.
  useEffect(() => {
    if (open) setChosen(pass.selectedKeys);
  }, [open, pass.selectedKeys]);

  const subjects = useMemo(
    () => [...gcseStorefront].sort((a, b) => a.subject.localeCompare(b.subject)),
    [],
  );

  if (cap === null) return null;
  const remaining = cap - chosen.length;
  const atCap = remaining <= 0;

  const toggle = (productKey: string) => {
    setChosen((prev) => {
      if (prev.includes(productKey)) return prev.filter((k) => k !== productKey);
      if (prev.length >= cap) {
        toast.info(`${plan.label} covers ${cap} subjects. Remove one to swap it out.`);
        return prev;
      }
      return [...prev, productKey];
    });
  };

  const onSave = async () => {
    if (chosen.length === 0) {
      toast.error("Choose at least one subject.");
      return;
    }
    setBusy(true);
    try {
      const res = await save({ data: { productKeys: chosen } });
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      toast.success(
        chosen.length === 1 ? "Your subject is saved." : `Your ${chosen.length} subjects are saved.`,
      );
      onSaved?.(res.selectedKeys);
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <img src={plan.icon} alt="" className="h-6 w-6" />
            Choose your {plan.label} subjects
          </DialogTitle>
          <DialogDescription>
            {plan.label} covers {cap} GCSE {cap === 1 ? "subject" : "subjects"}. You can change your
            picks at any time, and anything you've bought outright stays yours forever.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {chosen.length} of {cap} chosen
          </span>
          <span className={cn(atCap ? "text-warning" : "text-muted-foreground")}>
            {atCap ? "All slots used" : `${remaining} ${remaining === 1 ? "slot" : "slots"} left`}
          </span>
        </div>

        <div className="max-h-[45vh] overflow-y-auto -mx-1 px-1 grid gap-2 sm:grid-cols-2">
          {subjects.map((s) => {
            const selected = chosen.includes(s.productKey);
            const blocked = !selected && atCap;
            return (
              <button
                key={s.productKey}
                type="button"
                onClick={() => toggle(s.productKey)}
                aria-pressed={selected}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition",
                  selected
                    ? "border-primary/50 bg-primary/10"
                    : "border-border/60 hover:border-border",
                  blocked && "opacity-45",
                )}
              >
                <span>
                  <span className="block font-medium">{s.subject}</span>
                  <span className="block text-xs text-muted-foreground">{s.format}</span>
                </span>
                {selected ? (
                  <Check className="h-4 w-4 shrink-0 text-primary" />
                ) : blocked ? (
                  <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                ) : null}
              </button>
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={busy} className="bg-brand-gradient border-0">
            {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save subjects
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
