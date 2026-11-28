/**
 * Examples for the Charts & storytelling track. As with pandas, outputs (and chart images) are never
 * typed by hand: `npm run gen:outputs` runs each example with the same matplotlib version as Pyodide,
 * saves printed output to charts-outputs.json and charts as PNGs under public/lesson-charts/.
 */
import OUT from "./charts-outputs.json";

export interface ChartSnippet { code: string; output: string; images: string[] }
export interface ChartPattern { name: string; why: string; s: ChartSnippet }
interface Src { main?: string; whys?: string[]; patterns: { name: string; why: string; code: string }[]; challenge?: { text: string; solution: string } }

const out = OUT as Record<string, { text: string; images: string[] }>;
const snip = (id: string, code: string): ChartSnippet => ({ code, output: out[id]?.text ?? "", images: out[id]?.images ?? [] });

const CITY_DATA = 'cities = ["London", "New York", "Tokyo"]\nrevenue = [420, 390, 195]';

export const CHART_SOURCES: Record<string, Src> = {
  choosing: {
    patterns: [
      { name: "Compare → bar", why: "Comparing amounts between groups: bar lengths are easy to compare.", code: `import matplotlib.pyplot as plt\n${CITY_DATA}\n\nfig, ax = plt.subplots(figsize=(5, 3))\nax.bar(cities, revenue, color="#2456d6")\nax.set_title("Revenue by city ($)")\nplt.show()` },
      { name: "Trend → line", why: "Change over time: a line shows the direction at a glance.", code: 'import matplotlib.pyplot as plt\ndays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]\ncups = [42, 38, 51, 45, 40, 70, 64]\n\nfig, ax = plt.subplots(figsize=(5, 3))\nax.plot(days, cups, marker="o", color="#2456d6")\nax.set_title("London: cups sold per day")\nplt.show()' },
      { name: "Relationship → scatter", why: "Do two numbers move together? Each dot is one day. (Made-up example data.)", code: 'import matplotlib.pyplot as plt\ntemp_c = [8, 10, 12, 15, 18, 21, 24]\nhot_drinks = [70, 64, 58, 51, 45, 40, 38]\n\nfig, ax = plt.subplots(figsize=(5, 3))\nax.scatter(temp_c, hot_drinks, color="#2456d6")\nax.set_xlabel("Temperature (°C)")\nax.set_ylabel("Hot drinks sold")\nplt.show()' },
      { name: "Distribution → histogram", why: "How are values spread? Bars count how many sales fall in each range.", code: 'import matplotlib.pyplot as plt\namounts = [120, 80, 60, 90, 160, 40, 70, 50, 110, 95, 130]\n\nfig, ax = plt.subplots(figsize=(5, 3))\nax.hist(amounts, bins=[40, 70, 100, 130, 160], color="#2456d6", edgecolor="white")\nax.set_xlabel("Sale amount ($)")\nax.set_ylabel("Number of sales")\nplt.show()' },
    ],
  },
  matplotlib: {
    main: `import matplotlib.pyplot as plt\n\n${CITY_DATA}\n\nfig, ax = plt.subplots(figsize=(6, 3.5))\nax.bar(cities, revenue, color="#2456d6")\nax.set_title("Revenue by city, November 2026")\nax.set_ylabel("Revenue ($)")\nax.spines[["top", "right"]].set_visible(False)\nplt.show()\nprint(ax.get_title())`,
    whys: [
      "pyplot is matplotlib's drawing module; plt is its standard nickname.",
      "",
      "The categories for the x-axis…",
      "…and one value for each.",
      "",
      "Make a figure (the whole image) and axes (the chart area). figsize is width × height in inches.",
      "Draw bars: one per city, height = revenue, in our brand blue.",
      "A title that says what the chart shows.",
      "Label the y-axis, with its unit.",
      "Remove the top and right borders: less clutter.",
      "Show the chart. On this page, charts appear under the code.",
      "Charts are objects you can ask questions: here, its title.",
    ],
    patterns: [
      { name: "Line with markers", why: "A trend over the week, with a dot on each day.", code: 'import matplotlib.pyplot as plt\ndays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]\nlondon = [42, 38, 51, 45, 40, 70, 64]\ntokyo = [48, 50, 49, 52, 51, 50, 50]\n\nfig, ax = plt.subplots(figsize=(6, 3.5))\nax.plot(days, london, marker="o", label="London", color="#2456d6")\nax.plot(days, tokyo, marker="o", label="Tokyo", color="#d9623b")\nax.set_ylim(0, 80)\nax.legend()\nplt.show()' },
      { name: "Sorted horizontal bars", why: "Long labels fit on the side, and sorting makes the ranking obvious.", code: `import matplotlib.pyplot as plt\n${CITY_DATA}\n\npairs = sorted(zip(revenue, cities))\nfig, ax = plt.subplots(figsize=(6, 2.5))\nax.barh([c for _, c in pairs], [r for r, _ in pairs], color="#2456d6")\nax.set_xlabel("Revenue ($)")\nplt.show()` },
      { name: "Histogram", why: "The shape of the data: most sales are between $40 and $130.", code: 'import matplotlib.pyplot as plt\namounts = [120, 80, 60, 90, 160, 40, 70, 50, 110, 95, 130]\n\nfig, ax = plt.subplots(figsize=(6, 3))\ncounts, edges, _ = ax.hist(amounts, bins=4, color="#2456d6", edgecolor="white")\nplt.show()\nprint(counts.tolist())' },
      { name: "Two charts side by side", why: "subplots(1, 2) makes a grid of charts that share one figure.", code: `import matplotlib.pyplot as plt\n${CITY_DATA}\nproducts, product_rev = ["Coffee", "Tea"], [795, 210]\n\nfig, (left, right) = plt.subplots(1, 2, figsize=(8, 3))\nleft.bar(cities, revenue, color="#2456d6")\nleft.set_title("By city")\nright.bar(products, product_rev, color="#2456d6")\nright.set_title("By product")\nplt.show()` },
    ],
    challenge: { text: "change the title to Tokyo needs attention and print it. The last line of the output should read: Tokyo needs attention", solution: `import matplotlib.pyplot as plt\n${CITY_DATA}\nfig, ax = plt.subplots()\nax.bar(cities, revenue)\nax.set_title("Tokyo needs attention")\nplt.show()\nprint(ax.get_title())` },
  },
  seaborn: {
    main: 'import pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\n\nsales = pd.read_csv("/data/sales.csv")\nax = sns.barplot(data=sales, x="city", y="amount", estimator="sum", errorbar=None, color="#2456d6")\nax.set_title("Revenue by city")\nplt.show()\nprint(len(ax.patches))',
    whys: [
      "pandas, to load the data.",
      "seaborn: statistical charts with less code. sns is its usual nickname.",
      "seaborn draws with matplotlib, so we still use plt to show the chart.",
      "",
      "Load the month of sales.",
      "One line: data, x, y, and how to combine rows (sum). errorbar=None hides the error bars.",
      "seaborn returns matplotlib axes, so all matplotlib settings still work.",
      "Show it.",
      "How many bars were drawn: one per city.",
    ],
    patterns: [
      { name: "Distribution", why: "histplot counts values in ranges; kde=True adds a smooth curve of the shape.", code: 'import pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\nsales = pd.read_csv("/data/sales.csv")\n\nsns.histplot(data=sales, x="amount", bins=4, kde=True, color="#2456d6")\nplt.show()' },
      { name: "Box plot", why: "A box per group: the middle half of values, the median line, and outliers as dots.", code: 'import pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\nsales = pd.read_csv("/data/sales.csv")\n\nsns.boxplot(data=sales, x="city", y="amount", color="#e8eefc")\nplt.show()' },
      { name: "Color by group", why: "hue= splits the data by a column and adds a legend automatically.", code: 'import pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\nsales = pd.read_csv("/data/sales.csv", parse_dates=["sale_date"])\nsales["day"] = sales["sale_date"].dt.day\n\nsns.scatterplot(data=sales, x="day", y="amount", hue="product", palette=["#2456d6", "#d9623b"], s=60)\nplt.show()' },
      { name: "Heatmap", why: "A grid colored by value, from a pivot table. annot=True writes the numbers in.", code: 'import pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\nsales = pd.read_csv("/data/sales.csv")\n\ngrid = sales.pivot_table(index="city", columns="product", values="amount", aggfunc="sum")\nsns.heatmap(grid, annot=True, fmt=".0f", cmap="Blues")\nplt.show()' },
    ],
    challenge: { text: "draw a barplot with x=\"product\" instead of city, and print the number of bars (it should be 2).", solution: 'import pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\nsales = pd.read_csv("/data/sales.csv")\nax = sns.barplot(data=sales, x="product", y="amount", estimator="sum", errorbar=None)\nplt.show()\nprint(len(ax.patches))' },
  },
  plotly: {
    main: 'import pandas as pd\nimport plotly.express as px\n\ndf = pd.DataFrame({\n    "day": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] * 2,\n    "city": ["London"] * 7 + ["Tokyo"] * 7,\n    "cups": [42, 38, 51, 45, 40, 70, 64, 48, 50, 49, 52, 51, 50, 50],\n})\nfig = px.line(df, x="day", y="cups", color="city", markers=True,\n              title="Cups sold per day")\nfig.write_html("cups.html")\nprint(len(fig.data), [t.name for t in fig.data])',
    whys: [
      "pandas, to hold the data.",
      "plotly.express (px): interactive charts in one line each.",
      "",
      "Plotly Express likes long data: one row per day and city.",
      "The day of each row, twice (once per city).",
      "Which city each row belongs to.",
      "The number of cups.",
      "End of the table.",
      "One line per city (color=), with dots (markers=True).",
      "A title, as part of the same call.",
      "Save a standalone, interactive web page you can share. (In a notebook, fig.show() displays it.)",
      "The figure has one trace (series) per city.",
    ],
    patterns: [
      { name: "Bar with hover details", why: "hover_data adds extra columns to the tooltip a reader sees.", code: 'import pandas as pd\nimport plotly.express as px\nsales = pd.read_csv("/data/sales.csv")\ntotals = sales.groupby("city", as_index=False).agg(revenue=("amount", "sum"), orders=("sale_id", "count"))\n\nfig = px.bar(totals, x="city", y="revenue", hover_data=["orders"])\nprint(totals.to_dict("records"))' },
      { name: "Scatter by group", why: "Colored by product, with each sale's id in the tooltip.", code: 'import pandas as pd\nimport plotly.express as px\nsales = pd.read_csv("/data/sales.csv")\n\nfig = px.scatter(sales, x="sale_date", y="amount", color="product", hover_data=["sale_id"])\nprint(len(fig.data))' },
      { name: "Tidy layout", why: "update_layout changes titles, fonts and the background for the whole chart.", code: 'import plotly.express as px\nfig = px.bar(x=["London", "New York", "Tokyo"], y=[420, 390, 195])\nfig.update_layout(title="Revenue by city", template="simple_white", yaxis_title="Revenue ($)")\nprint(fig.layout.title.text)' },
    ],
  },
  honest: {
    patterns: [
      { name: "Axis from zero", why: "The same three numbers. Left: axis from $180 makes Tokyo look tiny. Right: honest.", code: `import matplotlib.pyplot as plt\n${CITY_DATA}\n\nfig, (bad, good) = plt.subplots(1, 2, figsize=(8, 3))\nbad.bar(cities, revenue, color="#c2410c")\nbad.set_ylim(180, 430)\nbad.set_title("Misleading: axis starts at $180")\ngood.bar(cities, revenue, color="#2456d6")\ngood.set_ylim(0, 450)\ngood.set_title("Honest: axis starts at $0")\nplt.show()` },
      { name: "The whole time range", why: "Left: two hand-picked weeks look like a crash. Right: the full month shows ups and downs.", code: 'import matplotlib.pyplot as plt\nweeks = ["Nov 8", "Nov 15", "Nov 22", "Nov 29", "Dec 6"]\nrevenue = [260, 290, 120, 205, 130]\n\nfig, (bad, good) = plt.subplots(1, 2, figsize=(8, 3))\nbad.plot(weeks[1:3], revenue[1:3], marker="o", color="#c2410c")\nbad.set_title("Cherry-picked: 2 weeks")\ngood.plot(weeks, revenue, marker="o", color="#2456d6")\ngood.set_ylim(0, 320)\ngood.set_title("Full context: 5 weeks")\nplt.show()' },
    ],
  },
  story: {
    patterns: [
      { name: "A story chart in matplotlib", why: "Sorted, gray context, one highlighted bar, a title that states the point, and a label on the bar that matters.", code: 'import matplotlib.pyplot as plt\ncities = ["Tokyo", "New York", "London"]\nrevenue = [195, 390, 420]\ncolors = ["#2456d6", "#c3cad6", "#c3cad6"]\n\nfig, ax = plt.subplots(figsize=(6, 2.6))\nax.barh(cities, revenue, color=colors)\nax.set_title("Tokyo sells less than half of London", loc="left", fontweight="bold")\nax.text(195 + 8, 0, "$195", va="center")\nax.spines[["top", "right"]].set_visible(False)\nax.set_xlabel("Revenue, November 2026 ($)")\nplt.show()' },
    ],
  },
};

export const CH = Object.fromEntries(Object.entries(CHART_SOURCES).map(([id, t]) => [id, {
  main: t.main ? snip(`${id}.main`, t.main) : null,
  whys: t.whys ?? [],
  patterns: t.patterns.map((p, i) => ({ name: p.name, why: p.why, s: snip(`${id}.p${i}`, p.code) })),
  challenge: t.challenge ? { ...t.challenge, output: out[`${id}.challenge`]?.text ?? "" } : null,
}])) as Record<string, { main: ChartSnippet | null; whys: string[]; patterns: ChartPattern[]; challenge: { text: string; solution: string; output: string } | null }>;
