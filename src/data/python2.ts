/**
 * Python examples for the rest of the Python track. Same rule as python.ts: every `output` is
 * checked against real Python in tests/unit/python-facts.test.ts.
 */
import type { Snippet } from "./python";

export interface Pattern { name: string; why: string; s: Snippet }
export interface Topic { main: Snippet; whys: string[]; patterns: Pattern[]; challenge: { solution: string; output: string; text: string }; claims: [string, string][] }

const s = (code: string, output: string): Snippet => ({ code, output });

// ---------- Lists & dictionaries ----------
export const lists: Topic = {
  main: s(
    'amounts = [120, 80, 60, 90]\namounts.append(160)\nprint(amounts)\nprint(len(amounts), sum(amounts), max(amounts))\n\norder = {"id": 5, "city": "London", "amount": 160}\nprint(order["city"])\norder["product"] = "Coffee"\nprint(order)',
    "[120, 80, 60, 90, 160]\n5 510 160\nLondon\n{'id': 5, 'city': 'London', 'amount': 160, 'product': 'Coffee'}",
  ),
  whys: [
    "A list: values in order, inside square brackets, separated by commas.",
    "append() adds a value to the end of the list.",
    "Print the whole list.",
    "len() counts items, sum() adds them, max() finds the biggest.",
    "",
    "A dictionary: key: value pairs inside curly brackets. Look things up by name, not position.",
    "Get a value by its key.",
    "Assigning to a new key adds it.",
    "The dictionary now has four keys.",
  ],
  patterns: [
    { name: "Positions & slices", why: "Lists use positions from 0, like strings.", s: s("amounts = [120, 80, 60, 90, 160]\nprint(amounts[0], amounts[-1])\nprint(amounts[:2])", "120 160\n[120, 80]") },
    { name: "Sort", why: "sorted() returns a new sorted list; reverse=True puts the biggest first.", s: s("amounts = [120, 80, 60, 90, 160]\nprint(sorted(amounts))\nprint(sorted(amounts, reverse=True)[:3])", "[60, 80, 90, 120, 160]\n[160, 120, 90]") },
    { name: "List of dictionaries", why: "This is how a table looks in plain Python: one dictionary per row.", s: s('orders = [\n    {"city": "New York", "amount": 120},\n    {"city": "London", "amount": 80},\n]\nprint(orders[1]["city"])\nprint(len(orders))', "London\n2") },
    { name: "Safe lookups", why: "get() returns a default instead of an error when a key is missing.", s: s('order = {"city": "Tokyo", "amount": 60}\nprint(order.get("product", "unknown"))\nprint("city" in order)\nprint(list(order.keys()))', "unknown\nTrue\n['city', 'amount']") },
  ],
  challenge: { solution: "amounts = [120, 80, 60, 90, 160, 40, 70, 50]\nprint(sum(amounts) / len(amounts))", output: "83.75", text: "print the average of all 8 of Maya's orders using sum() and len(). (Answer: 83.75.)" },
  claims: [
    ["x = [1, 2, 3]\ny = x\ny.append(4)\nprint(x)", "[1, 2, 3, 4]"],
    ["print([10, 20, 30][1])", "20"],
    ['d = {"a": 1}\nprint(d.get("b"))', "None"],
    ["t = (1, 2)\nprint(type(t).__name__)", "tuple"],
    ["print(len({1, 2, 2, 3}))", "3"],
  ],
};

