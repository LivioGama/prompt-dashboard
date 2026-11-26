import type { Column } from "@/lib/data/types";

export const DataTable = ({ columns, rows }: { columns: Column[]; rows: string[][] }) => (
  <div className="absolute inset-0 overflow-auto">
    <table className="w-full text-[12.5px] tabular-nums">
      <thead className="sticky top-0 bg-[#0b0f1a]/95 backdrop-blur">
        <tr className="border-b border-white/[0.08] text-left">
          {columns.map((c) => (
            <th key={c.name} className={`px-2 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-white/40 ${c.role === "measure" ? "text-right" : ""}`}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-white/[0.05] transition-colors last:border-0 hover:bg-white/[0.03]">
            {r.map((cell, j) => (
              <td key={j} className={`whitespace-nowrap px-2 py-2 ${columns[j]?.role === "measure" ? "text-right font-semibold text-white/90" : "text-white/55"}`}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
