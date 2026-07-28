export function FounderNote() {
  return (
    <section className="relative mx-auto max-w-3xl px-4 sm:px-6 pb-4">
      <div className="glass rounded-2xl p-5 sm:p-6">
        <div className="text-label">Why we built this</div>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
          We built Revizo because revising for UK exams meant juggling a dozen tabs of PDFs and
          still not knowing what to do next. It's an early, independent beta made by students,
          so some things are rough and we're fixing them in the open. Revizo isn't affiliated
          with or endorsed by any exam board, and if something's broken, email
          {" "}
          <a href="mailto:kadominique11@gmail.com" className="text-primary hover:underline">
            kadominique11@gmail.com
          </a>{" "}
          — a real person (usually the owner) will reply. We're using a personal inbox while we're in beta; a proper support address will come soon.
        </p>
      </div>
    </section>
  );
}
