/** Interactive widgets for the Charts & storytelling track. */
import { useState } from "preact/hooks";
import { BarChart, LineChart, TableToggle, type Bar } from "./chartkit";
import { days, londonCups, tokyoCups } from "../../data/basics";
import { CITIES, dashboard, PRODUCTS, revenueByCity, revenueByWeek, WEEKS, weekLabel } from "../../lib/chartdata";
import "./islands.css";

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const usdCents = (v: number) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** What an interactive (Plotly-style) chart feels like: hover readouts and a legend that toggles series. */
export function InteractiveChart() {
  return (
    <div class="pg">
      <LineChart x={days} series={[{ name: "London", values: londonCups, color: "c1" }, { name: "Tokyo", values: tokyoCups, color: "c2" }]} fmt={(v) => `${v}`} label="Cups sold per day, London and Tokyo" />
      <p class="isl-status">Try it: hover or tab across the days, and click a name in the legend to hide or show that city.</p>
      <TableToggle head={["day", "London", "Tokyo"]} rows={days.map((d, i) => [d, londonCups[i], tokyoCups[i]])} />
    </div>
  );
}

/** Toggle common tricks on and off and watch the same data tell different stories. */
export function MisleadingLab() {
  const [zero, setZero] = useState(true);
  const [all, setAll] = useState(true);
  const weekly = revenueByWeek();
  const idx = all ? WEEKS.map((_, i) => i) : [1, 2];
  const bars: Bar[] = idx.map((i) => ({ label: weekLabel(WEEKS[i]), value: weekly[i] }));
  const first = weekly[idx[0]], last = weekly[idx[idx.length - 1]];
  const change = Math.round(((last - first) / first) * 100);
  const honest = zero && all;
  return (
    <div class="pg">
      <div class="row">
        <label class="cp-toggle"><input type="checkbox" checked={zero} onChange={(e) => setZero((e.target as HTMLInputElement).checked)} /> Start the axis at 0</label>
        <label class="cp-toggle"><input type="checkbox" checked={all} onChange={(e) => setAll((e.target as HTMLInputElement).checked)} /> Show every week</label>
      </div>
      <p class="ms-title"><b>{all ? "Weekly revenue, November 2026" : `Revenue crashed ${Math.abs(change)}% in one week!`}</b></p>
      <BarChart bars={bars} fmt={usd} zero={zero} min={zero ? 0 : 100} label="Weekly revenue" />
      <p class={`cp-verdict ${honest ? "cp-best" : "cp-bad"}`} aria-live="polite">
        {honest
          ? <><b>✓ Honest.</b> Every week, bars from zero. Revenue goes up and down from week to week; one bad week isn't a trend.</>
          : <><b>✗ Misleading.</b>{!all && " Showing only two hand-picked weeks hides the rest of the month, so one dip looks like a collapse."}{!zero && " The axis starts at $100, so differences look far bigger than they are."}</>}
      </p>
      <TableToggle head={["week ending", "revenue"]} rows={WEEKS.map((w, i) => [weekLabel(w), usd(weekly[i])])} />
    </div>
  );
}

/** A small dashboard: filters in one row, KPI tiles, then charts, all from the same data. */
export function DashboardDemo() {
  const [city, setCity] = useState("All");
  const [product, setProduct] = useState("All");
  const d = dashboard({ city, product });
  return (
    <div class="pg db">
      <div class="te-filters">
        <label>City <select value={city} onChange={(e) => setCity((e.target as HTMLSelectElement).value)}>{["All", ...CITIES].map((c) => <option>{c}</option>)}</select></label>
        <label>Product <select value={product} onChange={(e) => setProduct((e.target as HTMLSelectElement).value)}>{["All", ...PRODUCTS].map((c) => <option>{c}</option>)}</select></label>
      </div>
      <div class="db-tiles" aria-live="polite">
        <div class="db-tile"><span class="db-k">Revenue</span><b class="db-v">{usd(d.revenue)}</b><span class="db-s">November 2026</span></div>
        <div class="db-tile"><span class="db-k">Orders</span><b class="db-v">{d.orders}</b><span class="db-s">{d.missing ? `${d.missing} with no amount` : "all with amounts"}</span></div>
        <div class="db-tile"><span class="db-k">Average sale</span><b class="db-v">{usdCents(d.avg)}</b><span class="db-s">orders with amounts</span></div>
      </div>
      <p class="db-h">Revenue by product</p>
      <BarChart bars={d.byProduct} fmt={usd} label="Revenue by product" />
      <p class="db-h">Revenue by week</p>
      <LineChart x={WEEKS.map(weekLabel)} series={[{ name: "Revenue", values: d.byWeek, color: "c1" }]} fmt={usd} label="Revenue by week" />
    </div>
  );
}

/** The same data as a default chart and as a story: sorted, one highlight, a title that states the point. */
export function StoryChart() {
  const [story, setStory] = useState(false);
  const data = revenueByCity();
  const london = data.find((b) => b.label === "London")!.value;
  const tokyo = data.find((b) => b.label === "Tokyo")!.value;
  const bars: Bar[] = story
    ? [...data].sort((a, b) => b.value - a.value).map((b) => ({ ...b, color: b.label === "Tokyo" ? "c1" : "muted" }))
    : data.map((b) => ({ ...b, color: "c1" }));
  return (
    <div class="pg">
      <div class="isl-tabs" role="group" aria-label="Version">
        <button type="button" class="isl-tab" aria-selected={!story} onClick={() => setStory(false)}>Before: just a chart</button>
        <button type="button" class="isl-tab" aria-selected={story} onClick={() => setStory(true)}>After: a story</button>
      </div>
      <p class="ms-title"><b>{story ? `Tokyo sells less than half of London (${usd(tokyo)} vs ${usd(london)})` : "Revenue by city"}</b></p>
      {story && <p class="isl-status ms-sub">November 2026 revenue. Next step: test a weekend offer in Tokyo.</p>}
      <BarChart bars={bars} fmt={usd} label={story ? "Revenue by city, Tokyo highlighted" : "Revenue by city"} annotate={story ? { index: bars.length - 1, text: usd(tokyo) } : undefined} />
      <p class="isl-status" aria-live="polite">{story ? "Sorted, one highlight color, a title that says the point, and a suggested action." : "Accurate, but the reader has to work out what matters."}</p>
    </div>
  );
}
