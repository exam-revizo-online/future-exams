import { BookOpen, Users, FileText, ShieldCheck } from "lucide-react";

const stats = [
  { icon: BookOpen, value: "1.2M+", label: "Exams Tracked", tone: "text-neon-blue" },
  { icon: FileText, value: "500+", label: "Subjects", tone: "text-neon-purple" },
  { icon: Users, value: "250K+", label: "Active Students", tone: "text-success" },
  { icon: ShieldCheck, value: "100K+", label: "Past Papers", tone: "text-neon-pink" },
];

export function Stats() {
  return (
    <section className="relative mx-auto max-w-7xl px-6 -mt-6">
      <div className="glass rounded-3xl p-4 md:p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-2xl glass-strong p-4">
            <div className={`h-10 w-10 rounded-xl bg-secondary/60 flex items-center justify-center ${s.tone}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xl font-semibold text-foreground">{s.value}</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
