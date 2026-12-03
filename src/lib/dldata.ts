/**
 * Seeded datasets for the Deep learning track. The same rows become /data/iced.csv, /data/taste.csv and
 * /data/baskets.csv for the Python examples, so lessons, widgets and tests share one source.
 */
import { gauss, rng } from "./statdata";

const round = (x: number, d = 0) => Math.round(x * 10 ** d) / 10 ** d;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export interface IcedRow { customer: number; temp_c: number; sun_hours: number; iced: number }
/** 200 customers: did they order an iced drink? More likely when it's warm and sunny (a straight-line boundary). */
export const ICED: IcedRow[] = (() => {
  const r = rng(11);
  return Array.from({ length: 200 }, (_, i) => {
    const temp_c = round(clamp(16 + 8 * gauss(r), -3, 34), 1);
    const sun_hours = round(r() * 12, 1);
    const z = 0.5 * (temp_c - 17) + 0.4 * (sun_hours - 6);
    return { customer: i + 1, temp_c, sun_hours, iced: r() < sigmoid(z) ? 1 : 0 };
  });
})();

export interface TasteRow { tasting: number; strength: number; sweetness: number; liked: number }
export const SWEET_SPOT = { strength: 5.5, sweetness: 4.5, radius: 2.8 };
/**
 * 300 tastings of new drink recipes. People like a "sweet spot": not too strong or weak, not too sweet or bland.
 * The liked recipes form a disk, which no straight line can separate: a job for hidden layers.
 */
export const TASTE: TasteRow[] = (() => {
  const r = rng(23);
  return Array.from({ length: 300 }, (_, i) => {
    const strength = round(r() * 10, 1), sweetness = round(r() * 10, 1);
    const inside = Math.hypot(strength - SWEET_SPOT.strength, sweetness - SWEET_SPOT.sweetness) < SWEET_SPOT.radius;
    const liked = inside ? (r() < 0.93 ? 1 : 0) : r() < 0.04 ? 1 : 0;
    return { tasting: i + 1, strength, sweetness, liked };
  });
})();

/** Menu items and the three kinds of customer who buy them together. */
export const ITEM_GROUPS = [
  { name: "office morning", drinks: ["espresso", "flat white", "cappuccino"], food: ["croissant", "bagel"] },
  { name: "healthy", drinks: ["green tea", "matcha"], food: ["porridge", "fruit cup"] },
  { name: "treat", drinks: ["latte", "chai latte", "hot chocolate"], food: ["muffin", "cookie"] },
];
export const ITEMS = ITEM_GROUPS.flatMap((g) => [...g.drinks, ...g.food]);
export interface BasketRow { basket: number; item: string }
/** 400 baskets: a drink and one or two foods, mostly from the same kind of customer, sometimes a random item. */
export const BASKETS: BasketRow[] = (() => {
  const r = rng(5);
  const pick = <T,>(v: T[]) => v[Math.floor(r() * v.length)];
  const rows: BasketRow[] = [];
  for (let b = 1; b <= 400; b++) {
    const g = ITEM_GROUPS[Math.floor(r() * 3)];
    const items = new Set([pick(g.drinks), pick(g.food)]);
    if (r() < 0.3) items.add(pick(g.food));
    if (r() < 0.15) items.add(pick(ITEMS));
    for (const item of items) rows.push({ basket: b, item });
  }
  return rows;
})();

/** An 8×8 handwritten-style "7" (0 = paper, 1 = ink) for the convolution widget and animation. */
export const SEVEN: number[][] = [
  "00000000",
  "01111110",
  "00000110",
  "00001100",
  "00011000",
  "00011000",
  "00110000",
  "00000000",
].map((row) => [...row].map(Number));