// ---------- If / else ----------
export const ifElse: Topic = {
  main: s(
    'amount = 120\n\nif amount > 100:\n    print("Big order")\nelif amount > 50:\n    print("Medium order")\nelse:\n    print("Small order")',
    "Big order",
  ),
  whys: [
    "The value we want to check.",
    "",
    "if asks a question. If it's True, the indented line below runs. Note the colon.",
    "This line is indented by 4 spaces, so it belongs to the if.",
    "elif (\"else if\") is only checked when the questions above were False.",
    "Runs if amount is more than 50 but not more than 100.",
    "else catches everything that didn't match above. No question needed.",
    "Runs when amount is 50 or less.",
  ],
  patterns: [
    { name: "Compare", why: "== checks equality, != checks difference. They give True or False.", s: s('city = "London"\nprint(city == "London")\nprint(city != "Tokyo")\nprint(80 >= 100)', "True\nTrue\nFalse") },
    { name: "and / or / not", why: "Combine questions, just like SQL's WHERE.", s: s('city = "London"\namount = 160\nif city == "London" and amount > 100:\n    print("Big London order")\nif not amount < 50:\n    print("Not small")', "Big London order\nNot small") },
    { name: "in a list", why: "in checks membership: is this value one of these?", s: s('city = "Tokyo"\nif city in ["Tokyo", "Seoul", "Singapore"]:\n    print("Asia")\nelse:\n    print("Elsewhere")', "Asia") },
    { name: "One-line choice", why: "A short if/else that picks a value.", s: s('amount = 60\nlabel = "big" if amount > 100 else "small"\nprint(label)', "small") },
  ],
  challenge: { solution: 'amount = 40\n\nif amount > 100:\n    print("Big order")\nelif amount > 50:\n    print("Medium order")\nelse:\n    print("Small order")', output: "Small order", text: "change amount so the program prints Small order." },
  claims: [
    ['amount = 100\nif amount > 100:\n    print("big")\nelif amount > 50:\n    print("medium")', "medium"],
    ['if []:\n    print("yes")\nelse:\n    print("empty")', "empty"],
    ['x = 5\nprint(1 < x < 10)', "True"],
    ['print(0 == False, "" == False)', "True False"],
  ],
};

// ---------- Loops ----------
export const loops: Topic = {
  main: s(
    'amounts = [120, 80, 60, 90, 160, 40, 70, 50]\ntotal = 0\nfor a in amounts:\n    total = total + a\nprint(total)\n\nfor i, city in enumerate(["New York", "London", "Tokyo"], start=1):\n    print(i, city)',
    "670\n1 New York\n2 London\n3 Tokyo",
  ),
  whys: [
    "The list we'll loop over.",
    "Start a running total at 0.",
    "for takes each value in turn and calls it a. The indented lines run once per value.",
    "Add the current value to the total. This runs 8 times.",
    "Not indented, so it runs once, after the loop has finished.",
    "",
    "enumerate gives a counter (i) as well as each value. start=1 counts from 1.",
    "Runs 3 times, once per city.",
  ],
  patterns: [
    { name: "Count with if", why: "A loop with a question inside it: count the big orders.", s: s("amounts = [120, 80, 60, 90, 160, 40, 70, 50]\nbig = 0\nfor a in amounts:\n    if a > 100:\n        big += 1\nprint(big)", "2") },
    { name: "Totals per group", why: "A dictionary of running totals. This is GROUP BY written by hand.", s: s('orders = [("New York", 120), ("London", 80), ("Tokyo", 60), ("New York", 90),\n          ("London", 160), ("Tokyo", 40), ("New York", 70), ("London", 50)]\ntotals = {}\nfor city, amount in orders:\n    totals[city] = totals.get(city, 0) + amount\nprint(totals)', "{'New York': 280, 'London': 290, 'Tokyo': 100}") },
    { name: "range", why: "range(n) counts from 0 up to n − 1.", s: s("for day in range(1, 4):\n    print(\"Day\", day)", "Day 1\nDay 2\nDay 3") },
    { name: "List comprehension", why: "Build a new list in one line: each amount with a 10% tip.", s: s("amounts = [120, 80, 60]\nwith_tip = [a * 1.1 for a in amounts]\nprint([round(x) for x in with_tip])\nprint([a for a in amounts if a >= 80])", "[132, 88, 66]\n[120, 80]") },
  ],
  challenge: { solution: "amounts = [120, 80, 60, 90, 160, 40, 70, 50]\ncount = 0\nfor a in amounts:\n    if a < 70:\n        count += 1\nprint(count)", output: "3", text: "count how many orders are under $70 and print the number. (Answer: 3.)" },
  claims: [
    ["for i in range(3):\n    print(i)", "0\n1\n2"],
    ["n = 0\nwhile n < 3:\n    n += 1\nprint(n)", "3"],
    ['for x in [1, 2, 3, 4]:\n    if x == 3:\n        break\n    print(x)', "1\n2"],
    ["print([x * x for x in range(4)])", "[0, 1, 4, 9]"],
  ],
};

