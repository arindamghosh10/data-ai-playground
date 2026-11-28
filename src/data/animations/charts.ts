/** Step data for the Charts & storytelling track's animations. */
import type { AnimStep } from "../../components/animations/StepAnimation";
import { revenueByCity } from "../../lib/chartdata";

const city = revenueByCity();
const bar = (v: number, scale = 40) => "▇".repeat(Math.max(1, Math.round(v / scale)));

export const choosingSteps: AnimStep[] = [
  { caption: "Start with the question, not the chart type. What should the reader see?", tables: [{ title: "your question", columns: ["question"], rows: [{ id: "q", cells: ["Which city sold the most?"], state: "new" }] }] },
  { caption: "Name the job the chart has to do. Comparing groups is the most common one.", tables: [{ title: "question → job", columns: ["question", "job"], rows: [{ id: "q", cells: ["Which city sold the most?", "compare groups"], state: "new" }] }] },
  { caption: "Each job has a chart that does it best.", tables: [{ title: "job → chart", columns: ["job", "best chart"], rows: [["compare groups", "bar"], ["change over time", "line"], ["relationship", "scatter"], ["distribution", "histogram"], ["parts of a whole (2–3)", "pie or stacked bar"]].map((r, i) => ({ id: "j" + i, cells: r, state: i === 0 ? ("hit" as const) : undefined })) }] },
];

export const matplotlibSteps: AnimStep[] = [
  { caption: "fig, ax = plt.subplots() creates the figure (the whole image) and the axes (the chart area inside it).", tables: [{ title: "parts of a chart", columns: ["part", "code"], rows: [{ id: "fig", cells: ["figure", "fig"], state: "new" }, { id: "ax", cells: ["axes", "ax"], state: "new" }] }] },
  { caption: "ax.bar(...) draws the data: one bar per city.", tables: [{ title: "parts of a chart", columns: ["part", "code"], rows: [{ id: "fig", cells: ["figure", "fig"] }, { id: "ax", cells: ["axes", "ax"] }, { id: "bars", cells: ["bars (the data)", "ax.bar(cities, revenue)"], state: "new" }] }] },
  { caption: "Then the words that make it readable: a title and axis labels with units.", tables: [{ title: "parts of a chart", columns: ["part", "code"], rows: [{ id: "fig", cells: ["figure", "fig"] }, { id: "ax", cells: ["axes", "ax"] }, { id: "bars", cells: ["bars (the data)", "ax.bar(cities, revenue)"] }, { id: "t", cells: ["title", "ax.set_title(...)"], state: "new" }, { id: "y", cells: ["y-axis label", "ax.set_ylabel(\"Revenue ($)\")"], state: "new" }] }] },
  { caption: "Finally, remove what doesn't help (extra borders) and show it.", tables: [{ title: "parts of a chart", columns: ["part", "code"], rows: [{ id: "fig", cells: ["figure", "fig"] }, { id: "ax", cells: ["axes", "ax"] }, { id: "bars", cells: ["bars (the data)", "ax.bar(cities, revenue)"] }, { id: "t", cells: ["title", "ax.set_title(...)"] }, { id: "y", cells: ["y-axis label", "ax.set_ylabel(\"Revenue ($)\")"] }, { id: "sp", cells: ["borders", "ax.spines[...].set_visible(False)"], state: "new" }, { id: "sh", cells: ["show", "plt.show()"], state: "new" }] }] },
];

export const seabornSteps: AnimStep[] = [
  { caption: "seaborn starts from a DataFrame: 12 sales, one row each.", tables: [{ title: "sales (first rows)", columns: ["city", "amount"], rows: [["New York", 120], ["London", 80], ["Tokyo", 60], ["New York", 90], ["London", 160]].map((r, i) => ({ id: "s" + i, cells: r })) }] },
  { caption: "sns.barplot(x=\"city\", y=\"amount\", estimator=\"sum\") groups the rows by city and adds them up for you.", tables: [{ title: "grouped", columns: ["city", "sum"], rows: city.map((c) => ({ id: c.label, cells: [c.label, c.value], state: "new" as const })) }] },
  { caption: "…and draws one bar per group, with labeled axes. The grouping you'd do in pandas happens inside the chart call.", tables: [{ title: "drawn", columns: ["city", "bar"], rows: city.map((c) => ({ id: c.label, cells: [c.label, bar(c.value)], state: "new" as const })) }] },
];

