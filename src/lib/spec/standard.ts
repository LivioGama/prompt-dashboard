import type { Dashboard } from "./schema";

// The "standard" dashboard every customer gets. Written in the exact same spec
// format the model produces: custom dashboards are just more of these.
export const STANDARD_DASHBOARD: Dashboard = {
  title: "Overview",
  description: "The standard dashboard shipped to every account.",
  widgets: [
    { id: "mrr", title: "MRR", subtitle: "This month vs last month", size: "sm", query: { table: "subscriptions", measures: ["mrr"], dimensions: [], last: { n: 1, unit: "month" } }, viz: { kind: "kpi", measure: "mrr", compare: true } },
    { id: "customers", title: "Active customers", subtitle: "This month vs last month", size: "sm", query: { table: "subscriptions", measures: ["active_customers"], dimensions: [], last: { n: 1, unit: "month" } }, viz: { kind: "kpi", measure: "active_customers", compare: true } },
    { id: "churn", title: "Churn rate", subtitle: "This month vs last month", size: "sm", query: { table: "subscriptions", measures: ["churn_rate"], dimensions: [], last: { n: 1, unit: "month" } }, viz: { kind: "kpi", measure: "churn_rate", compare: true } },
    { id: "tickets", title: "Support tickets", subtitle: "Last 30 days vs previous 30", size: "sm", query: { table: "support_tickets", measures: ["tickets"], dimensions: [], last: { n: 30, unit: "day" } }, viz: { kind: "kpi", measure: "tickets", compare: true } },
    {
      id: "mrr_trend",
      title: "MRR by plan",
      subtitle: "Monthly, CHF",
      size: "lg",
      query: { table: "subscriptions", measures: ["mrr"], dimensions: ["month", "plan"], grain: "month", filters: [{ field: "plan", op: "not_in", values: ["Free"] }] },
      viz: { kind: "chart", traces: [{ type: "scatter", mode: "lines", x: "month", y: "mrr", splitBy: "plan", stackgroup: true }] },
    },
    {
      id: "plan_mix",
      title: "Customers by plan",
      subtitle: "This month",
      size: "sm",
      query: { table: "subscriptions", measures: ["active_customers"], dimensions: ["plan"], last: { n: 1, unit: "month" } },
      viz: { kind: "chart", traces: [{ type: "pie", labels: "plan", values: "active_customers", hole: 0.55 }] },
    },
    {
      id: "countries",
      title: "MRR by country",
      subtitle: "This month, CHF",
      size: "md",
      query: { table: "subscriptions", measures: ["mrr"], dimensions: ["country"], last: { n: 1, unit: "month" }, sort: { by: "mrr", dir: "desc" } },
      viz: { kind: "chart", traces: [{ type: "bar", orientation: "h", x: "mrr", y: "country" }] },
    },
    {
      id: "usage",
      title: "Weekly feature usage",
      subtitle: "Events, last 12 weeks",
      size: "md",
      query: { table: "product_usage", measures: ["events"], dimensions: ["date", "feature"], grain: "week", last: { n: 12, unit: "week" } },
      viz: { kind: "chart", traces: [{ type: "scatter", mode: "lines", x: "date", y: "events", splitBy: "feature" }] },
    },
  ],
};

export const EXAMPLE_PROMPTS = [
  "Acquisition deep-dive: new customers by channel over time, churn by plan, and which countries grow fastest",
  "Support health: ticket volume by category, the incident spike, resolution time by priority and CSAT trend",
  "Is the AI assistant cannibalizing exports? Compare usage per platform over the last 4 months",
  "Live weather board for our offices: temperature this week with the forecast, rain and sunshine per city",
];
