import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Mail, Loader2, ShieldCheck, Megaphone, CalendarDays, Zap } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  getMyEmailPreferences,
  updateMyEmailPreferences,
  type EmailPreferences,
} from "@/lib/email/preferences.functions";

/**
 * Premium, minimal user-facing email preferences card.
 *
 * Two switches only:
 *  - Revizo app emails (master), gates streak/daily/exam reminders + promos.
 *  - Marketing emails, gates predicted-paper + bundle promos.
 *
 * Transactional emails (purchase confirmation, account deletion, permanently
 * deleted, Clerk auth) ALWAYS send regardless of these toggles.
 *
 * Admin-only test send buttons live at /dashboard/admin/email-tests.
 */
export function EmailPreferencesCard() {
  const fetchPrefs = useServerFn(getMyEmailPreferences);
  const savePrefs = useServerFn(updateMyEmailPreferences);
  const [prefs, setPrefs] = useState<EmailPreferences | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPrefs().then((p) => setPrefs(p as EmailPreferences | null));
  }, [fetchPrefs]);

  const update = async (patch: Partial<EmailPreferences>) => {
    if (!prefs) return;
    const next: EmailPreferences = { ...prefs, ...patch };

    // Mirror server cascade locally for instant UI feedback.
    if (patch.app_emails_enabled === false) {
      next.marketing_opt_in = false;
      next.streak_reminders = false;
      next.daily_revision_reminders = false;
      next.exam_reminders = false;
      next.predicted_paper_promos = false;
      next.bundle_promos = false;
      next.seasonal_campaign_emails = false;
      next.priority_release_alerts = false;
    }
    if (patch.app_emails_enabled === true) {
      next.streak_reminders = true;
      next.daily_revision_reminders = true;
      next.exam_reminders = true;
    }
    if (patch.marketing_opt_in === false) {
      next.predicted_paper_promos = false;
      next.bundle_promos = false;
    }

    // When master is ON and marketing is being enabled, also light up promos
    // so users don't have to flip three switches.
    if (patch.marketing_opt_in === true && next.app_emails_enabled) {
      next.predicted_paper_promos = true;
      next.bundle_promos = true;
    }

    setPrefs(next);
    setSaving(true);
    try {
      const serverPatch: Partial<EmailPreferences> = { ...patch };
      if (patch.marketing_opt_in === true && next.app_emails_enabled) {
        serverPatch.predicted_paper_promos = true;
        serverPatch.bundle_promos = true;
      }
      if (patch.app_emails_enabled === true) {
        serverPatch.streak_reminders = true;
        serverPatch.daily_revision_reminders = true;
        serverPatch.exam_reminders = true;
      }
      await savePrefs({ data: serverPatch });
    } catch {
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
    <div className="rounded-2xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 relative overflow-hidden">
      {/* Decorative glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/15 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-accent/15 blur-3xl" aria-hidden />

      <div className="relative">
        <div className="flex items-center gap-2 mb-1">
          <Mail className="h-4 w-4 text-primary" />
          <h2 className="text-base font-semibold">Email preferences</h2>
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
        </div>
        <p className="text-xs text-muted-foreground mb-6 max-w-prose">
          Choose what Revizo can email you about. Important account emails
          (purchase confirmations, account deletion, security) always send.
        </p>

        <PreferenceRow
          icon={<Mail className="h-4 w-4" />}
          tone="primary"
          label="Revizo app emails"
          desc="Streak nudges, daily revision prompts and exam reminders. Turn off to opt out of all optional Revizo emails."
          checked={prefs.app_emails_enabled}
          onChange={(v) => update({ app_emails_enabled: v })}
        />

        <div className="my-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <PreferenceRow
          icon={<Megaphone className="h-4 w-4" />}
          tone="accent"
          label="Marketing &amp; promo emails"
          desc="Updates about new practice papers and bundle deals. You can unsubscribe from any marketing email in one click."
          checked={prefs.marketing_opt_in}
          disabled={!prefs.app_emails_enabled}
          onChange={(v) => update({ marketing_opt_in: v })}
        />

        <div className="my-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <PreferenceRow
          icon={<CalendarDays className="h-4 w-4" />}
          tone="primary"
          label="Results Day &amp; Back to School"
          desc="Seasonal guides sent around results day and the start of term. At most a couple of emails per season."
          checked={prefs.seasonal_campaign_emails}
          disabled={!prefs.app_emails_enabled}
          onChange={(v) => update({ seasonal_campaign_emails: v })}
        />

        <div className="my-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <PreferenceRow
          icon={<Zap className="h-4 w-4" />}
          tone="accent"
          label="Priority access alerts"
          desc="Get told the moment a new practice paper enters early access, before general release."
          checked={prefs.priority_release_alerts}
          disabled={!prefs.app_emails_enabled}
          onChange={(v) => update({ priority_release_alerts: v })}
        />

        <div className="mt-6 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px] text-muted-foreground leading-relaxed">
          <ShieldCheck className="h-3.5 w-3.5 mt-0.5 text-emerald-400/80 shrink-0" />
          <span>
            Transactional emails, purchase confirmations, account-deletion
            notices and security messages, always send and are not affected
            by these switches.
          </span>
        </div>
      </div>
    </div>
  );
}

function PreferenceRow({
  icon,
  label,
  desc,
  checked,
  onChange,
  disabled,
  tone = "primary",
}: {
  icon: React.ReactNode;
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  tone?: "primary" | "accent";
}) {
  const ring =
    tone === "accent"
      ? "from-fuchsia-500/30 to-purple-500/10"
      : "from-indigo-500/30 to-blue-500/10";
  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-xl border border-white/10 bg-gradient-to-br ${ring} p-4 transition ${
        disabled ? "opacity-50" : "hover:border-white/20"
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="h-8 w-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-foreground/80 shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold leading-tight">{label}</div>
          <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            {desc}
          </div>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}
