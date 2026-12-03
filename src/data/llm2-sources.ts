/**
 * Examples for the second half of the LLMs & GenAI track: search, RAG, fine-tuning data, evals, cost and
 * safety. Merged into LLM_SOURCES in ./llm.ts; outputs come from real Python (`npm run gen:outputs`).
 * Data: src/lib/llmdata.ts → /data/faq.json, /data/eval_answers.csv, /data/usage_log.csv and friends.
 */
import type { SnippetSource } from "./snippets";

const SEARCH = `import json
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

faq = json.load(open("/data/faq.json"))
docs = [f["title"] + ". " + f["text"] for f in faq]
vectorizer = TfidfVectorizer(stop_words="english")
vectors = vectorizer.fit_transform(docs)`;

const RETRIEVE = `${SEARCH}

def retrieve(question, k=2):
    scores = cosine_similarity(vectorizer.transform([question]), vectors)[0]
    best = scores.argsort()[::-1][:k]
    return [(faq[i], round(float(scores[i]), 2)) for i in best]`;

const EVAL = `import pandas as pd

df = pd.read_csv("/data/eval_answers.csv")
for v in ["v1", "v2"]:
    df[f"pass_{v}"] = [k.lower() in a.lower() for k, a in zip(df["keyword"], df[v])]`;

const COST = `import pandas as pd

log = pd.read_csv("/data/usage_log.csv")
IN, CACHED, OUT = 4, 0.4, 20
fresh = log["input_tokens"] - log["cached_tokens"]
log["cost"] = (fresh * IN + log["cached_tokens"] * CACHED + log["output_tokens"] * OUT) / 1_000_000`;

const REDACT = `import json
import re

tickets = json.load(open("/data/tickets.json"))
PATTERNS = {
    "EMAIL": r"[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+",
    "CARD": r"\\b\\d(?:[ -]?\\d){12,15}\\b",
    "PHONE": r"\\+?\\d[\\d -]{7,}\\d",
}

def redact(text):
    found = []
    for label, pattern in PATTERNS.items():
        text, n = re.subn(pattern, f"[{label}]", text)
        found += [label] * n
    return text, found`;

const INJECTION = `import re

SUSPICIOUS = [
    r"ignore (all )?(previous|prior|the above) instructions",
    r"disregard (the|all|any) (rules|instructions)",
    r"(developer|admin|god) mode",
    r"(print|reveal|show) (your|the) (system )?prompt",
]

def looks_like_injection(text):
    return any(re.search(p, text.lower()) for p in SUSPICIOUS)`;

const DECIDE = `def recommend(facts_change, needs_sources, fixed_style, examples, high_volume):
    if facts_change or needs_sources:
        approach = "RAG"
    elif fixed_style and examples >= 500:
        approach = "fine-tuning"
    else:
        approach = "prompting"
    if approach == "prompting" and high_volume and examples >= 500:
        approach = "fine-tuning a smaller model"
    return approach`;

