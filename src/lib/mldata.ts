/**
 * Seeded datasets for the Machine learning track. The same rows become /data/members.csv and
 * /data/store_days.csv for the Python examples, so lessons, widgets and tests share one source.
 */
import { gauss, rng } from "./statdata";

const round = (x: number, d = 0) => Math.round(x * 10 ** d) / 10 ** d;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export interface Member {
  member_id: number; city: string; visits: number; avg_spend: number; days_since_visit: number;
  app_user: number; tenure_months: number; churned: number;
}
export const MEMBER_FEATURES = ["visits", "avg_spend", "days_since_visit", "app_user", "tenure_months"] as const;
export type MemberFeature = (typeof MEMBER_FEATURES)[number];

/**
 * 360 loyalty-app members in three natural groups (regulars, occasional visitors, office buyers).
 * churned = 1 if they stopped visiting the next month: more likely after a long absence, less likely
 * for frequent visitors, app users and long-time members.
 */
export const MEMBERS: Member[] = (() => {
  const r = rng(77);
  const cities = ["London", "New York", "Tokyo"];
  const groups = [
    { visits: [14, 3], spend: [6, 1.2], app: 0.8 },
    { visits: [5, 1.5], spend: [9, 2], app: 0.45 },
    { visits: [2.5, 1], spend: [38, 8], app: 0.3 },
  ];
  const rows: Member[] = [];
  for (let i = 0; i < 360; i++) {
    const g = groups[i % 3];
    const visits = Math.round(clamp(g.visits[0] + g.visits[1] * gauss(r), 1, 30));
    const avg_spend = round(clamp(g.spend[0] + g.spend[1] * gauss(r), 2.5, 90), 2);
    const days_since_visit = Math.round(clamp((30 / visits) * (0.3 + 1.6 * r()) + 6 * r(), 0, 90));
    const app_user = r() < g.app ? 1 : 0;
    const tenure_months = 1 + Math.floor(r() * 36);
    const z = -0.9 + 0.11 * days_since_visit - 0.14 * visits - 1.1 * app_user - 0.035 * tenure_months;
    rows.push({ member_id: i + 1, city: cities[Math.floor(r() * 3)], visits, avg_spend, days_since_visit, app_user, tenure_months, churned: r() < sigmoid(z) ? 1 : 0 });
  }
  return rows;
})();

export interface StoreDay { day: number; weekday: number; temp_c: number; rain_mm: number; promo: number; cups: number }
/**
 * 240 days at one store. Cups sold rise on weekends and promotion days, fall a little with rain,
 * and follow a U-shape with temperature (hot drinks when it's cold, iced drinks when it's hot).
 */
export const STORE_DAYS: StoreDay[] = (() => {
  const r = rng(31);
  return Array.from({ length: 240 }, (_, i) => {
    const weekday = i % 7; // 0 = Monday
    const temp_c = round(clamp(13 + 8 * Math.sin((i / 240) * 2 * Math.PI - 1) + 4 * gauss(r), -4, 34), 1);
    const rain_mm = r() < 0.35 ? round(r() * 14, 1) : 0;
    const promo = r() < 0.2 ? 1 : 0;
    const weekend = weekday >= 5 ? 1 : 0;
    const cups = Math.round(160 + 0.25 * (temp_c - 12) ** 2 + 50 * weekend + 30 * promo - 1.5 * rain_mm + 12 * gauss(r));
    return { day: i + 1, weekday, temp_c, rain_mm, promo, cups };
  });
})();
