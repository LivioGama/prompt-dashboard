import type { Dashboard } from "@/lib/spec/schema";

export const SpecPanel = ({ dashboard }: { dashboard: Dashboard }) => (
  <section className="glass hairline fade-up relative mt-6 overflow-hidden rounded-[22px] p-5">
    <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-cyan/75">The whole dashboard is this JSON</p>
    <p className="mt-1.5 mb-4 max-w-3xl text-[13px] text-white/50">
      Plotly trace types with field references instead of data arrays. No code, no colors, no URLs: data is bound and styled at render time.
    </p>
    <pre className="max-h-[32rem] overflow-auto rounded-xl border border-white/[0.06] bg-black/40 p-4 font-mono text-[11.5px] leading-relaxed text-cyan-100/70">
      {JSON.stringify(dashboard, null, 2)}
    </pre>
  </section>
);