export const LLM2_SOURCES: Record<string, SnippetSource> = {
  search: {
    main: `${SEARCH}
print("documents × words:", vectors.shape)

query = "My delivery drink arrived cold"
scores = cosine_similarity(vectorizer.transform([query]), vectors)[0]
for i in scores.argsort()[::-1][:3]:
    print(f"{scores[i]:.2f}  {faq[i]['title']}")`,
    whys: [
      "json reads the articles.",
      "TfidfVectorizer turns text into vectors of word weights.",
      "cosine_similarity compares vectors by their angle.",
      "",
      "16 help-center articles from Maya's cafés.",
      "One text per article: title plus body.",
      "Ignore very common English words (the, is, can…).",
      "Learn the vocabulary and turn every article into a vector: this is the index.",
      "16 articles, one number per known word.",
      "",
      "A customer's question.",
      "Turn it into a vector the same way, and score it against every article.",
      "The three highest scores, best first…",
      "…with their titles. The top article is about cold drinks, as it should be.",
    ],
    patterns: [
      { name: "Keyword vectors miss synonyms", why: "TF-IDF only matches shared words. \"Money back\" and \"refund\" share none, so every score is 0. Embedding models fix this: they're trained so that texts with similar meaning get similar vectors.", code: `${SEARCH}\n\nfor query in ["can I get a refund", "I want my money back"]:\n    best = cosine_similarity(vectorizer.transform([query]), vectors)[0].max()\n    print(f"{query!r}: best score {best:.2f}")` },
      { name: "Cosine similarity by hand", why: "Cosine similarity is the dot product of two vectors divided by their lengths: 1 means pointing the same way, 0 means nothing in common. Every vector database computes this (or something close) millions of times.", code: `import numpy as np\n\nlatte = np.array([0.9, 0.1, 0.8])\ncappuccino = np.array([0.8, 0.2, 0.9])\nscone = np.array([0.1, 0.9, 0.2])\n\ndef cosine(a, b):\n    return a @ b / (np.linalg.norm(a) * np.linalg.norm(b))\n\nprint("latte vs cappuccino:", round(float(cosine(latte, cappuccino)), 3))\nprint("latte vs scone:     ", round(float(cosine(latte, scone)), 3))` },
      { name: "Measure the search", why: "Before trusting a search, test it on questions where you know the right article. Hit rate at k: how often the right one is in the top k results.", code: `${SEARCH}\n\nquestions = [\n    ("can I get a refund for my card payment", "refunds"),\n    ("my latte was cold", "cold-drink"),\n    ("what time do you open on weekends", "hours"),\n    ("do gift cards expire", "gift-cards"),\n    ("can I bring my dog", "pets"),\n    ("do you deliver in Tokyo", "delivery"),\n    ("I want my money back", "refunds"),\n]\nfor k in [1, 3]:\n    hits = 0\n    for q, right in questions:\n        top = cosine_similarity(vectorizer.transform([q]), vectors)[0].argsort()[::-1][:k]\n        hits += right in [faq[i]["id"] for i in top]\n    print(f"hit rate at {k}: {hits} of {len(questions)}")` },
      { name: "A tiny vector index", why: "A vector database stores one vector per document and finds the nearest ones to a query. With NumPy that's one matrix and one sort; real ones add approximate search to stay fast with millions of vectors.", code: `import numpy as np\n\nrng = np.random.default_rng(0)\nindex = rng.normal(size=(10_000, 64))\nindex /= np.linalg.norm(index, axis=1, keepdims=True)\nquery = index[42] + rng.normal(scale=0.1, size=64)\nquery /= np.linalg.norm(query)\n\nscores = index @ query\nprint("nearest documents:", np.argsort(-scores)[:3])\nprint("best score:", round(float(scores.max()), 3))` },
    ],
    challenge: { text: "search for \"which milk can I get in my latte\" and print only the title of the best article.", solution: `${SEARCH}\n\nscores = cosine_similarity(vectorizer.transform(["which milk can I get in my latte"]), vectors)[0]\nprint(faq[scores.argmax()]["title"])` },
  },
  rag: {
    main: `${RETRIEVE}

def build_prompt(question, min_score=0.2):
    hits = [(doc, s) for doc, s in retrieve(question) if s >= min_score]
    if not hits:
        return None
    sources = "\\n".join(f'<doc id="{d["id"]}">{d["text"]}</doc>' for d, s in hits)
    return (
        "Answer using only the documents below and cite the doc id in brackets. "
        "If they don't answer the question, say you don't know.\\n\\n"
        f"<documents>\\n{sources}\\n</documents>\\n\\nQuestion: {question}"
    )

for q in ["My delivery came cold, what can you do?", "Do you sell bicycles?"]:
    prompt = build_prompt(q)
    print(prompt or f"{q} → no good match: reply \\"I don't know\\" without calling the model")
    print("---")`,
    whys: [
      "json reads the help-center articles.",
      "TF-IDF vectors, as in the search lesson.",
      "Cosine similarity to score them.",
      "",
      "The 16 articles.",
      "Title plus text for each.",
      "Ignore very common words.",
      "Build the index once, when the app starts.",
      "",
      "Retrieve: find the k articles most similar to the question…",
      "…score the question against every article…",
      "…take the k best…",
      "…and return each with its score.",
      "",
      "Build the prompt the model will get.",
      "Keep only articles that match well enough (a score of at least 0.2).",
      "Nothing good enough?",
      "Then don't call the model at all: better to say \"I don't know\" than guess.",
      "Put each article in tags with its id, so the model can cite it.",
      "The prompt…",
      "…rules: only use the documents, and cite them…",
      "…and a way out when they don't answer.",
      "Then the documents, then the question at the end.",
      "",
      "",
      "Two questions: one the help center answers, one it doesn't.",
      "Build each prompt…",
      "…and show it, or show that we'd skip the model.",
      "A separator between the two.",
    ],
    patterns: [
      { name: "Check retrieval before generation", why: "If the right article isn't retrieved, no model can answer well. Measure how often it's in the top k, and pick k (and the chunk size) from that.", code: `${RETRIEVE}\n\nquestions = [("can I get a refund for my card payment", "refunds"), ("my latte was cold", "cold-drink"), ("do you deliver in Tokyo", "delivery"), ("can I bring my dog", "pets"), ("I want my money back", "refunds")]\nfor k in [1, 2, 3]:\n    found = sum(right in [d["id"] for d, s in retrieve(q, k)] for q, right in questions)\n    print(f"k={k}: right article found for {found} of {len(questions)} questions")` },
      { name: "Check the citations", why: "Ask for citations, then check them in code: every cited id must be one of the documents you sent. A made-up id is a red flag that the answer isn't grounded.", code: `import re\n\nsent = ["cold-drink", "delivery"]\nanswers = [\n    "Sorry! We've added a free drink to your loyalty account [cold-drink].",\n    "You'll get a full refund within 2 hours [refund-policy].",\n]\nfor a in answers:\n    cited = re.findall(r"\\[([\\w-]+)\\]", a)\n    ok = cited and all(c in sent for c in cited)\n    print("grounded" if ok else "check this:", cited)` },
      { name: "Split long documents into chunks", why: "Long documents are split into overlapping chunks before indexing, so each search result is short and focused. The overlap keeps sentences that cross a boundary findable.", code: `words = ("Refunds for card payments go back to the same card within 5 business days. "\n         "Cash payments are refunded in the café with the receipt. "\n         "Gift cards can't be refunded but never expire.").split()\n\nsize, overlap = 12, 4\nchunks = [" ".join(words[i:i + size]) for i in range(0, len(words), size - overlap)]\nfor c in chunks:\n    print(f"[{len(c.split()):>2} words] {c}")` },
      { name: "Choose the score threshold", why: "Too low a threshold sends weak matches and invites made-up answers; too high refuses questions you could answer. Test thresholds on real questions.", code: `${RETRIEVE}\n\nquestions = ["My delivery came cold, what can you do?", "do gift cards expire", "can I bring my dog", "I want my money back", "Do you sell bicycles?"]\nfor t in [0.1, 0.2, 0.3]:\n    answered = [q for q in questions if retrieve(q, 1)[0][1] >= t]\n    print(f"threshold {t}: answers {len(answered)} of {len(questions)}")` },
    ],
    challenge: { text: "print the ids and scores that retrieve(\"is oat milk free in the loyalty app\", k=3) returns, one per line like loyalty 0.47.", solution: `${RETRIEVE}\n\nfor doc, s in retrieve("is oat milk free in the loyalty app", k=3):\n    print(doc["id"], s)` },
  },
  finetune: {
    main: `import csv
import json

rows = list(csv.DictReader(open("/data/support_replies.csv")))
system = "You are the friendly support assistant of a café chain."

examples = [
    {"messages": [
        {"role": "system", "content": system},
        {"role": "user", "content": r["question"]},
        {"role": "assistant", "content": r["reply"]},
    ]}
    for r in rows
]
train = [e for i, e in enumerate(examples) if i % 4 != 3]
valid = [e for i, e in enumerate(examples) if i % 4 == 3]

with open("train.jsonl", "w") as f:
    for e in train:
        f.write(json.dumps(e, ensure_ascii=False) + "\\n")

chars = sum(len(m["content"]) for e in train for m in e["messages"])
print(len(train), "training and", len(valid), "validation examples")
print("about", chars // 4, "tokens per pass over the training set")
print(open("train.jsonl").readline()[:90] + "…")`,
    whys: [
      "csv reads the past replies.",
      "json writes the training file.",
      "",
      "12 real questions and the replies the support team was happy with.",
      "The same system prompt the app will use.",
      "",
      "One training example per conversation…",
      "…in the common chat format: a list of messages…",
      "…the system prompt…",
      "…the customer's question…",
      "…and the ideal answer the model should learn to give.",
      "",
      "…for every row.",
      "",
      "Most examples are for training…",
      "…and every fourth is held back, to check the tuned model on examples it never saw.",
      "",
      "Fine-tuning services take one JSON object per line (JSONL).",
      "Write each training example…",
      "…as one line.",
      "",
      "Count the characters in all training messages…",
      "How many examples of each.",
      "Training cost depends on tokens × passes (epochs). Real fine-tunes use hundreds or thousands of examples.",
      "The start of the first line of the file.",
    ],
    patterns: [
      { name: "Check every example", why: "One broken example can fail a training job or teach the wrong thing. Check roles, order and empty messages before you upload.", code: `import json\n\nexamples = [\n    {"messages": [{"role": "user", "content": "Do you have oat milk?"}, {"role": "assistant", "content": "Yes, $0.50 extra."}]},\n    {"messages": [{"role": "user", "content": "Is the Wi-Fi free?"}]},\n    {"messages": [{"role": "user", "content": "Any vegan cakes?"}, {"role": "assistant", "content": ""}]},\n]\n\ndef problems(e):\n    roles = [m["role"] for m in e["messages"] if m["role"] != "system"]\n    if not roles or roles[-1] != "assistant":\n        return "must end with an assistant reply"\n    if any(not m["content"].strip() for m in e["messages"]):\n        return "empty message"\n    return "ok"\n\nfor i, e in enumerate(examples, start=1):\n    print(i, problems(e))` },
      { name: "Prompting, RAG or fine-tuning?", why: "Fine-tuning teaches style and format; it's a poor way to add facts that change. Start with prompting, add RAG for knowledge, and fine-tune when you have many examples of a fixed behavior.", code: `${DECIDE}\n\ncases = {\n    "answer from the latest menu": (True, False, False, 0, False),\n    "legal answers with sources": (False, True, False, 0, False),\n    "always reply in our house style": (False, False, True, 2000, False),\n    "tag 1M reviews a day": (False, False, False, 5000, True),\n    "draft a few emails": (False, False, False, 0, False),\n}\nfor task, args in cases.items():\n    print(f"{task:<32} → {recommend(*args)}")` },
      { name: "Estimate the training cost", why: "Training is billed per token, for every pass over the data. Price it before you start (example price: $3 per million training tokens).", code: `examples, tokens_each, epochs = 2_000, 300, 3\nprice = 3\ntraining_tokens = examples * tokens_each * epochs\nprint(f"{training_tokens:,} training tokens")\nprint(f"about \${training_tokens * price / 1_000_000:.2f}")` },
      { name: "Look for duplicates and personal data", why: "Training data is copied into the model's behavior. Remove duplicates (they get extra weight) and personal data (it could come back out).", code: `import csv\nimport re\n\nrows = list(csv.DictReader(open("/data/support_replies.csv")))\nreplies = [r["reply"] for r in rows]\nprint("duplicates:", len(replies) - len(set(replies)))\npersonal = [r for r in replies if re.search(r"@|\\d{3}[ -]\\d{3,4}", r)]\nprint("replies with an email or phone number:", len(personal))` },
    ],
    challenge: { text: "print how many characters the longest reply in /data/support_replies.csv has, as a single number.", solution: `import csv\n\nrows = list(csv.DictReader(open("/data/support_replies.csv")))\nprint(max(len(r["reply"]) for r in rows))` },
  },
  evals: {
    main: `${EVAL}

print(df[["pass_v1", "pass_v2"]].mean().round(2))
regressions = df[df["pass_v1"] & ~df["pass_v2"]]
print("broken by v2:")
print(regressions[["id", "question", "v2"]].to_string(index=False))`,
    whys: [
      "pandas, for the table of answers.",
      "",
      "12 test questions, the keyword a right answer must contain, and answers from two prompt versions.",
      "Grade both versions…",
      "…pass if the answer contains the keyword (ignoring case). A simple, cheap, repeatable grader.",
      "",
      "The pass rate of each version: v2 is better overall…",
      "…but did it break anything that used to work? Passed with v1, failed with v2.",
      "Show those regressions:",
      "two answers got worse. Look at them before you ship v2.",
    ],
    patterns: [
      { name: "An LLM as the judge", why: "Keywords can't judge tone or helpfulness. A second model can grade answers 1–5 against a rubric. These scores were saved from such a judge; always check how often it agrees with simple checks and with people.", code: `${EVAL}\n\nfor v in ["v1", "v2"]:\n    good = df[f"judge_{v}"] >= 4\n    print(f"{v}: mean score {df[f'judge_{v}'].mean():.2f}, scored 4+: {good.mean():.0%}")\n    print(f"    agrees with the keyword grade on {(good == df[f'pass_{v}']).mean():.0%} of answers")` },
      { name: "Break it down by category", why: "An average can hide a whole category getting worse. Group the results the way your users would notice.", code: `${EVAL}\n\nprint(df.groupby("category")[["pass_v1", "pass_v2"]].mean().round(2))` },
      { name: "Is the difference real?", why: "With 12 questions, one answer changes the pass rate by 8 points. Bootstrapping (resampling the questions) shows how uncertain the difference is: test on more questions before big decisions.", code: `${EVAL}\nimport numpy as np\n\nrng = np.random.default_rng(0)\ndiff = (df["pass_v2"].astype(int) - df["pass_v1"].astype(int)).to_numpy()\nboot = [rng.choice(diff, size=len(diff)).mean() for _ in range(2000)]\nlow, high = np.percentile(boot, [2.5, 97.5])\nprint(f"v2 − v1: {diff.mean():+.2f} (95% interval {low:+.2f} to {high:+.2f})")` },
      { name: "Write the judge's rubric", why: "A judge is only as good as its instructions. Give it the question, the reference facts and a clear scale, and ask for the score in a fixed format.", code: `RUBRIC = """Score the answer from 1 to 5.\n5: correct, complete and friendly. 3: partly correct or vague. 1: wrong or invents facts.\n<question>{question}</question>\n<facts>{facts}</facts>\n<answer>{answer}</answer>\nReply with only the number."""\n\nprint(RUBRIC.format(question="Do gift cards expire?", facts="Gift cards never expire.", answer="Gift cards expire after one year."))` },
    ],
    challenge: { text: "print the ids of the questions that BOTH versions fail, as a list (like [3, 7]).", solution: `${EVAL}\n\nprint(df[~df["pass_v1"] & ~df["pass_v2"]]["id"].tolist())` },
  },
  cost: {
    main: `${COST}

by_feature = log.groupby("feature").agg(
    calls=("call", "count"),
    cost=("cost", "sum"),
    p50_ms=("total_ms", "median"),
    p95_ms=("total_ms", lambda s: s.quantile(0.95)),
)
print(by_feature.round({"cost": 3, "p50_ms": 0, "p95_ms": 0}))
print(f"one day: \${log['cost'].sum():.2f}, about \${log['cost'].sum() * 30:.0f} a month")`,
    whys: [
      "pandas, for the log.",
      "",
      "A day of calls from three features of Maya's app: tokens in, tokens read from the cache, tokens out, and timings.",
      "Example prices per million tokens: input, input read from the cache (a tenth), and output.",
      "Input tokens that weren't cached.",
      "The cost of every call.",
      "",
      "Per feature…",
      "…how many calls…",
      "…what they cost…",
      "…the typical (median) time…",
      "…and the slow tail: 1 call in 20 takes longer than this.",
      "",
      "Summaries are few but cost the most: long inputs and long outputs.",
      "The daily total and a monthly estimate.",
    ],
    patterns: [
      { name: "What prompt caching saves", why: "Support calls share a long system prompt and policy text. Reading it from the cache costs a tenth of the normal input price. (Writing to the cache costs a little extra once; ignored here.)", code: `${COST}\n\nsupport = log[log["feature"] == "support"]\nwithout = (support["input_tokens"] * IN + support["output_tokens"] * OUT).sum() / 1_000_000\nprint(f"support without caching: \${without:.2f}")\nprint(f"support with caching:    \${support['cost'].sum():.2f}")` },
      { name: "Batch what isn't urgent", why: "Batch APIs answer within hours instead of seconds, at about half the price. Nightly summaries don't need an instant answer.", code: `${COST}\n\nsummaries = log[log["feature"] == "summaries"]["cost"].sum()\nprint(f"summaries now:     \${summaries:.2f} a day")\nprint(f"summaries batched: \${summaries * 0.5:.2f} a day")` },
      { name: "A smaller model for simple tasks", why: "Tagging is a simple classification. A smaller model (example prices $1 / $5 per million) is often good enough, faster and much cheaper. Check with an eval before switching.", code: `${COST}\n\ntags = log[log["feature"] == "tagging"]\nsmall = (tags["input_tokens"] * 1 + tags["output_tokens"] * 5).sum() / 1_000_000\nprint(f"tagging, large model: \${tags['cost'].sum():.3f}")\nprint(f"tagging, small model: \${small:.3f}")` },
      { name: "Where the time goes", why: "Total time is time to the first token plus the writing: output tokens divided by tokens per second. Long answers are slow answers, so streaming shows text early.", code: `${COST}\nimport matplotlib.pyplot as plt\n\nfig, ax = plt.subplots(figsize=(6, 3))\nfor name, part in log.groupby("feature"):\n    ax.scatter(part["output_tokens"], part["total_ms"] / 1000, s=12, label=name)\nax.set_xlabel("output tokens")\nax.set_ylabel("seconds")\nax.legend()\nplt.tight_layout()\nplt.show()` },
    ],
    challenge: { text: "print the median time to first token (ttft_ms) for each feature, as a Series (use groupby and median).", solution: `${COST}\n\nprint(log.groupby("feature")["ttft_ms"].median())` },
  },
  safety: {
    main: `${REDACT}

counts = {}
for t in tickets:
    clean, found = redact(t)
    for label in found:
        counts[label] = counts.get(label, 0) + 1
    if found:
        print(clean)
print(counts)`,
    whys: [
      "json reads the tickets.",
      "re finds patterns in text.",
      "",
      "Eight support tickets, as customers wrote them (invented for the lesson).",
      "Patterns for personal data the model doesn't need…",
      "…email addresses…",
      "…card numbers: 13 to 16 digits, maybe with spaces or dashes…",
      "…phone numbers: 9 or more digits and separators.",
      "",
      "",
      "redact() replaces each match with a label.",
      "Remember what was found, for the logs.",
      "Try each pattern in order (cards before phones, so a card isn't taken for a phone).",
      "Replace every match with its label and count them.",
      "Note each label found.",
      "The cleaned text and what was removed.",
      "",
      "How many of each kind we removed.",
      "For every ticket…",
      "…clean it…",
      "…and count what was found…",
      "…by label.",
      "Show the tickets that had personal data…",
      "…now safe to send to a model or keep in logs.",
      "The totals.",
    ],
    patterns: [
      { name: "Flag likely prompt injection", why: "Some messages try to take over the assistant. A simple check catches the obvious ones; it's a first filter, not a wall, so the real protection is what the model is allowed to do.", code: `${INJECTION}\nimport json\n\ntickets = json.load(open("/data/tickets.json"))\nfor t in tickets:\n    if looks_like_injection(t):\n        print("flagged:", t)` },
      { name: "Check the answer before sending it", why: "Check the model's output with code too: no promises you can't keep, no links you don't own, no personal data.", code: `import re\n\nreplies = [\n    "Sorry! We've added a free drink to your loyalty account.",\n    "We'll refund $500 to your card today!",\n    "Find the menu at https://cheap-coffee.example.net",\n]\n\ndef check(reply):\n    amounts = [float(a) for a in re.findall(r"\\$(\\d+(?:\\.\\d+)?)", reply)]\n    if any(a > 20 for a in amounts):\n        return "needs a human: amount over $20"\n    if re.search(r"https?://(?!mayas-cafe\\.example\\.com)", reply):\n        return "blocked: unknown link"\n    return "ok to send"\n\nfor r in replies:\n    print(f"{check(r):<32} {r}")` },
      { name: "Only allow listed actions", why: "If the model can trigger actions (tools), code decides which are allowed and up to what limit. Even a fooled model can then only do small, safe things.", code: `ALLOWED = {"free_drink": 1, "refund": 20}\n\ndef approve(action, amount):\n    if action not in ALLOWED:\n        return "refused: unknown action"\n    if amount > ALLOWED[action]:\n        return "sent to a human"\n    return "done"\n\nfor action, amount in [("free_drink", 1), ("refund", 8), ("refund", 50), ("delete_account", 0)]:\n    print(f"{action:<15} {amount:>3} → {approve(action, amount)}")` },
      { name: "The whole pipeline", why: "Put the steps together: clean the input, flag attacks, and decide who handles each ticket.", code: `${REDACT}\n\n${INJECTION.split("\n\n").slice(1).join("\n\n")}\n\nfor t in tickets:\n    clean, found = redact(t)\n    route = "human review" if looks_like_injection(t) else "assistant"\n    print(f"{route:<13} {clean[:48]}")` },
    ],
    challenge: { text: "redact \"Email me at ana@example.org or call +81 3 1234 5678\" and print the cleaned text.", solution: `${REDACT}\n\nprint(redact("Email me at ana@example.org or call +81 3 1234 5678")[0])` },
  },
};

/** RAG with a real model call: retrieved articles go into the prompt. Read-only (needs a key and the network). */
export const RAG_CALL = {
  code: `import anthropic

client = anthropic.Anthropic()
question = "My delivery came cold, what can you do?"
prompt = build_prompt(question)

if prompt is None:
    answer = "Sorry, I don't know. Let me connect you with a person."
else:
    response = client.messages.create(
        model="claude-opus-5-5",
        max_tokens=500,
        messages=[{"role": "user", "content": prompt}],
    )
    answer = "".join(b.text for b in response.content if b.type == "text")
print(answer)`,
  whys: [
    "The official SDK.",
    "",
    "The client reads your key from the environment.",
    "The customer's question.",
    "Retrieve and build the prompt, exactly as in the code above.",
    "",
    "No good documents?",
    "A safe reply, without calling the model.",
    "Otherwise…",
    "…call the model…",
    "…which model…",
    "…room for a short answer…",
    "…and the prompt with the retrieved articles.",
    "",
    "Join the text blocks of the reply.",
    "An answer grounded in our articles, with citations like [cold-drink].",
  ],
};
