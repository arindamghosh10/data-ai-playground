/** Turns a Python traceback into a short, beginner-friendly explanation. */
export interface PyError {
  type: string;
  message: string;
  line: number | null;
  hint: string;
}

const HINTS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^NameError: name '(\w+)' is not defined/, (m) => `Python doesn't know "${m[1]}". Check the spelling (capitals matter), make sure the variable is created before this line, and put text in quotes.`],
  [/^IndentationError: unexpected indent/, () => "This line is pushed right with spaces, but nothing above it asks for that. Remove the extra spaces at the start."],
  [/^IndentationError: expected an indented block/, () => "After a line ending in : (like if or for), the next line must be pushed right by 4 spaces."],
  [/^IndentationError/, () => "The spaces at the start of the lines don't line up. Use 4 spaces for each level."],
  [/^SyntaxError: unterminated string literal/, () => "A text value is missing its closing quote."],
  [/^SyntaxError: '\(' was never closed/, () => "A bracket ( is opened but never closed with )."],
  [/^SyntaxError: invalid syntax\. Perhaps you forgot a comma/, () => "Looks like a comma is missing between two values."],
  [/^SyntaxError: expected ':'/, () => "Lines that start a block (if, for, def…) must end with a colon :"],
  [/^SyntaxError/, () => "Python couldn't read this line. Look for a missing bracket, quote, comma or colon."],
  [/^TypeError: can only concatenate str \(not "(\w+)"\) to str/, (m) => `You tried to join text with ${/^[aeiou]/.test(m[1]) ? "an" : "a"} ${m[1]}. Turn the number into text first with str(…), or use an f-string: f"Total: {total}".`],
  [/^TypeError: unsupported operand type\(s\) for ([^:]+): '(\w+)' and '(\w+)'/, (m) => `"${m[1].trim()}" doesn't work between ${/^[aeiou]/.test(m[2]) ? "an" : "a"} ${m[2]} and ${/^[aeiou]/.test(m[3]) ? "an" : "a"} ${m[3]}. Check the types: is a number stored as text?`],
  [/^TypeError/, () => "A value has the wrong type for this operation. Check whether something is text when it should be a number (or the other way round)."],
  [/^ZeroDivisionError/, () => "You divided by zero."],
  [/^KeyError: (.+)/, (m) => `The dictionary has no key ${m[1]}. Check the spelling and capitals.`],
  [/^IndexError/, () => "You asked for a position that doesn't exist. Remember that counting starts at 0, so the last of 3 items is [2]."],
  [/^ValueError: invalid literal for int\(\)/, () => "int() can only turn text that looks like a whole number (like \"42\") into a number."],
  [/^ModuleNotFoundError: No module named '([\w.]+)'/, (m) => `The package "${m[1]}" isn't available here. Check the spelling.`],
  [/^AttributeError: '(\w+)' object has no attribute '(\w+)'/, (m) => `A ${m[1]} has no "${m[2]}". Check the spelling, or whether the value is the type you expect.`],
];

export function explainPythonError(raw: string): PyError {
  const lines = raw.trim().split("\n");
  // The last line is "Type: message". The line number comes from the last frame that ran the learner's code.
  const last = lines.filter((l) => /^\w+(Error|Exception|Warning)?(:|$)/.test(l.trim())).pop()?.trim() ?? lines[lines.length - 1].trim();
  const frames = [...raw.matchAll(/File "<exec>", line (\d+)/g)];
  const line = frames.length ? Number(frames[frames.length - 1][1]) : null;
  const [type, ...rest] = last.split(":");
  const hint = HINTS.find(([re]) => re.test(last));
  return { type: type.trim(), message: rest.join(":").trim(), line, hint: hint ? hint[1](last.match(hint[0])!) : "Read the last line of the error: it names the problem." };
}
