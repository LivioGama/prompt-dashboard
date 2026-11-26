// Semantic layer: the ONLY thing the model ever sees about the data.
// It names tables, dimensions and measures; it never exposes rows, SQL or code.

export type Format = "currency" | "number" | "percent" | "decimal" | "hours" | "minutes" | "celsius" | "mm" | "kmh" | "score";

export type TimeGrain = "day" | "week" | "month" | "quarter" | "year";

export type Dimension = {
  name: string;
  label: string;
  kind: "time" | "category";
  values?: readonly string[];
  description: string;
};

export type Measure = {
  name: string;
  label: string;
  format: Format;
  description: string;
  agg: { type: "sum"; field: string } | { type: "avg"; field: string } | { type: "ratio"; num: string; den: string; scale?: number };
};

export type Table = {
  name: string;
  label: string;
  description: string;
  timeDimension: string;
  nativeGrain: TimeGrain;
  live: boolean;
  dimensions: readonly Dimension[];
  measures: readonly Measure[];
};

export const PLANS = ["Free", "Starter", "Pro", "Enterprise"] as const;
export const COUNTRIES = ["France", "Switzerland", "Germany", "United Kingdom", "Spain", "Italy", "United States"] as const;
export const CHANNELS = ["Organic", "Paid ads", "Partners", "Outbound"] as const;
export const FEATURES = ["Dashboards", "Exports", "Public API", "Alerts", "AI assistant"] as const;
export const PLATFORMS = ["Web", "iOS", "Android"] as const;
export const TICKET_CATEGORIES = ["Billing", "Bug", "How-to", "Integrations", "Account"] as const;
export const PRIORITIES = ["Low", "Medium", "High"] as const;
export const CITIES = ["Paris", "Geneva", "Zurich", "London", "Berlin", "Madrid", "New York", "Tokyo"] as const;

// Account-level geography (accounts table): real coordinates so maps can place and cluster points.
export const ACCOUNT_CITIES: Record<(typeof COUNTRIES)[number], readonly (readonly [string, number, number, number])[]> = {
  France: [["Paris", 48.8566, 2.3522, 5], ["Lyon", 45.764, 4.8357, 2], ["Marseille", 43.2965, 5.3698, 1.5], ["Toulouse", 43.6047, 1.4442, 1], ["Lille", 50.6292, 3.0573, 1], ["Bordeaux", 44.8378, -0.5792, 1], ["Nantes", 47.2184, -1.5536, 0.8]],
  Switzerland: [["Zurich", 47.3769, 8.5417, 4], ["Geneva", 46.2044, 6.1432, 3], ["Lausanne", 46.5197, 6.6323, 2], ["Basel", 47.5596, 7.5886, 1.5], ["Bern", 46.948, 7.4474, 1]],
  Germany: [["Berlin", 52.52, 13.405, 4], ["Munich", 48.1351, 11.582, 3], ["Hamburg", 53.5511, 9.9937, 2], ["Frankfurt", 50.1109, 8.6821, 2], ["Cologne", 50.9375, 6.9603, 1]],
  "United Kingdom": [["London", 51.5072, -0.1276, 6], ["Manchester", 53.4808, -2.2426, 1.5], ["Edinburgh", 55.9533, -3.1883, 1], ["Bristol", 51.4545, -2.5879, 1]],
  Spain: [["Madrid", 40.4168, -3.7038, 3], ["Barcelona", 41.3874, 2.1686, 3], ["Valencia", 39.4699, -0.3763, 1]],
  Italy: [["Milan", 45.4642, 9.19, 3], ["Rome", 41.9028, 12.4964, 2], ["Turin", 45.0703, 7.6869, 1]],
  "United States": [["New York", 40.7128, -74.006, 4], ["San Francisco", 37.7749, -122.4194, 3], ["Austin", 30.2672, -97.7431, 1.5], ["Boston", 42.3601, -71.0589, 1.5], ["Chicago", 41.8781, -87.6298, 1.5], ["Seattle", 47.6062, -122.3321, 1]],
};
export const ACCOUNT_CITY_NAMES = Object.values(ACCOUNT_CITIES).flatMap((cs) => cs.map(([name]) => name));
export const ACCOUNT_STATUS = ["Active", "Churned"] as const;