// ---------- Functions ----------
export const functions: Topic = {
  main: s(
    'def with_tip(amount, percent=10):\n    """Return the amount plus a tip."""\n    return amount + amount * percent / 100\n\nprint(with_tip(100))\nprint(with_tip(100, percent=20))\nprint(with_tip(80))',
    "110.0\n120.0\n88.0",
  ),
  whys: [
    "def starts a function called with_tip. It takes an amount, and a percent that's 10 unless you say otherwise.",
    "A docstring: a short description of what the function does.",
    "return sends the answer back to whoever called the function.",
    "",
    "Call the function with 100. percent uses its default, 10.",
    "Call it with a different percent.",
    "The same function, reused with another value.",
  ],
  patterns: [
    { name: "Reuse", why: "Write the logic once, use it everywhere.", s: s("def average(values):\n    return sum(values) / len(values)\n\nprint(average([42, 38, 51]))\nprint(average([48, 50, 52]))", "43.666666666666664\n50.0") },
    { name: "Return two values", why: "Separate them with a comma; unpack them the same way.", s: s("def low_high(values):\n    return min(values), max(values)\n\nlow, high = low_high([120, 80, 60, 160])\nprint(low, high)", "60 160") },
    { name: "Functions using functions", why: "Small functions combine into bigger ones.", s: s('def clean(city):\n    return city.strip().title()\n\ndef label(city, amount):\n    return f"{clean(city)}: ${amount}"\n\nprint(label("  london ", 290))', "London: $290") },
    { name: "Sort with a key", why: "Give sorted() a function that says what to sort by.", s: s('orders = [{"city": "Tokyo", "amount": 60}, {"city": "London", "amount": 160}]\nbiggest = sorted(orders, key=lambda o: o["amount"], reverse=True)\nprint(biggest[0]["city"])', "London") },
  ],
  challenge: { solution: "def average(values):\n    return sum(values) / len(values)\n\nprint(average([120, 80, 70]))", output: "90.0", text: "write a function average(values) and print average([120, 80, 70]). (Answer: 90.0.)" },
  claims: [
    ["def f():\n    print(\"hi\")\nx = f()\nprint(x)", "hi\nNone"],
    ["def add(a, b=2):\n    return a + b\nprint(add(1), add(1, 5))", "3 6"],
    ["total = 10\ndef f():\n    total = 99\n    return total\nprint(f(), total)", "99 10"],
  ],
};

