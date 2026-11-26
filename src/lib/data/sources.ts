import "server-only";
import dayjs from "dayjs";
import axios from "axios";
import { ACCOUNT_CITIES, CHANNELS, CITIES, COUNTRIES, FEATURES, PLANS, PLATFORMS, PRIORITIES, TICKET_CATEGORIES } from "./catalog";

import type { Row } from "./types";

// Deterministic PRNG so the synthetic SaaS data is stable between requests.
const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const round = (n: number, digits = 0) => Math.round(n * 10 ** digits) / 10 ** digits;

const PRICE: Record<(typeof PLANS)[number], number> = { Free: 0, Starter: 29, Pro: 99, Enterprise: 1150 };
const PLAN_BASE: Record<(typeof PLANS)[number], number> = { Free: 900, Starter: 320, Pro: 140, Enterprise: 14 };
const PLAN_CHURN: Record<(typeof PLANS)[number], number> = { Free: 0.08, Starter: 0.045, Pro: 0.025, Enterprise: 0.008 };
const COUNTRY_WEIGHT: Record<(typeof COUNTRIES)[number], number> = {
  France: 1.4, Switzerland: 0.9, Germany: 1.1, "United Kingdom": 0.8, Spain: 0.5, Italy: 0.45, "United States": 0.7,
};
const CHANNEL_SHARE: Record<(typeof CHANNELS)[number], number> = { Organic: 0.42, "Paid ads": 0.28, Partners: 0.18, Outbound: 0.12 };

const buildSubscriptions = (): Row[] => {
  const rand = mulberry32(42);
  const start = dayjs("2025-01-01");
  const months = dayjs().startOf("month").diff(start, "month") + 1;
  const rows: Row[] = [];
  for (const plan of PLANS)
    for (const country of COUNTRIES)
      for (const channel of CHANNELS) {
        let active = PLAN_BASE[plan] * COUNTRY_WEIGHT[country] * CHANNEL_SHARE[channel];
        const growth = 0.035 + (country === "United States" ? 0.03 : 0) + (channel === "Partners" ? 0.015 : 0) - (channel === "Paid ads" ? 0.01 : 0);
        for (let i = 0; i < months; i++) {
          const month = start.add(i, "month");
          const seasonal = [7, 8].includes(month.month()) ? 0.7 : month.month() === 0 ? 1.25 : 1;
          const newCustomers = Math.max(0, Math.round(active * (growth + PLAN_CHURN[plan]) * seasonal * (0.75 + rand() * 0.5)));
          const churned = Math.max(0, Math.round(active * PLAN_CHURN[plan] * (0.7 + rand() * 0.6)));
          active = Math.max(1, active + newCustomers - churned);
          const activeRounded = Math.round(active);
          const mrr = activeRounded * PRICE[plan] * (0.92 + rand() * 0.12);
          rows.push({
            month: month.format("YYYY-MM-DD"),
            plan,
            country,
            channel,
            active_customers: activeRounded,
            new_customers: newCustomers,
            churned_customers: churned,
            mrr: round(mrr),
            expansion_mrr: round(plan === "Free" ? 0 : mrr * (0.01 + rand() * 0.03)),
          });
        }
      }
  return rows;
};

// ~1,800 accounts spread around real cities (gaussian jitter), so maps show natural clusters.
const PREFIXES = ["Nova", "Blue", "Alpine", "Swift", "Bright", "Delta", "Lumen", "North", "Pixel", "Atlas", "Cobalt", "Vertex", "Echo", "Kite", "Maple", "Orbit"];
const SUFFIXES = ["Labs", "Systems", "Health", "Logistics", "Studio", "Analytics", "Foods", "Energy", "Retail", "Capital", "Works", "Cloud"];
const PLAN_MIX: [(typeof PLANS)[number], number][] = [["Free", 0.5], ["Starter", 0.25], ["Pro", 0.19], ["Enterprise", 0.06]];
const SEATS: Record<(typeof PLANS)[number], [number, number]> = { Free: [1, 3], Starter: [2, 10], Pro: [5, 40], Enterprise: [40, 400] };

