import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Mail, Loader2, Send } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  getMyEmailPreferences,
  updateMyEmailPreferences,
  sendTestEmail,
  type EmailPreferences,
} from "@/lib/email/preferences.functions";

const TEST_TEMPLATES = [
  { key: "welcome", label: "Welcome email" },
  { key: "purchase_confirmation", label: "Purchase confirmation" },
  { key: "streak_reminder", label: "Streak reminder" },
  { key: "daily_revision", label: "Daily revision" },
  { key: "exam_reminder", label: "Exam reminder" },
  { key: "predicted_paper_promo", label: "Predicted paper promo" },
  { key: "bundle_promo", label: "Bundle promo" },
  { key: "account_deletion", label: "Account deletion" },
  { key: "account_permanently_deleted", label: "Account permanently deleted" },
] as const;

const TRANSACTIONAL = [
  { key: "streak_reminders", label: "Streak reminders", desc: "Daily 'you vs you' nudges to keep your streak alive." },
  { key: "daily_revision_reminders", label: "Daily revision reminders", desc: "One small revision task to keep momentum." },
  { key: "exam_reminders", label: "Exam reminders", desc: "Countdown emails before each of your upcoming exams." },
] as const;

const MARKETING = [
  { key: "predicted_paper_promos", label: "Predicted paper updates", desc: "New predicted papers and launch pricing for your subjects." },
  { key: "bundle_promos", label: "Bundle updates", desc: "Bundle deals and revision-pack updates." },
] as const;

export function EmailPreferencesCard() {
  const fetchPrefs = useServerFn(getMyEmailPreferences);
  const savePrefs = useServerFn(updateMyEmailPreferences);
  const testSend = useServerFn(sendTestEmail);
  const [prefs, setPrefs] = useState<EmailPreferences | null>(null);
  const [saving, setSaving] = useState(false);
  const [testingKey, setTestingKey] = useState<string | null>(null);

  useEffect(() => {
    fetchPrefs().then((p) => setPrefs(p as EmailPreferences | null));
  }, [fetchPrefs]);

  const handleTest = async (key: typeof TEST_TEMPLATES[number]["key"]) => {
    setTestingKey(key);
    try {
      const res = await testSend({ data: { templateName: key } });
      if (res.ok) toast.success(`Test sent to ${res.sentTo}`);
      else toast.error(`Could not send: ${res.reason ?? "unknown"}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Test send failed");
    } finally {
      setTestingKey(null);
    }
  };


  const update = async (patch: Partial<EmailPreferences>) => {
    if (!prefs) return;
    const next: EmailPreferences = { ...prefs, ...patch };
    // Mirror server cascade for instant UI
    if (patch.marketing_opt_in === false) {
      next.predicted_paper_promos = false;
      next.bundle_promos = false;
    }
    if (patch.predicted_paper_promos === true || patch.bundle_promos === true) {
      next.marketing_opt_in = true;
    }
    setPrefs(next);
    setSaving(true);
    try {
      await savePrefs({ data: patch });
    } catch (e) {
      toast.error("Could not update preferences");
    } finally {
      setSaving(false);
    }
  };

  if (!prefs) {
    return (
      <div className="rounded-2xl border border-white/10 bg-card/40 backdrop-blur p-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading email preferences…
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-card/40 backdrop-blur p-6">
      <div className="flex items-center gap-2 mb-1">
        <Mail className="h-4 w-4 text-primary" />
        <h2 className="text-base font-semibold">Email preferences</h2>
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
      </div>
      <p className="text-xs text-muted-foreground mb-5">
        Choose which Revizo emails you'd like to receive. You'll always get account
        emails (purchases, security, account deletion).
      </p>

      <div className="space-y-3">
        <h3 className="text-xs uppercase tracking-wide text-muted-foreground">Revision nudges</h3>
        {TRANSACTIONAL.map((item) => (
          <Row
            key={item.key}
            label={item.label}
            desc={item.desc}
            checked={prefs[item.key]}
            onChange={(v) => update({ [item.key]: v } as Partial<EmailPreferences>)}
          />
        ))}
      </div>

      <div className="mt-6 space-y-3">
        <h3 className="text-xs uppercase tracking-wide text-muted-foreground">Marketing updates</h3>
        <Row
          label="Allow marketing emails"
          desc="Master switch for predicted paper and bundle updates."
          checked={prefs.marketing_opt_in}
          onChange={(v) => update({ marketing_opt_in: v })}
        />
        {MARKETING.map((item) => (
          <Row
            key={item.key}
            label={item.label}
            desc={item.desc}
            checked={prefs[item.key]}
            disabled={!prefs.marketing_opt_in}
            onChange={(v) => update({ [item.key]: v } as Partial<EmailPreferences>)}
          />
        ))}
      </div>

      <div className="mt-6 pt-5 border-t border-white/10">
        <h3 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
          Send test email
        </h3>
        <p className="text-[11px] text-muted-foreground mb-3">
          Sends each template to your own email so you can verify delivery and design.
          Test sends bypass frequency caps and appear in email_send_log.
        </p>
        <div className="flex flex-wrap gap-2">
          {TEST_TEMPLATES.map((t) => (
            <Button
              key={t.key}
              size="sm"
              variant="outline"
              className="glass border-white/10 h-8 text-xs"
              disabled={testingKey !== null}
              onClick={() => handleTest(t.key)}
            >
              {testingKey === t.key ? (
                <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
              ) : (
                <Send className="h-3 w-3 mr-1.5" />
              )}
              {t.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}


function Row({
  label,
  desc,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`flex items-start justify-between gap-4 ${disabled ? "opacity-50" : ""}`}>
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}
