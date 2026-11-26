"use client";

import { useDock } from "@/hooks/use-dock";

// Same pattern as Ship Fast's "Edit with AI" dock: a pill that swaps for the composer panel,
// which enters with a fade, a 12px rise and a 0.98 scale (sf-composer-enter, 320ms expo).
export const Dock = () => {
  const d = useDock();
  const open = d.open && !d.busy;
  return (
    // Lifted above browser/host bottom bars (Vercel toolbar, mobile toolbars, home indicator).
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+72px)] z-50 flex justify-center px-6 max-sm:px-4">
      <div onPointerEnter={d.onPointerEnter} onPointerLeave={d.onPointerLeave} className="pointer-events-auto flex max-w-full justify-center">
        {open ? (
          <section
            aria-label="Build a dashboard with AI"
            className="sf-composer-enter flex h-[min(250px,calc(100vh-220px))] w-[min(560px,calc(100vw-32px))] flex-col rounded-[1.5rem] border border-cyan-200/20 bg-[#07111e]/92 p-3 shadow-[0_28px_100px_rgba(0,0,0,0.54)] backdrop-blur-xl max-sm:h-[min(42vh,250px)]"
          >
            <form
            onSubmit={d.onSubmit}
            className="flex h-full min-h-0 flex-col gap-2.5"
          >
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-cyan-100/82">
                <span className="text-cyan-200">✦</span> Build with AI
              </span>
              {d.canEdit && (
                <div className="ml-2 flex rounded-full border border-white/10 bg-black/30 p-0.5">
                  {(["new", "edit"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => d.setMode(m)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors ${d.mode === m ? "bg-cyan/15 text-cyan-50" : "text-white/45 hover:text-white/80"}`}
                    >
                      {m === "new" ? "New" : "Edit this one"}
                    </button>
                  ))}
                </div>
              )}
              <kbd className="ml-auto rounded-md border border-white/12 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-white/45 max-sm:hidden">⌘ K</kbd>
              <button type="button" onClick={d.close} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-white/48 transition-colors hover:bg-white/[0.08] hover:text-white">
                <svg viewBox="0 0 12 12" className="size-3" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M3 3l6 6M9 3l-6 6" />
                </svg>
              </button>
            </div>

            <textarea
              {...d.field}
              rows={3}
              placeholder={d.mode === "edit" ? `What should change in “${d.editTitle}”?` : "Which channels bring customers that stay? Show me…"}
              className="min-h-0 w-full flex-1 resize-none rounded-[14px] border border-cyan/20 bg-[rgba(0,8,22,0.72)] px-3.5 py-3 text-[14px] leading-relaxed text-[#f6fdff] caret-cyan shadow-[inset_0_1px_0_rgba(255,255,255,0.04),inset_0_-22px_70px_rgba(32,136,255,0.08)] outline-none transition-all duration-300 placeholder:text-white/30 hover:border-cyan/45 focus:border-cyan/60 focus:shadow-[0_0_0_3px_rgba(38,231,255,0.11),0_0_35px_rgba(38,231,255,0.13)]"
            />

            {d.mode === "new" && (
              <div className="-mx-3 flex shrink-0 gap-1.5 overflow-x-auto px-3">
                {d.examples.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => d.applyExample(e)}
                    className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-white/55 transition-all hover:border-cyan/40 hover:bg-cyan/[0.08] hover:text-cyan-50"
                  >
                    {e.length > 46 ? `${e.slice(0, 44)}…` : e}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3">
              <p className={`min-w-0 truncate text-[11px] ${d.error ? "text-critical" : "text-white/35"}`}>
                {d.error ?? "Enter to build · Shift+Enter for a new line · saved to the public gallery"}
              </p>
              <span className="ml-auto font-mono text-[10px] tabular-nums text-white/30">{d.length}/600</span>
              <button
                type="submit"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[10px] bg-[linear-gradient(135deg,#6dfbff_0%,#25dff5_45%,#38a8ff_100%)] px-3.5 text-[12px] font-extrabold text-[#00121a] shadow-[0_0_0_1px_rgba(255,255,255,0.35)_inset,0_0_24px_rgba(38,231,255,0.25),0_12px_28px_rgba(0,0,0,0.3)] transition-all hover:-translate-y-px hover:shadow-[0_0_0_1px_rgba(255,255,255,0.45)_inset,0_0_34px_rgba(38,231,255,0.4)]"
              >
                {d.mode === "edit" ? "Rebuild" : "Build"}
                <svg viewBox="0 0 12 12" className="size-3" fill="currentColor" aria-hidden>
                  <path d="M6.5 1L2 7h3.5L5 11l5-6.5H6.5z" />
                </svg>
              </button>
            </div>
          </form>
          </section>
        ) : (
          <button
            type="button"
            onClick={d.onPointerEnter}
            onFocus={d.onPointerEnter}
            aria-label="Build a dashboard with AI (⌘K)"
            className="inline-flex min-h-11 max-w-full shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-cyan-200/25 bg-[#081423]/88 px-4 text-sm font-semibold text-cyan-50 shadow-[0_14px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-[background,transform] hover:-translate-y-0.5 hover:bg-cyan-200/12 max-sm:gap-1.5 max-sm:px-3"
          >
            {d.busy ? (
              <>
                <span className="orb-spin relative size-2.5 shrink-0 rounded-full bg-cyan" aria-hidden />
                <span className="max-w-[260px] truncate font-mono text-[12px] font-medium text-white/80">{d.generation?.status}</span>
              </>
            ) : (
              <>
                <span className="text-cyan-200" aria-hidden>
                  ✦
                </span>
                Build with AI
                <kbd className="shrink-0 whitespace-nowrap rounded-md border border-white/12 bg-white/[0.05] px-2 py-1 font-mono text-[10px] leading-none text-white/48 max-sm:hidden">
                  ⌘ K
                </kbd>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
