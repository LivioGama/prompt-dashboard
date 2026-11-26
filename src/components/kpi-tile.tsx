type Props = { value: string; change?: string; direction?: "up" | "down"; better?: boolean; previous?: string };

export const KpiTile = ({ value, change, direction, better, previous }: Props) => (
  <div className="flex h-full flex-col justify-end gap-2">
    <p className="text-[26px] font-extrabold leading-none tracking-[-0.03em] tabular-nums sm:text-[32px]">{value}</p>
    {change && (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold tabular-nums ${
            better === undefined ? "bg-white/[0.06] text-white/60" : better ? "bg-good/[0.12] text-good" : "bg-critical/[0.12] text-critical"
          }`}
        >
          <svg viewBox="0 0 8 8" className={`size-2 ${direction === "down" ? "rotate-180" : ""}`} fill="currentColor" aria-hidden>
            <path d="M4 1l3.5 5h-7z" />
          </svg>
          {change}
        </span>
        <span className="truncate text-white/35">vs {previous}</span>
      </p>
    )}
  </div>
);
