import { ImageResponse } from "next/og";
import { getVisibleEntry } from "@/lib/server/gallery";
import type { Widget } from "@/lib/spec/schema";
import { STANDARD_DASHBOARD } from "@/lib/spec/standard";

// Social preview: the dashboard's title, description and a wireframe of its layout.
const COLS: Record<Widget["size"], number> = { sm: 1, md: 2, lg: 3, full: 4 };
const GAP = 14;
const INNER = 1200 - 2 * 64;
const width = (size: Widget["size"]) => (INNER - 3 * GAP) * (COLS[size] / 4) + GAP * (COLS[size] - 1);

const Card = ({ w }: { w: Widget }) => {
  const kpi = w.viz.kind === "kpi";
  return (
    <div
      style={{
        width: width(w.size),
        height: kpi ? 96 : 170,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 16,
        borderRadius: 16,
        border: "1px solid rgba(38,231,255,0.18)",
        background: "rgba(255,255,255,0.035)",
      }}
    >
      <div style={{ display: "flex", fontSize: 17, color: "rgba(255,255,255,0.8)", fontWeight: 800 }}>{w.title.slice(0, 34)}</div>
      {kpi ? (
        <div style={{ display: "flex", width: 90, height: 18, borderRadius: 6, background: "rgba(38,231,255,0.35)" }} />
      ) : (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 90, width: "100%" }}>
          {Array.from({ length: COLS[w.size] * 7 }, (_, i) => 34 + ((i * 37) % 50) + i * (40 / (COLS[w.size] * 7))).map((h, i) => (
            <div key={i} style={{ display: "flex", flexGrow: 1, height: `${Math.min(h, 100)}%`, borderRadius: 4, background: i % 2 ? "rgba(32,136,255,0.55)" : "rgba(38,231,255,0.45)" }} />
          ))}
        </div>
      )}
    </div>
  );
};

// Manrope (the app font) as TTF from Google Fonts; falls back to the default font if unreachable.
let fonts: Promise<{ name: string; data: ArrayBuffer; weight: 500 | 800; style: "normal" }[]> | null = null;
const loadFonts = () =>
  (fonts ??= fetch("https://fonts.googleapis.com/css2?family=Manrope:wght@500;800")
    .then((r) => r.text())
    .then((css) => [...css.matchAll(/url\((https:[^)]+\.ttf)\)/g)].map((m) => m[1]))
    .then((urls) => Promise.all(urls.slice(0, 2).map((u) => fetch(u).then((r) => r.arrayBuffer()))))
    .then(([regular, bold]) => [
      { name: "Manrope", data: regular, weight: 500 as const, style: "normal" as const },
      { name: "Manrope", data: bold ?? regular, weight: 800 as const, style: "normal" as const },
    ])
    .catch(() => {
      fonts = null;
      return [];
    }));

export const GET = async (req: Request) => {
  const id = new URL(req.url).searchParams.get("d") ?? "";
  const entry = id ? await getVisibleEntry(id).catch(() => null) : null;
  const spec = entry?.spec ?? STANDARD_DASHBOARD;
  const eyebrow = entry ? "Built from a prompt" : "Prompt-to-dashboard playground";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "52px 64px 0",
          color: "#f0f0f5",
          fontFamily: "Manrope",
          background: "radial-gradient(circle at 85% 0%, rgba(223,53,255,0.22), transparent 45%), radial-gradient(circle at 0% 100%, rgba(38,231,255,0.18), transparent 50%), #070913",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
          <div style={{ display: "flex", width: 40, height: 40, borderRadius: 12, background: "linear-gradient(135deg,#6dfbff,#25dff5 40%,#2088ff 75%,#df35ff)" }} />
          <div style={{ display: "flex", fontSize: 26, fontWeight: 800 }}>Acme</div>
          <div style={{ display: "flex", marginLeft: 12, fontSize: 16, letterSpacing: 3, color: "#26e7ff", textTransform: "uppercase" }}>{eyebrow}</div>
        </div>
        <div style={{ display: "flex", flexShrink: 0, marginTop: 24, fontSize: 52, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.1 }}>
          {spec.title.length > 44 ? `${spec.title.slice(0, 42)}…` : spec.title}
        </div>
        <div style={{ display: "flex", flexShrink: 0, marginTop: 10, fontSize: 22, fontWeight: 500, color: "rgba(255,255,255,0.55)" }}>
          {(spec.description ?? "").length > 92 ? `${spec.description.slice(0, 90)}…` : spec.description}
        </div>
        {/* Wireframe fills the rest and is clipped at the bottom edge like a peek into the dashboard. */}
        <div style={{ display: "flex", flexWrap: "wrap", alignContent: "flex-start", gap: GAP, marginTop: 28, flexGrow: 1, overflow: "hidden" }}>
          {spec.widgets.slice(0, 7).map((w) => (
            <Card key={w.id} w={w} />
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await loadFonts(), headers: { "cache-control": "public, max-age=300, s-maxage=3600" } },
  );
};