// ---------- Reading CSV & JSON ----------
export const files: Topic = {
  main: s(
    'import csv\n\nwith open("/data/orders.csv") as f:\n    rows = list(csv.DictReader(f))\n\nprint(len(rows))\nprint(rows[0])\ntotal = sum(int(r["amount"]) for r in rows)\nprint(total)',
    "8\n{'order_id': '1', 'city': 'New York', 'product': 'Coffee', 'amount': '120'}\n670",
  ),
  whys: [
    "csv is a built-in module for reading and writing CSV files.",
    "",
    "Open the file. with closes it again automatically when the block ends.",
    "DictReader turns each line into a dictionary, using the header row as the keys.",
    "",
    "8 rows: the header line isn't counted.",
    "Every value is text, even the numbers: '120', not 120.",
    "So convert with int() before adding up.",
    "The total of all orders.",
  ],
  patterns: [
    { name: "Read JSON", why: "json.load turns a JSON file into lists and dictionaries.", s: s('import json\n\nwith open("/data/cities.json") as f:\n    cities = json.load(f)\nprint(len(cities))\nprint(cities[1]["city"], cities[1]["country"])', "4\nLondon UK") },
    { name: "Filter rows", why: "A loop with an if: only London's orders.", s: s('import csv\n\nwith open("/data/orders.csv") as f:\n    london = [r for r in csv.DictReader(f) if r["city"] == "London"]\nprint([r["amount"] for r in london])', "['80', '160', '50']") },
    { name: "Write CSV", why: "csv.writer writes rows; then we read the file back.", s: s('import csv\n\nwith open("/tmp/summary.csv", "w", newline="") as f:\n    w = csv.writer(f)\n    w.writerow(["city", "total"])\n    w.writerow(["London", 290])\nprint(open("/tmp/summary.csv").read().strip())', "city,total\nLondon,290") },
    { name: "Dict → JSON text", why: "json.dumps turns Python data into JSON text, for saving or sending to an API.", s: s('import json\nsummary = {"city": "London", "total": 290, "open": True}\nprint(json.dumps(summary))', '{"city": "London", "total": 290, "open": true}') },
  ],
  challenge: { solution: 'import csv\n\nwith open("/data/orders.csv") as f:\n    rows = list(csv.DictReader(f))\nprint(sum(int(r["amount"]) for r in rows if r["city"] == "London"))', output: "290", text: "using /data/orders.csv, print London's total sales. (Answer: 290.)" },
  claims: [
    ['import json\nprint(json.loads(\'{"a": [1, 2]}\')["a"][1])', "2"],
    ['import json\nprint(json.dumps(None), json.dumps(False))', "null false"],
  ],
};

// ---------- Handling errors ----------
export const errors: Topic = {
  main: s(
    'values = ["120", "80", "n/a", "60"]\ntotal = 0\nfor v in values:\n    try:\n        total += int(v)\n    except ValueError:\n        print(f"Skipped bad value: {v}")\nprint(total)',
    "Skipped bad value: n/a\n260",
  ),
  whys: [
    "Data from a file: one value can't be turned into a number.",
    "Start the total at 0.",
    "Look at each value.",
    "try: attempt something that might fail.",
    "int(\"n/a\") would crash the program…",
    "…but except catches that exact kind of error (ValueError) instead.",
    "And we report it, then carry on with the next value.",
    "The program finishes: 120 + 80 + 60 = 260.",
  ],
  patterns: [
    { name: "else & finally", why: "else runs if nothing failed; finally runs no matter what.", s: s('def divide(a, b):\n    try:\n        result = a / b\n    except ZeroDivisionError:\n        return "can\'t divide by zero"\n    else:\n        return result\n    finally:\n        print("checked", a, b)\n\nprint(divide(10, 2))\nprint(divide(10, 0))', "checked 10 2\n5.0\nchecked 10 0\ncan't divide by zero") },
    { name: "Raise your own", why: "raise stops the program with a clear message when data is wrong.", s: s('def check_amount(x):\n    if x < 0:\n        raise ValueError(f"Amount can\'t be negative: {x}")\n    return x\n\ntry:\n    check_amount(-5)\nexcept ValueError as e:\n    print("Problem:", e)', "Problem: Amount can't be negative: -5") },
    { name: "Several kinds", why: "Catch different errors differently.", s: s('order = {"amount": "abc"}\nfor key in ["amount", "city"]:\n    try:\n        print(int(order[key]))\n    except KeyError:\n        print(f"Missing column: {key}")\n    except ValueError:\n        print(f"Not a number: {order[key]}")', "Not a number: abc\nMissing column: city") },
  ],
  challenge: { solution: "def safe_divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None\n\nprint(safe_divide(10, 0))", output: "None", text: "write safe_divide(a, b) that returns None instead of crashing when b is 0, then print safe_divide(10, 0)." },
  claims: [
    ['try:\n    [1, 2][5]\nexcept IndexError:\n    print("caught")', "caught"],
  ],
};