export const plotlySteps: AnimStep[] = [
  { caption: "A static chart (matplotlib, seaborn) is a picture: great for reports, slides and print.", tables: [{ title: "static chart", columns: ["feature", "available"], rows: [["exact values on hover", "no"], ["zoom", "no"], ["hide a series", "no"], ["works in a PDF", "yes"]].map((r, i) => ({ id: "s" + i, cells: r })) }] },
  { caption: "An interactive chart (Plotly) is a small web page: readers explore it themselves.", tables: [{ title: "interactive chart", columns: ["feature", "available"], rows: [["exact values on hover", "yes"], ["zoom", "yes"], ["hide a series", "yes"], ["works in a PDF", "no (web only)"]].map((r, i) => ({ id: "s" + i, cells: r, state: i < 3 ? ("new" as const) : undefined })) }] },
];

const london = city.find((c) => c.label === "London")!.value;
const tokyo = city.find((c) => c.label === "Tokyo")!.value;
const fromZero = Math.round((london / tokyo) * 10) / 10;
const from180 = Math.round(((london - 180) / (tokyo - 180)) * 10) / 10;
export const honestNumbers = { london, tokyo, fromZero, from180 };
export const honestSteps: AnimStep[] = [
  { caption: `London sold $${london}, Tokyo $${tokyo}. London is about ${fromZero}× Tokyo.`, tables: [{ title: "the data", columns: ["city", "revenue"], rows: city.map((c) => ({ id: c.label, cells: [c.label, c.value] })) }] },
  { caption: "With the axis from $0, bar heights are proportional to the values. London's bar is about 2× Tokyo's. Honest.", tables: [{ title: "axis from $0 (bar = height)", columns: ["city", "bar"], rows: city.map((c) => ({ id: c.label, cells: [c.label, bar(c.value)], state: "new" as const })) }] },
  { caption: `Start the axis at $180 and only the part above 180 is drawn: London ${london - 180} vs Tokyo ${tokyo - 180}. London's bar is now ${from180}× taller. Same data, a very different impression.`, tables: [{ title: "axis from $180 (bar = height)", columns: ["city", "bar"], rows: city.map((c) => ({ id: c.label, cells: [c.label, bar(c.value - 180, 15)], state: c.label === "Tokyo" ? ("hit" as const) : ("new" as const) })) }] },
];

export const dashboardSteps: AnimStep[] = [
  { caption: "A dashboard answers the same questions every day, at a glance. It starts with the few numbers that matter most: KPIs.", tables: [{ title: "KPI row", columns: ["tile", "value"], rows: [["Revenue", "$1,005"], ["Orders", "12"], ["Average sale", "$91.36"]].map((r, i) => ({ id: "k" + i, cells: r, state: "new" as const })) }] },
  { caption: "Filters let each person look at their own slice, like one city, without a new report.", tables: [{ title: "filters", columns: ["filter", "options"], rows: [["City", "All, London, New York, Tokyo"], ["Product", "All, Coffee, Tea"]].map((r, i) => ({ id: "f" + i, cells: r, state: "new" as const })) }] },
  { caption: "Behind every tile and chart is a query. Filters just add a WHERE.", tables: [{ title: "what runs", columns: ["tile", "query"], rows: [["Revenue", "SELECT SUM(amount) FROM sales"], ["Orders", "SELECT COUNT(*) FROM sales"], ["By week", "… GROUP BY week"]].map((r, i) => ({ id: "q" + i, cells: r, state: "new" as const })) }] },
];

export const storySteps: AnimStep[] = [
  { caption: "Data on its own: three numbers. Correct, but what should anyone do with them?", tables: [{ title: "data", columns: ["city", "revenue"], rows: city.map((c) => ({ id: c.label, cells: [c.label, c.value] })) }] },
  { caption: `Find the insight: Tokyo ($${tokyo}) sells less than half of London ($${london}).`, tables: [{ title: "data", columns: ["city", "revenue"], rows: city.map((c) => ({ id: c.label, cells: [c.label, c.value], state: c.label === "Tokyo" ? ("hit" as const) : ("dim" as const) })) }] },
  { caption: "Then shape the story: the point as the title, the key bar highlighted, everything else quiet, and a next step.", tables: [{ title: "story", columns: ["part", "content"], rows: [["title", "Tokyo sells less than half of London"], ["highlight", "Tokyo's bar in blue, others gray"], ["context", "November 2026 revenue"], ["action", "Test a weekend offer in Tokyo"]].map((r, i) => ({ id: "p" + i, cells: r, state: "new" as const })) }] },
];
