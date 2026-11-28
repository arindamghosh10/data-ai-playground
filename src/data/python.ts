/**
 * Python examples used in the Python track. Each has the exact output the lesson shows;
 * tests/unit/python-facts.test.ts runs every one with real Python (Pyodide) and compares.
 */
export interface Snippet { code: string; output: string }

// ---------- Setup & notebooks ----------
export const hello: Snippet = {
  code: 'print("Hello, data!")\nprint(2 + 3)\nprint(670 / 8)',
  output: "Hello, data!\n5\n83.75",
};
export const calculator: Snippet = {
  code: "# Maya's coffee sales\nprint(120 + 80 + 60)   # add\nprint(160 - 40)        # subtract\nprint(3 * 4.5)         # multiply\nprint(670 / 8)         # divide\nprint(2 ** 10)         # power",
  output: "260\n120\n13.5\n83.75\n1024",
};
export const setupChallenge = { solution: "print(120 + 80 + 60 + 90 + 160 + 40 + 70 + 50)", output: "670" };

// ---------- Variables & types ----------
export const variables: Snippet = {
  code: 'city = "London"\ncups = 42\nprice = 3.5\nis_open = True\n\nrevenue = cups * price\nprint(city, revenue)\nprint(type(cups), type(price))\nprint(type(city), type(is_open))',
  output: "London 147.0\n<class 'int'> <class 'float'>\n<class 'str'> <class 'bool'>",
};
export const varPatterns: { name: string; why: string; s: Snippet }[] = [
  { name: "Update a value", why: "A variable can change. The new value replaces the old one.", s: { code: "cups = 42\ncups = cups + 8\nprint(cups)", output: "50" } },
  { name: "Text to number", why: "Data from files often arrives as text. int() and float() convert it.", s: { code: 'amount = "120"\nprint(int(amount) + 1)\nprint(float("3.5") * 2)', output: "121\n7.0" } },
  { name: "Whole division", why: "// gives the whole part, % gives what's left over.", s: { code: "print(670 // 8)\nprint(670 % 8)", output: "83\n6" } },
  { name: "Rounding", why: "round(x, digits) rounds for display.", s: { code: "average = 670 / 8\nprint(round(average, 1))\nprint(round(average))", output: "83.8\n84" } },
];
export const varChallenge = { solution: "cups = 42\nprice = 4\nprint(cups * price)", output: "168" };
export const floatSurprise: Snippet = { code: "print(0.1 + 0.2)", output: "0.30000000000000004" };

// ---------- Strings ----------
export const strings: Snippet = {
  code: 'city = "new york"\nprint(city.title())\nprint(len(city))\nprint(city[0], city[-1])\n\ntotal = 280\nprint(f"{city.title()} sold ${total}")',
  output: "New York\n8\nn k\nNew York sold $280",
};
export const strPatterns: { name: string; why: string; s: Snippet }[] = [
  { name: "Clean up", why: "strip() removes spaces and line breaks around text. Messy data is full of them.", s: { code: 'raw = "  London \\n"\nprint(raw.strip())\nprint(raw.strip().upper())', output: "London\nLONDON" } },
  { name: "Split a line", why: "split() cuts text into a list. This is how a CSV line becomes columns.", s: { code: 'line = "1,New York,Coffee,120"\nparts = line.split(",")\nprint(parts)\nprint(parts[1])', output: "['1', 'New York', 'Coffee', '120']\nNew York" } },
  { name: "Slice", why: "text[start:end] takes part of a string. Here: the year from a date.", s: { code: 'date = "2026-11-27"\nprint(date[:4])\nprint(date[5:7])', output: "2026\n11" } },
  { name: "Search", why: "in checks if text contains other text. replace() swaps parts.", s: { code: 'item = "Iced Coffee"\nprint("Coffee" in item)\nprint(item.replace("Iced ", ""))', output: "True\nCoffee" } },
];
export const strChallenge = { solution: 'name = "tokyo"\nprint(f"Welcome to {name.title()}!")', output: "Welcome to Tokyo!" };