// ---------- Modules & packages ----------
export const modules: Topic = {
  main: s(
    'import math\nimport statistics\nfrom datetime import date\n\namounts = [120, 80, 60, 90, 160, 40, 70, 50]\nprint(statistics.mean(amounts), statistics.median(amounts))\nprint(math.sqrt(144))\nprint(date(2026, 11, 27).strftime("%A"))',
    "83.75 75.0\n12.0\nFriday",
  ),
  whys: [
    "math: square roots, rounding up and down, pi…",
    "statistics: mean, median, standard deviation.",
    "From the datetime module, bring in just date.",
    "",
    "Maya's 8 orders.",
    "Mean and median in one line each, no formulas needed.",
    "The square root of 144.",
    "strftime formats a date; %A means the day's name.",
  ],
  patterns: [
    { name: "Counter", why: "collections.Counter counts how often each value appears.", s: s('from collections import Counter\ncities = ["New York", "London", "Tokyo", "New York", "London", "Tokyo", "New York", "London"]\nprint(Counter(cities).most_common(2))', "[('New York', 3), ('London', 3)]") },
    { name: "Dates", why: "timedelta adds days; subtracting dates gives the gap.", s: s('from datetime import date, timedelta\nopened = date(2026, 11, 1)\nprint(opened + timedelta(days=30))\nprint((date(2026, 12, 25) - opened).days)', "2026-12-01\n54") },
    { name: "Random, repeatable", why: "random.seed makes \"random\" results the same every run. Essential for experiments.", s: s("import random\nrandom.seed(42)\na = [random.randint(1, 6) for _ in range(5)]\nrandom.seed(42)\nb = [random.randint(1, 6) for _ in range(5)]\nprint(a == b)", "True") },
    { name: "Standard deviation", why: "statistics.stdev uses n − 1, like Excel's STDEV.S and pandas.", s: s("import statistics\ncups = [42, 38, 51, 45, 40, 70, 64]\nprint(round(statistics.stdev(cups), 1), round(statistics.pstdev(cups), 1))", "12.4 11.5") },
  ],
  challenge: { solution: "import statistics\nprint(statistics.median([42, 38, 51, 45, 40, 70, 64]))", output: "45", text: "print the median of London's week, [42, 38, 51, 45, 40, 70, 64], using the statistics module. (Answer: 45.)" },
  claims: [
    ["import math\nprint(math.ceil(4.1), math.floor(4.9))", "5 4"],
  ],
};

// ---------- Calling APIs ----------
export const apis: Topic = {
  main: s(
    'import json\n\n# A saved response from a weather API\nwith open("/data/weather.json") as f:\n    data = json.load(f)\n\nprint(data["city"])\nfor day in data["daily"]:\n    print(day["date"], day["max_c"], "°C")',
    "London\n2026-11-27 11 °C\n2026-11-28 9 °C\n2026-11-29 12 °C",
  ),
  whys: [
    "APIs almost always answer in JSON, so we need the json module.",
    "",
    "In real code this would be requests.get(url).json(). Here we read a saved copy, so it works offline.",
    "Open the saved response…",
    "…and turn the JSON into Python dictionaries and lists.",
    "",
    "The top level is a dictionary: look up its city.",
    "daily is a list: loop over it.",
    "Each day is a dictionary with a date and a maximum temperature.",
  ],
  patterns: [
    { name: "Build the URL", why: "Query parameters go after ?; urlencode writes them safely.", s: s('from urllib.parse import urlencode\nbase = "https://api.example.com/forecast"\nparams = {"city": "New York", "days": 3}\nprint(base + "?" + urlencode(params))', "https://api.example.com/forecast?city=New+York&days=3") },
    { name: "Dig into JSON", why: "Chain keys and positions to reach nested values.", s: s('import json\ndata = json.load(open("/data/weather.json"))\nprint(data["daily"][2]["rain_mm"])\nprint(sum(d["rain_mm"] for d in data["daily"]))', "6.1\n8.6") },
    { name: "Check the status", why: "Always check the response before using it. 200 means OK.", s: s('def handle(status, body):\n    if status == 200:\n        return body\n    elif status == 429:\n        return "Too many requests: wait and retry"\n    else:\n        return f"Failed with status {status}"\n\nprint(handle(200, "ok"))\nprint(handle(429, ""))\nprint(handle(404, ""))', "ok\nToo many requests: wait and retry\nFailed with status 404") },
  ],
  challenge: { solution: 'import json\ndata = json.load(open("/data/weather.json"))\nprint(max(d["max_c"] for d in data["daily"]))', output: "12", text: "print the warmest maximum temperature in the saved forecast. (Answer: 12.)" },
  claims: [],
};

