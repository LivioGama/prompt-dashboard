import type { Widget } from "@/lib/spec/schema";

const SPAN = { sm: "col-span-1", md: "col-span-2", lg: "col-span-2 lg:col-span-3", full: "col-span-2 lg:col-span-4" } as const;

export const GhostCard = ({ size, index }: { size: Widget["size"]; index: number }) => (
  <div
    className={`${SPAN[size]} ghost shimmer fade-up overflow-hidden ${size === "sm" ? "h-[150px]" : "h-[340px]"}`}
    style={{ "--delay": `${index * 0.18}s`, animationDelay: `${index * 60}ms` } as React.CSSProperties}
    aria-hidden
  >
    <div className="flex h-full flex-col gap-3 p-5">
      <div className="h-3 w-2/5 rounded-full bg-white/[0.07]" />
      <div className="h-2 w-1/4 rounded-full bg-white/[0.04]" />
      {size === "sm" ? (
        <div className="mt-auto h-7 w-3/5 rounded-lg bg-white/[0.06]" />
      ) : (
        <svg className="mt-auto h-3/5 w-full text-cyan/15" viewBox="0 0 300 100" preserveAspectRatio="none" fill="none">
          <path d="M0 80 C 40 70, 60 40, 100 50 S 160 20, 200 35 S 260 10, 300 18" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path d="M0 80 C 40 70, 60 40, 100 50 S 160 20, 200 35 S 260 10, 300 18 V100 H0 Z" fill="currentColor" opacity="0.25" />
        </svg>
      )}
    </div>
  </div>
);
