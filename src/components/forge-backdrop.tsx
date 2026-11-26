// The model's raw output streaming behind the ghosts, with a scanning beam on top.
export const ForgeBackdrop = ({ lines }: { lines: string[] }) => (
  <div aria-hidden className="pointer-events-none absolute -inset-x-2 -inset-y-4 z-0 overflow-hidden rounded-[28px]">
    <div className="token-rain absolute inset-0 flex flex-col justify-end px-4 font-mono text-[10.5px] leading-[18px] text-cyan/[0.14]">
      <p className="whitespace-pre-wrap break-all">{lines.join("")}</p>
    </div>
    <div className="scan-beam absolute inset-x-0 h-px bg-[linear-gradient(90deg,transparent,var(--cyan)_30%,var(--magenta)_70%,transparent)] shadow-[0_0_18px_2px_rgba(38,231,255,0.45),0_0_60px_8px_rgba(223,53,255,0.18)]" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(38,231,255,0.08),transparent_60%)]" />
  </div>
);
