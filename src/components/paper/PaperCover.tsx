interface Props {
  subject: string;
  title: string;
  paperCode?: string;
  level?: string;
  timeAllowed?: string;
  totalMarks: number;
  session?: string;
  candidateNameField?: boolean;
}

export function PaperCover({
  subject,
  title,
  paperCode,
  level,
  timeAllowed,
  totalMarks,
  session,
  candidateNameField = true,
}: Props) {
  return (
    <header className="pb-10 mb-4 border-b border-[var(--paper-hairline)]">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-gradient-to-br from-[var(--paper-accent)] to-[var(--paper-accent-2)] grid place-items-center text-white font-bold">R</div>
          <span className="font-semibold tracking-tight text-[var(--paper-ink)]">Revizo</span>
        </div>
        {level && <span className="paper-eyebrow">{level}</span>}
      </div>

      <div className="paper-accent-bar mb-6" />

      <p className="paper-eyebrow mb-3">{subject}</p>
      <h1 className="paper-title mb-6">{title}</h1>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4 text-sm">
        {paperCode && <Item label="Paper code" value={paperCode} />}
        {session && <Item label="Session" value={session} />}
        {timeAllowed && <Item label="Time allowed" value={timeAllowed} />}
        <Item label="Total marks" value={String(totalMarks)} />
      </dl>

      {candidateNameField && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <NameField label="Candidate name" />
          <NameField label="Candidate number" />
        </div>
      )}
    </header>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.7rem] uppercase tracking-widest text-[var(--paper-muted)] font-semibold">{label}</dt>
      <dd className="mt-1 font-medium text-[var(--paper-ink)]">{value}</dd>
    </div>
  );
}

function NameField({ label }: { label: string }) {
  return (
    <label className="block">
      <span className="text-[0.7rem] uppercase tracking-widest text-[var(--paper-muted)] font-semibold">{label}</span>
      <span className="mt-2 block border-b border-[var(--paper-rule)] h-8" aria-hidden />
    </label>
  );
}
