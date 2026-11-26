import type { Tab } from "@/hooks/use-playground";
import { OVERVIEW_TAB } from "@/lib/client/store";

type Props = { tabs: Tab[]; activeTab: string; busy: boolean; onSelect: (id: string) => void; onRemove: (id: string) => void };

// Real tabs: flat labels sitting on the header's bottom border, active one underlined.
const tab = (active: boolean) =>
  `group relative flex h-full shrink-0 items-center gap-2 px-3 text-[13px] font-semibold tracking-tight transition-colors duration-200 ${
    active ? "text-white" : "text-white/45 hover:text-white/80"
  }`;

export const Header = ({ tabs, activeTab, busy, onSelect, onRemove }: Props) => (
  <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070913]/75 backdrop-blur-xl">
    <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-8">
      <div className="flex shrink-0 items-center gap-2.5 pr-1">
        <div className="relative grid size-8 place-items-center rounded-[10px] bg-[linear-gradient(135deg,#6dfbff_0%,#25dff5_40%,#2088ff_75%,#df35ff_130%)] text-[#00121a] shadow-[0_0_24px_rgba(38,231,255,0.35)]">
          <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
            <rect x="2" y="8" width="3" height="6" rx="1" />
            <rect x="6.5" y="4.5" width="3" height="9.5" rx="1" />
            <rect x="11" y="2" width="3" height="12" rx="1" />
          </svg>
        </div>
        <span className="hidden text-[15px] font-extrabold tracking-tight md:inline">Acme</span>
      </div>
      <span aria-hidden className="hidden h-5 w-px bg-white/10 md:block" />
      <nav className="flex h-full min-w-0 flex-1 items-stretch overflow-x-auto" aria-label="Dashboards" role="tablist">
        {tabs.map((t) => (
          <div key={t.id} className={tab(t.id === activeTab)}>
            <span
              aria-hidden
              className={`absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-[linear-gradient(90deg,var(--cyan),var(--blue))] shadow-[0_0_12px_rgba(38,231,255,0.6)] transition-all duration-300 ${
                t.id === activeTab ? "opacity-100" : "scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:opacity-30"
              }`}
            />
            <button type="button" role="tab" aria-selected={t.id === activeTab} onClick={() => onSelect(t.id)} className="flex h-full max-w-[220px] items-center gap-2">
              {t.building ? (
                <span className="orb-spin relative size-2 rounded-full bg-cyan" aria-hidden />
              ) : t.mine ? (
                <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_8px_var(--cyan)]" aria-hidden />
              ) : null}
              <span className="truncate">{t.label}</span>
            </button>
            {t.id !== OVERVIEW_TAB && !t.building && (
              <button
                type="button"
                onClick={() => onRemove(t.id)}
                aria-label={`Delete ${t.label}`}
                title="Remove from the gallery (the same prompt brings it back)"
                className={`-mr-1.5 grid h-5 shrink-0 place-items-center overflow-hidden rounded-full text-white/35 transition-[width,opacity] duration-200 hover:bg-white/10 hover:text-white group-hover:opacity-100 ${t.id === activeTab ? "w-5 opacity-60" : "w-0 opacity-0 group-hover:w-5 max-sm:w-5 max-sm:opacity-40"}`}
              >
                <svg viewBox="0 0 12 12" className="size-2.5" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M3 3l6 6M9 3l-6 6" />
                </svg>
              </button>
            )}
          </div>
        ))}
      </nav>
      <span className="hidden shrink-0 rounded-md border border-white/10 bg-black/30 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-white/45 lg:inline">
        {tabs.length - 1} in gallery
      </span>
    </div>
    {busy && (
      <div className="absolute inset-x-0 bottom-0 h-px overflow-hidden">
        <div className="progress-sweep h-px w-1/3 bg-[linear-gradient(90deg,transparent,var(--cyan),var(--magenta),transparent)]" />
      </div>
    )}
  </header>
);
