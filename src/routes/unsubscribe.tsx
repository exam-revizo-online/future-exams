import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/unsubscribe")({
  head: () => ({
    meta: [
      { title: "Unsubscribe — Revizo" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: UnsubscribePage,
});

type Status = "loading" | "ready" | "already" | "invalid" | "done" | "error";

function UnsubscribePage() {
  const [status, setStatus] = useState<Status>("loading");
  const [submitting, setSubmitting] = useState(false);

  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const token = params?.get("token") ?? "";

  useEffect(() => {
    if (!token) {
      setStatus("invalid");
      return;
    }
    fetch(`/email/unsubscribe?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        if (!r.ok) return setStatus("invalid");
        const data = await r.json();
        if (data.valid) return setStatus("ready");
        if (data.reason === "already_unsubscribed") return setStatus("already");
        setStatus("invalid");
      })
      .catch(() => setStatus("error"));
  }, [token]);

  const confirm = async () => {
    setSubmitting(true);
    try {
      const r = await fetch("/email/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await r.json();
      if (data.success) setStatus("done");
      else if (data.reason === "already_unsubscribed") setStatus("already");
      else setStatus("error");
    } catch {
      setStatus("error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <div className="w-full max-w-md rounded-3xl border border-white/60 bg-white/80 backdrop-blur p-8 shadow-2xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
            Revizo
          </h1>
        </div>
        <div className="mt-6 text-center">
          {status === "loading" && <p className="text-slate-600">Loading…</p>}
          {status === "invalid" && (
            <>
              <h2 className="text-xl font-semibold text-slate-900">Invalid link</h2>
              <p className="mt-2 text-sm text-slate-600">
                This unsubscribe link is invalid or has expired.
              </p>
            </>
          )}
          {status === "already" && (
            <>
              <h2 className="text-xl font-semibold text-slate-900">You're already unsubscribed</h2>
              <p className="mt-2 text-sm text-slate-600">
                You won't receive promotional emails from Revizo.
              </p>
            </>
          )}
          {status === "ready" && (
            <>
              <h2 className="text-xl font-semibold text-slate-900">Unsubscribe from Revizo emails?</h2>
              <p className="mt-2 text-sm text-slate-600">
                You'll stop receiving promotional emails. Account and transactional
                emails (purchases, account security) will still be sent.
              </p>
              <button
                onClick={confirm}
                disabled={submitting}
                className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 text-sm font-semibold text-white shadow-lg disabled:opacity-60"
              >
                {submitting ? "Unsubscribing…" : "Confirm unsubscribe"}
              </button>
            </>
          )}
          {status === "done" && (
            <>
              <h2 className="text-xl font-semibold text-slate-900">You're unsubscribed</h2>
              <p className="mt-2 text-sm text-slate-600">
                You won't receive promotional emails from Revizo anymore. You can manage
                your preferences anytime from your dashboard settings.
              </p>
            </>
          )}
          {status === "error" && (
            <>
              <h2 className="text-xl font-semibold text-slate-900">Something went wrong</h2>
              <p className="mt-2 text-sm text-slate-600">Please try again later.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