const buildAccounts = (): Row[] => {
  const rand = mulberry32(2025);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
  const pick = <T,>(items: [T, number][]) => {
    let x = rand() * items.reduce((s, [, w]) => s + w, 0);
    for (const [v, w] of items) if ((x -= w) <= 0) return v;
    return items[0][0];
  };
  const start = dayjs("2025-01-01");
  const months = dayjs().startOf("month").diff(start, "month") + 1;
  const rows: Row[] = [];
  let n = 0;
  for (const country of COUNTRIES) {
    const count = Math.round(260 * COUNTRY_WEIGHT[country]);
    const cities = ACCOUNT_CITIES[country].map((c) => [c, c[3]] as [typeof c, number]);
    for (let i = 0; i < count; i++) {
      const [city, lat, lon] = pick(cities);
      const plan = pick(PLAN_MIX);
      const [lo, hi] = SEATS[plan];
      const seats = Math.round(lo + (hi - lo) * rand() ** 2);
      const churned = rand() < PLAN_CHURN[plan] * 2.2;
      n++;
      rows.push({
        signup_month: start.add(Math.floor(months * Math.sqrt(rand())) % months, "month").format("YYYY-MM-DD"),
        account: `A${String(n).padStart(4, "0")}`,
        company: `${PREFIXES[Math.floor(rand() * PREFIXES.length)]} ${SUFFIXES[Math.floor(rand() * SUFFIXES.length)]}`,
        country,
        city,
        plan,
        channel: pick(Object.entries(CHANNEL_SHARE) as [(typeof CHANNELS)[number], number][]),
        status: churned ? "Churned" : "Active",
        one: 1,
        seats,
        mrr: churned ? 0 : round(PRICE[plan] * (plan === "Enterprise" ? seats / 40 : 1) * (0.9 + rand() * 0.2)),
        lat: round(lat + gauss() * 0.09, 4),
        lon: round(lon + gauss() * 0.13, 4),
      });
    }
  }
  return rows;
};

const FEATURE_BASE: Record<(typeof FEATURES)[number], number> = { Dashboards: 5200, Exports: 1400, "Public API": 2600, Alerts: 900, "AI assistant": 2400 };
const PLATFORM_SHARE: Record<(typeof PLATFORMS)[number], number> = { Web: 0.68, iOS: 0.2, Android: 0.12 };

const buildUsage = (): Row[] => {
  const rand = mulberry32(7);
  const days = 180;
  const today = dayjs().startOf("day");
  const rows: Row[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = today.subtract(i, "day");
    const weekday = date.day();
    const weekFactor = weekday === 0 || weekday === 6 ? 0.45 : 1;
    const t = (days - i) / days;
    for (const feature of FEATURES)
      for (const platform of PLATFORMS) {
        const launched = feature !== "AI assistant" || i < 120;
        const trend = feature === "AI assistant" ? Math.min(1, (120 - i) / 60) : feature === "Exports" ? 1 - t * 0.25 : 0.85 + t * 0.3;
        const users = launched ? FEATURE_BASE[feature] * PLATFORM_SHARE[platform] * weekFactor * trend * (0.85 + rand() * 0.3) : 0;
        const perUser = feature === "Public API" ? 14 : feature === "AI assistant" ? 6 : 3.2;
        rows.push({
          date: date.format("YYYY-MM-DD"),
          feature,
          platform,
          active_users: Math.round(users),
          events: Math.round(users * perUser * (0.8 + rand() * 0.4)),
          session_minutes: launched ? round((platform === "Web" ? 11 : 6) * (0.8 + rand() * 0.4), 1) : 0,
        });
      }
  }
  return rows;
};