// ---------- Classes ----------
export const classes: Topic = {
  main: s(
    'class Shop:\n    def __init__(self, city, cups_per_day):\n        self.city = city\n        self.cups_per_day = cups_per_day\n\n    def weekly_cups(self):\n        return self.cups_per_day * 7\n\nlondon = Shop("London", 50)\ntokyo = Shop("Tokyo", 45)\nprint(london.city, london.weekly_cups())\nprint(tokyo.city, tokyo.weekly_cups())',
    "London 350\nTokyo 315",
  ),
  whys: [
    "class defines a new kind of object: a blueprint called Shop.",
    "__init__ runs when you create a Shop. self means \"this particular shop\".",
    "Store the city on this shop.",
    "Store its daily cups too.",
    "",
    "A method: a function that belongs to every Shop.",
    "It uses this shop's own data.",
    "",
    "Create one Shop from the blueprint…",
    "…and another. Each keeps its own data.",
    "Use the data and the method of the London shop.",
    "Same method, different shop, different answer.",
  ],
  patterns: [
    { name: "Change state", why: "Methods can update the object's own data.", s: s('class Shop:\n    def __init__(self, city):\n        self.city = city\n        self.sales = []\n\n    def sell(self, amount):\n        self.sales.append(amount)\n\n    def total(self):\n        return sum(self.sales)\n\nshop = Shop("London")\nshop.sell(80)\nshop.sell(160)\nprint(shop.total(), len(shop.sales))', "240 2") },
    { name: "Dataclass", why: "@dataclass writes __init__ (and a readable print) for you. Common in modern code.", s: s('from dataclasses import dataclass\n\n@dataclass\nclass Order:\n    city: str\n    amount: int\n\no = Order("Tokyo", 60)\nprint(o)\nprint(o.amount * 2)', "Order(city='Tokyo', amount=60)\n120") },
    { name: "A list of objects", why: "Objects work with everything you know: lists, loops, sorted().", s: s('from dataclasses import dataclass\n\n@dataclass\nclass Order:\n    city: str\n    amount: int\n\norders = [Order("London", 80), Order("Tokyo", 60), Order("London", 160)]\nbig = [o for o in orders if o.amount > 70]\nprint(len(big), max(orders, key=lambda o: o.amount).city)', "2 London") },
  ],
  challenge: { solution: 'class Shop:\n    def __init__(self, city, cups_per_day):\n        self.city = city\n        self.cups_per_day = cups_per_day\n\n    def weekly_cups(self):\n        return self.cups_per_day * 7\n\nprint(Shop("Paris", 40).weekly_cups())', output: "280", text: "create a Shop for Paris selling 40 cups a day and print its weekly cups. (Answer: 280.)" },
  claims: [
    ['class A:\n    pass\na = A()\nprint(isinstance(a, A))', "True"],
  ],
};

export const ALL_TOPICS: Record<string, Topic> = { lists, ifElse, loops, functions, files, errors, modules, apis, classes };
