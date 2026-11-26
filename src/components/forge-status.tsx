import type { useForge } from "@/hooks/use-forge";

type Forge = NonNullable<ReturnType<typeof useForge>>;

export const ForgeStatus = ({ forge }: { forge: Forge }) => (
  <div
    className={`glass hairline fade-up relative mb-5 flex flex-wrap items-center gap-x-5 gap-y-3 overflow-hidden rounded-2xl px-4 py-3 ${forge.failed ? "border-critical/40" : ""}`}
  >
    <div className="flex min-w-0 items-center gap-3">
      <span className={`relative size-2.5 shrink-0 rounded-full ${forge.failed ? "bg-critical" : "orb-spin bg-cyan shadow-[0_0_12px_var(--cyan)]"}`} />
      <p className={`truncate font-mono text-[12px] ${forge.failed ? "text-critical" : "text-white/80"}`}>{forge.failed ? forge.message : forge.status}</p>
    </div>
    {!forge.failed && (
      <ol className="flex flex-wrap items-center gap-1.5">
        {forge.steps.map((s) => (
          <li
            key={s.key}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] transition-all duration-500 ${
              s.state === "done"
                ? "border-cyan/25 bg-cyan/[0.08] text-cyan/90"
                : s.state === "active"
                  ? "border-white/25 bg-white/[0.08] text-white shadow-[0_0_18px_rgba(38,231,255,0.25)]"
                  : "border-white/[0.06] text-white/30"
            }`}
          >
            {s.state === "done" ? "✓" : s.state === "active" ? <span className="size-1 animate-ping rounded-full bg-cyan" /> : "·"}
            {s.label}
          </li>
        ))}
      </ol>
    )}
    <p className="ml-auto font-mono text-[11px] tabular-nums text-white/45">
      <span className="text-white/85">{forge.count}</span> widgets · {forge.elapsed}s
    </p>
  </div>
);