const buildTickets = (): Row[] => {
  const rand = mulberry32(99);
  const days = 180;
  const today = dayjs().startOf("day");
  const share: Record<(typeof TICKET_CATEGORIES)[number], number> = { Billing: 0.2, Bug: 0.3, "How-to": 0.28, Integrations: 0.14, Account: 0.08 };
  const prio: Record<(typeof PRIORITIES)[number], number> = { Low: 0.5, Medium: 0.35, High: 0.15 };
  const rows: Row[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = today.subtract(i, "day");
    const weekFactor = date.day() === 0 || date.day() === 6 ? 0.35 : 1;
    // An incident ~40 days ago spikes bugs and hurts CSAT.
    const incident = i >= 38 && i <= 44;
    for (const category of TICKET_CATEGORIES)
      for (const priority of PRIORITIES) {
        const spike = incident && category === "Bug" ? 3.2 : 1;
        rows.push({
          date: date.format("YYYY-MM-DD"),
          category,
          priority,
          tickets: Math.round(140 * share[category] * prio[priority] * weekFactor * spike * (0.7 + rand() * 0.6)),
          resolution_hours: round((priority === "High" ? 3 : priority === "Medium" ? 11 : 26) * (incident ? 1.6 : 1) * (0.7 + rand() * 0.6), 1),
          csat: round(Math.min(5, (incident && category === "Bug" ? 3.3 : 4.4) + (rand() - 0.5) * 0.6), 2),
        });
      }
  }
  return rows;
};

const CITY_COORDS: Record<(typeof CITIES)[number], [number, number]> = {
  Paris: [48.8566, 2.3522], Geneva: [46.2044, 6.1432], Zurich: [47.3769, 8.5417], London: [51.5072, -0.1276],
  Berlin: [52.52, 13.405], Madrid: [40.4168, -3.7038], "New York": [40.7128, -74.006], Tokyo: [35.6762, 139.6503],
};

type OpenMeteoDaily = {
  daily: {
    time: string[];
    temperature_2m_max: (number | null)[];
    temperature_2m_min: (number | null)[];
    precipitation_sum: (number | null)[];
    sunshine_duration: (number | null)[];
    wind_speed_10m_max: (number | null)[];
  };
};

let weatherCache: { at: number; rows: Row[] } | null = null;

const fetchWeather = async (): Promise<Row[]> => {
  if (weatherCache && Date.now() - weatherCache.at < 30 * 60 * 1000) return weatherCache.rows;
  const coords = CITIES.map((c) => CITY_COORDS[c]);
  const { data } = await axios.get<OpenMeteoDaily[]>("https://api.open-meteo.com/v1/forecast", {
    timeout: 8000,
    params: {
      latitude: coords.map(([lat]) => lat).join(","),
      longitude: coords.map(([, lon]) => lon).join(","),
      daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration,wind_speed_10m_max",
      past_days: 92,
      forecast_days: 7,
      timezone: "auto",
    },
  });
  const today = dayjs().format("YYYY-MM-DD");
  const rows = data.flatMap((city, ci) =>
    city.daily.time.map((date, i) => ({
      date,
      city: CITIES[ci],
      is_forecast: date > today ? "Yes" : "No",
      temp_max: city.daily.temperature_2m_max[i] ?? 0,
      temp_min: city.daily.temperature_2m_min[i] ?? 0,
      precipitation: city.daily.precipitation_sum[i] ?? 0,
      sunshine_hours: round((city.daily.sunshine_duration[i] ?? 0) / 3600, 1),
      wind_max: city.daily.wind_speed_10m_max[i] ?? 0,
    })),
  );
  weatherCache = { at: Date.now(), rows };
  return rows;
};

const memo = new Map<string, { day: string; rows: Row[] }>();
const daily = (key: string, build: () => Row[]) => {
  const day = dayjs().format("YYYY-MM-DD");
  const hit = memo.get(key);
  if (hit && hit.day === day) return hit.rows;
  const rows = build();
  memo.set(key, { day, rows });
  return rows;
};

export const loadRows = async (table: string): Promise<Row[]> => {
  if (table === "subscriptions") return daily(table, buildSubscriptions);
  if (table === "accounts") return daily(table, buildAccounts);
  if (table === "product_usage") return daily(table, buildUsage);
  if (table === "support_tickets") return daily(table, buildTickets);
  if (table === "weather") return fetchWeather();
  throw new Error(`Unknown table ${table}`);
};