export const TABLES: readonly Table[] = [
  {
    name: "subscriptions",
    label: "Subscriptions (monthly)",
    description: "B2B SaaS revenue and customer base per month, plan, country and acquisition channel. Since Jan 2025.",
    timeDimension: "month",
    nativeGrain: "month",
    live: false,
    dimensions: [
      { name: "month", label: "Month", kind: "time", description: "Calendar month" },
      { name: "plan", label: "Plan", kind: "category", values: PLANS, description: "Pricing plan" },
      { name: "country", label: "Country", kind: "category", values: COUNTRIES, description: "Customer billing country" },
      { name: "channel", label: "Channel", kind: "category", values: CHANNELS, description: "Acquisition channel" },
    ],
    measures: [
      { name: "mrr", label: "MRR", format: "currency", description: "Monthly recurring revenue in CHF", agg: { type: "sum", field: "mrr" } },
      { name: "expansion_mrr", label: "Expansion MRR", format: "currency", description: "Upsell revenue added in the month, CHF", agg: { type: "sum", field: "expansion_mrr" } },
      { name: "active_customers", label: "Active customers", format: "number", description: "Paying + free accounts active at month end", agg: { type: "sum", field: "active_customers" } },
      { name: "new_customers", label: "New customers", format: "number", description: "Accounts acquired in the month", agg: { type: "sum", field: "new_customers" } },
      { name: "churned_customers", label: "Churned customers", format: "number", description: "Accounts lost in the month", agg: { type: "sum", field: "churned_customers" } },
      { name: "churn_rate", label: "Churn rate", format: "percent", description: "Churned / active customers", agg: { type: "ratio", num: "churned_customers", den: "active_customers" } },
      { name: "arpa", label: "ARPA", format: "currency", description: "Average revenue per account (MRR / active customers)", agg: { type: "ratio", num: "mrr", den: "active_customers" } },
    ],
  },
  {
    name: "accounts",
    label: "Accounts (one row per customer account)",
    description:
      "Point-level customer accounts with real coordinates (lat/lon around their city), plan, channel and status. Signups since Jan 2025. Use it for maps (points, clusters, density) and account-level detail.",
    timeDimension: "signup_month",
    nativeGrain: "month",
    live: false,
    dimensions: [
      { name: "signup_month", label: "Signup month", kind: "time", description: "Month the account signed up" },
      { name: "account", label: "Account", kind: "category", description: "Account id (one group per account: use it to get one row per point)" },
      { name: "company", label: "Company", kind: "category", description: "Company name" },
      { name: "country", label: "Country", kind: "category", values: COUNTRIES, description: "Country (Plotly locationmode 'country names')" },
      { name: "city", label: "City", kind: "category", values: ACCOUNT_CITY_NAMES, description: "City" },
      { name: "plan", label: "Plan", kind: "category", values: PLANS, description: "Pricing plan" },
      { name: "channel", label: "Channel", kind: "category", values: CHANNELS, description: "Acquisition channel" },
      { name: "status", label: "Status", kind: "category", values: ACCOUNT_STATUS, description: "Active or churned" },
    ],
    measures: [
      { name: "accounts", label: "Accounts", format: "number", description: "Number of accounts", agg: { type: "sum", field: "one" } },
      { name: "account_mrr", label: "MRR", format: "currency", description: "Current MRR in CHF (0 when churned)", agg: { type: "sum", field: "mrr" } },
      { name: "seats", label: "Seats", format: "number", description: "Licensed seats", agg: { type: "sum", field: "seats" } },
      { name: "lat", label: "Latitude", format: "decimal", description: "Latitude (avg; exact per account)", agg: { type: "avg", field: "lat" } },
      { name: "lon", label: "Longitude", format: "decimal", description: "Longitude (avg; exact per account)", agg: { type: "avg", field: "lon" } },
    ],
  },
  {
    name: "product_usage",
    label: "Product usage (daily)",
    description: "Daily product analytics per feature and platform, last 180 days. The AI assistant launched ~4 months ago.",
    timeDimension: "date",
    nativeGrain: "day",
    live: false,
    dimensions: [
      { name: "date", label: "Date", kind: "time", description: "Calendar day" },
      { name: "feature", label: "Feature", kind: "category", values: FEATURES, description: "Product feature" },
      { name: "platform", label: "Platform", kind: "category", values: PLATFORMS, description: "Client platform" },
    ],
    measures: [
      { name: "events", label: "Events", format: "number", description: "Tracked feature interactions", agg: { type: "sum", field: "events" } },
      { name: "active_users", label: "Active users", format: "number", description: "Users who used the feature (summed over days)", agg: { type: "sum", field: "active_users" } },
      { name: "events_per_user", label: "Events per user", format: "decimal", description: "Events / active users", agg: { type: "ratio", num: "events", den: "active_users" } },
      { name: "session_minutes", label: "Avg session length", format: "minutes", description: "Average session length in minutes", agg: { type: "avg", field: "session_minutes" } },
    ],
  },
  {
    name: "support_tickets",
    label: "Support tickets (daily)",
    description: "Customer support volume, resolution time and satisfaction per category and priority, last 180 days.",
    timeDimension: "date",
    nativeGrain: "day",
    live: false,
    dimensions: [
      { name: "date", label: "Date", kind: "time", description: "Day the ticket was opened" },
      { name: "category", label: "Category", kind: "category", values: TICKET_CATEGORIES, description: "Ticket category" },
      { name: "priority", label: "Priority", kind: "category", values: PRIORITIES, description: "Ticket priority" },
    ],
    measures: [
      { name: "tickets", label: "Tickets", format: "number", description: "Tickets opened", agg: { type: "sum", field: "tickets" } },
      { name: "resolution_hours", label: "Avg resolution time", format: "hours", description: "Average hours to resolve", agg: { type: "avg", field: "resolution_hours" } },
      { name: "csat", label: "CSAT", format: "score", description: "Average satisfaction score, 1 to 5", agg: { type: "avg", field: "csat" } },
    ],
  },
  {
    name: "weather",
    label: "Weather (live, daily)",
    description: "LIVE data from Open-Meteo: daily weather for 8 cities, last 92 days plus a 7-day forecast (is_forecast = Yes).",
    timeDimension: "date",
    nativeGrain: "day",
    live: true,
    dimensions: [
      { name: "date", label: "Date", kind: "time", description: "Calendar day (local)" },
      { name: "city", label: "City", kind: "category", values: CITIES, description: "City" },
      { name: "is_forecast", label: "Forecast", kind: "category", values: ["No", "Yes"], description: "Yes for future days" },
    ],
    measures: [
      { name: "temp_max", label: "Max temperature", format: "celsius", description: "Daily max temperature °C", agg: { type: "avg", field: "temp_max" } },
      { name: "temp_min", label: "Min temperature", format: "celsius", description: "Daily min temperature °C", agg: { type: "avg", field: "temp_min" } },
      { name: "precipitation", label: "Precipitation", format: "mm", description: "Precipitation in mm (summed over days)", agg: { type: "sum", field: "precipitation" } },
      { name: "sunshine_hours", label: "Sunshine", format: "hours", description: "Sunshine hours (summed over days)", agg: { type: "sum", field: "sunshine_hours" } },
      { name: "wind_max", label: "Max wind", format: "kmh", description: "Daily max wind speed km/h", agg: { type: "avg", field: "wind_max" } },
    ],
  },
];

export const LOWER_IS_BETTER = new Set(["churned_customers", "churn_rate", "tickets", "resolution_hours"]);

export const getTable = (name: string) => TABLES.find((t) => t.name === name);

export const getField = (table: Table, name: string) =>
  table.dimensions.find((d) => d.name === name) ?? table.measures.find((m) => m.name === name);

export const catalogForPrompt = () =>
  TABLES.map((t) =>
    [
      `TABLE ${t.name} — ${t.description}`,
      `  time dimension: ${t.timeDimension} (native grain: ${t.nativeGrain})`,
      ...t.dimensions.map((d) => `  dimension ${d.name}${d.values ? ` ∈ {${d.values.join(", ")}}` : ""} — ${d.description}`),
      ...t.measures.map((m) => `  measure ${m.name} [${m.format}] — ${m.description}`),
    ].join("\n"),
  ).join("\n\n");
