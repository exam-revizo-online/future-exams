import { Link } from "@tanstack/react-router";
import { qualifications } from "@/lib/exam-data";
import { ArrowUpRight } from "lucide-react";


export function Qualifications() {
  return (
    <section id="dashboard" className="relative mx-auto max-w-7xl px-6 py-20 md:py-28">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-10">
        <div>
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">Explore Qualifications</h2>
          <p className="mt-2 text-muted-foreground">Built for every UK student — from GCSE to apprenticeships.</p>
        </div>
        <Link to="/past-papers" className="text-sm text-primary hover:underline">View all qualifications →</Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {qualifications.map((q) => (
          <Link
            key={q.name}
            to="/past-papers"
            className="group glass rounded-2xl p-5 hover:-translate-y-1 hover:glow-soft transition-all duration-300 cursor-pointer block"
          >
            <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${q.color} flex items-center justify-center text-lg shadow-lg`}>
              {q.icon}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <h3 className="font-semibold text-foreground">{q.name}</h3>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{q.desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
