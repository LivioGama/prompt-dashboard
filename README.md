# 📊 Prompt → Dashboard

> **Describe a dashboard in plain words. Watch it build itself, widget by widget.**

The model writes a validated Plotly spec, never code, and picks the best chart for each question: KPIs, lines, clustered maps, choropleths, sankeys and more. Every dashboard is shareable, cached and editable with a follow-up prompt.

[![Live demo](https://img.shields.io/badge/demo-live-26e7ff?style=flat-square)](https://prompt-dashboard-ten.vercel.app)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000?style=flat-square&logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react)
![Plotly](https://img.shields.io/badge/Plotly.js-4.3-3f4f75?style=flat-square&logo=plotly)
![Bun](https://img.shields.io/badge/Bun-runtime-f9f1e1?style=flat-square&logo=bun&logoColor=black)
![License: MIT](https://img.shields.io/badge/license-MIT-df35ff?style=flat-square)

![A dashboard built from "Customer and revenue footprint by country"](docs/screenshot.png)

## ✨ Features

- 🎯 **Full Plotly**: around 44 trace types; the model chooses the right one (maps with clusters, choropleth, sankey, violin, treemap, parallel coordinates, 3D, finance).
- 🛡️ **Safe by design**: JSON only, validated with zod and sanitized: no external loads, no markup, no style overrides.
- 🧭 **Semantic layer**: queries go through a small catalog, never raw SQL.
- ⚡ **Streaming**: widgets appear as the spec streams in; broken ones are repaired automatically.
- 🔗 **Gallery and cache**: every dashboard has a link (`?d=<id>`) and a social preview card; the same prompt is served instantly from the cache.
- ✏️ **Edit with AI**: refine the open dashboard with a follow-up prompt.
- 🚫 **Prompt guard**: requests that aren't about a dashboard are refused before they reach the model.

## 🚀 Quick Start

```bash
git clone https://github.com/LivioGama/prompt-dashboard.git
cd prompt-dashboard
bun install
cp .env.example .env.local   # set OLLAMA_API_KEY and BLOB_READ_WRITE_TOKEN
bun run dev
# → http://localhost:3000
```

Press <kbd>⌘</kbd> <kbd>K</kbd> and type a request.

## 📖 Prompt Examples

What the model typically builds (it picks the charts itself):

```text
Customer and revenue footprint by country, with a map of where our customers are, clustered
# → KPI row, clustered account map, MRR choropleth, country table

How do signups flow from channel to plan?
# → sankey from acquisition channel to plan

Support load this quarter: ticket volume, resolution time, worst categories
# → KPIs, ticket trend, ranked categories
```

## 🗂️ Data Sources

| Table | Grain | What it holds |
|---|---|---|
| `subscriptions` | month | MRR, customers, churn, ARPA by plan, country, channel |
| `accounts` | account | ~1,800 customers with city coordinates, plan, seats, MRR |
| `product_usage` | day | active users, events, session length by feature and platform |
| `support_tickets` | day | volume, resolution time, CSAT by category and priority |
| `weather` | day | live forecast and history (Open-Meteo) |

The business data is seeded and deterministic, so the same prompt always gives the same numbers.

## 🔧 Configuration

| Variable | Required | Purpose |
|---|---|---|
| `OLLAMA_API_KEY` | ✅ | LLM key (any OpenAI-compatible endpoint) |
| `OLLAMA_BASE_URL` / `DASHBOARD_MODEL` | | Endpoint and model override |
| `BLOB_READ_WRITE_TOKEN` | ✅ | Vercel Blob store for the gallery and cache |

## 🎨 Design Philosophy

- **The model decides, the code enforces**: free choice of chart, strict validation of every key.
- **The design system owns the look**: colors, fonts and map tiles come from the theme, not from the model.
- **Honest numbers**: partial time buckets are dropped, and deltas only show when the previous period is fully covered.

## 🤝 Contributing

1. **New data sources**: add a table to `src/lib/data/catalog.ts` and a loader in `sources.ts`.
2. **Chart polish**: per-type theming lives in `src/lib/viz/figure.ts`.
3. **Model behavior**: the system prompt is in `src/lib/ai/generate.ts`.

Run `bun run typecheck` before opening a pull request.

## 📝 License

MIT: use it, fork it, ship it.

---

<div align="center">

**Built with Next.js, Plotly and a lot of streaming JSON**

[⭐ Star this repo](https://github.com/LivioGama/prompt-dashboard) if it helps you!

</div>
