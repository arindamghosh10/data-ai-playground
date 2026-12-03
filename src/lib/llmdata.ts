/**
 * Data for the LLMs & GenAI track. The same text and records become files under /data/ for the Python examples
 * (see src/data/files.ts), so lessons, widgets and tests share one source.
 */

/** A small text collection from Maya's café chain: reviews, menu notes and support replies. Used to train the tokenizer and the tiny language model. */
export const CORPUS = [
  "the latte was hot and the cake was fresh.",
  "the oat latte is my favorite drink in london.",
  "i ordered a cold brew and a cookie.",
  "the cold brew was strong and smooth.",
  "the staff in tokyo were kind and fast.",
  "the coffee in new york was hot and strong.",
  "i love the oat milk and the fresh bread.",
  "the cookie was sweet and the coffee was bitter.",
  "my order was late but the staff were kind.",
  "the matcha latte was sweet and smooth.",
  "the café was busy but the coffee was fast.",
  "i ordered a hot chocolate and a croissant.",
  "the croissant was fresh and the latte was hot.",
  "the strawberry cake was sweet and fresh.",
  "the espresso was strong and bitter.",
  "we ordered two lattes and two cookies.",
  "the new menu has a strawberry latte.",
  "the staff were fast and the café was clean.",
  "i love the cold brew in tokyo.",
  "the coffee was cold so the staff made a new one.",
  "my latte was perfect and the music was nice.",
  "the oat milk costs $0.50 more.",
  "a small latte costs $3.50 and a large latte costs $4.50.",
  "the café opens at 7 and closes at 6.",
  "we ordered a large coffee and a small cookie.",
  "the cake was fresh but the coffee was cold.",
  "the staff in london were kind and the latte was hot.",
  "i ordered the strawberry cake and an espresso.",
  "the new café in new york is busy and clean.",
  "my favorite drink is the cold brew with oat milk.",
];
/** The corpus as one text file, one sentence per line. */
export const CORPUS_TEXT = CORPUS.join("\n") + "\n";

/**
 * A response saved in the exact shape a Messages API returns, so the API lesson's code can run offline.
 * The text was written for this lesson; no model was called.
 */
export const SAVED_RESPONSE = {
  id: "msg_example_01",
  type: "message",
  role: "assistant",
  model: "claude-opus-5-5",
  content: [{ type: "text", text: "Sorry your latte arrived cold! I've added a free drink to your loyalty account. Just show the app at any of our cafés." }],
  stop_reason: "end_turn",
  usage: { input_tokens: 412, output_tokens: 38 },
};

/** Raw text that models returned when asked for JSON about a customer review (written for the lesson, with the usual mistakes). */
export const RAW_OUTPUTS = [
  '{"city": "London", "drink": "latte", "sentiment": "positive", "rating": 5}',
  '```json\n{"city": "Tokyo", "drink": "cold brew", "sentiment": "positive", "rating": 4}\n```',
  '{"city": "New York", "drink": "espresso", "sentiment": "negative"}',
  'Sure! Here is the JSON: {"city": "London", "drink": "cookie", "sentiment": "neutral", "rating": 3}',
  '{"city": "Tokyo", "drink": "matcha latte", "sentiment": "happy", "rating": 5}',
  '{"city": "London", "drink": "croissant", "sentiment": "positive", "rating": "4"}',
  "{'city': 'New York', 'drink': 'latte', 'sentiment': 'negative', 'rating': 2}",
  '{"city": "Tokyo", "drink": "hot chocolate", "sentiment": "positive", "rating": 4}',
];
