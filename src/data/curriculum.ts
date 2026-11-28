/**
 * The full course map. Every track and topic is listed here from day one.
 * A topic becomes "ready" (clickable) as soon as a matching MDX file exists at
 * src/content/topics/<track id>/<topic slug>.mdx. Everything else shows "Coming soon".
 */

export interface TopicRef {
  slug: string;
  title: string;
}

export interface Track {
  id: string;
  name: string;
  desc: string;
  /** true = part of the main road everyone follows; false = optional branch. */
  main: boolean;
  topics: TopicRef[];
}

const t = (title: string, slug?: string): TopicRef => ({
  title,
  slug:
    slug ??
    title
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
});

export const tracks: Track[] = [
  {
    id: "basics", name: "Data basics", desc: "What data is and how to read it", main: true,
    topics: [t("What is data?"), t("Rows, columns & tables"), t("Types of data"), t("Asking good questions"), t("Averages & the median"), t("Spread & outliers"), t("Probability by playing")],
  },
  {
    id: "sheets", name: "Spreadsheets", desc: "Excel and Google Sheets for data", main: true,
    topics: [t("Formulas"), t("Sorting & filtering"), t("Pivot tables"), t("Lookups (XLOOKUP)", "lookups"), t("Charts in sheets")],
  },
  {
    id: "python", name: "Python for data", desc: "The language of data and AI", main: true,
    topics: [t("Setup & notebooks"), t("Variables & types"), t("Strings"), t("Lists & dictionaries"), t("If / else", "if-else"), t("Loops"), t("Functions"), t("Reading CSV & JSON"), t("Handling errors"), t("Modules & packages"), t("Calling APIs"), t("Classes (basics)", "classes")],
  },
  {
    id: "sql", name: "SQL", desc: "Ask questions of tables", main: true,
    topics: [t("SELECT", "select"), t("WHERE", "where"), t("ORDER BY & LIMIT", "order-by"), t("GROUP BY", "group-by"), t("HAVING", "having"), t("JOINs", "joins"), t("NULLs", "nulls"), t("CASE WHEN", "case-when"), t("Dates & times"), t("Subqueries"), t("CTEs (WITH)", "ctes"), t("Window functions"), t("Creating tables"), t("Indexes & speed")],
  },
  {
    id: "pandas", name: "pandas & NumPy", desc: "Tables and numbers inside Python", main: true,
    topics: [t("NumPy arrays"), t("DataFrames"), t("Selecting & filtering"), t("Cleaning messy data"), t("Missing values"), t("groupby", "groupby"), t("Merging tables"), t("Reshaping (pivot, melt)", "reshaping"), t("Dates & time series")],
  },
  {
    id: "charts", name: "Charts & storytelling", desc: "Show data honestly", main: true,
    topics: [t("Choosing a chart"), t("matplotlib"), t("seaborn"), t("Plotly"), t("Honest vs misleading charts"), t("Dashboards (Power BI, Tableau)", "dashboards"), t("Telling a story with data")],
  },
  {
    id: "stats", name: "Statistics", desc: "Trust your numbers", main: true,
    topics: [t("Distributions"), t("The normal curve"), t("Sampling"), t("Confidence intervals"), t("Correlation vs causation"), t("Hypothesis tests"), t("A/B tests")],
  },
  {
    id: "math", name: "Math for ML", desc: "Just enough, shown visually", main: true,
    topics: [t("Vectors"), t("Matrices"), t("Slopes & derivatives"), t("Gradients"), t("Probability for ML")],
  },
  {
    id: "ml", name: "Machine learning", desc: "Teach computers from data", main: true,
    topics: [t("What is ML?", "what-is-ml"), t("Linear regression"), t("Logistic regression"), t("Decision trees"), t("Random forests & boosting"), t("Clustering (k-means)", "clustering"), t("Overfitting"), t("Train / test split", "train-test-split"), t("Cross-validation"), t("Evaluation metrics"), t("Feature engineering"), t("scikit-learn pipelines")],
  },
  {
    id: "dl", name: "Deep learning", desc: "Neural networks", main: true,
    topics: [t("The neuron"), t("Layers"), t("Activation functions"), t("Gradient descent"), t("Backpropagation"), t("Training loop (PyTorch)", "training-loop"), t("Embeddings"), t("Images with CNNs", "cnns"), t("Transformers")],
  },
  {
    id: "llm", name: "LLMs & GenAI", desc: "How ChatGPT-style models work", main: true,
    topics: [t("Tokens"), t("Attention"), t("How LLMs are trained"), t("Prompting"), t("Calling an LLM API"), t("Structured outputs"), t("Embeddings & vector search"), t("RAG", "rag"), t("Fine-tuning vs RAG"), t("Evaluating LLMs"), t("Cost & speed"), t("Safety & guardrails")],
  },
  {
    id: "agents", name: "AI agents", desc: "AI that uses tools and acts", main: true,
    topics: [t("What is an agent?", "what-is-an-agent"), t("Tool use"), t("MCP", "mcp"), t("Memory"), t("Planning"), t("Multi-agent systems"), t("Evaluating agents"), t("Build your own agent")],
  },
  {
    id: "spark", name: "PySpark & big data", desc: "When data doesn't fit on one laptop", main: false,
    topics: [t("Why Spark?", "why-spark"), t("Spark DataFrames"), t("Transformations & actions"), t("Joins at scale"), t("Partitions & performance"), t("Spark SQL"), t("Writing to a lakehouse")],
  },
  {
    id: "de", name: "Data engineering", desc: "Pipelines that run every day", main: false,
    topics: [t("What is a pipeline?", "what-is-a-pipeline"), t("ETL vs ELT"), t("Data modeling"), t("Warehouses & lakehouses"), t("Scheduling with Airflow"), t("dbt", "dbt"), t("Streaming with Kafka"), t("Data quality")],
  },
  {
    id: "cloud", name: "Cloud & tools", desc: "What every data person uses", main: false,
    topics: [t("Command line"), t("Git & GitHub"), t("Docker"), t("Cloud basics (AWS, Azure, GCP)", "cloud-basics"), t("Cloud storage"), t("Serverless")],
  },
  {
    id: "mlops", name: "MLOps & LLMOps", desc: "Put models into production", main: false,
    topics: [t("Experiment tracking"), t("Model serving (APIs)", "model-serving"), t("Monitoring & drift"), t("CI/CD for ML", "ci-cd-for-ml"), t("LLM observability")],
  },
  {
    id: "special", name: "Specializations", desc: "Popular AI areas", main: false,
    topics: [t("NLP", "nlp"), t("Computer vision"), t("Time-series forecasting"), t("Recommender systems"), t("Speech & audio")],
  },
  {
    id: "ethics", name: "Responsible AI", desc: "Build AI people can trust", main: false,
    topics: [t("Bias & fairness"), t("Privacy & data laws (GDPR)", "privacy-and-data-laws"), t("Explainability"), t("AI regulation basics")],
  },
  {
    id: "projects", name: "Projects", desc: "Build things to show employers", main: false,
    topics: [t("Sales dashboard"), t("Job-post pipeline"), t("House price predictor"), t("Customer churn model"), t("Chat with your documents (RAG)", "rag-chatbot"), t("Your own AI agent")],
  },
  {
    id: "career", name: "Career", desc: "Get hired, anywhere in the world", main: false,
    topics: [t("Data & AI roles explained"), t("Building a portfolio"), t("Resume & LinkedIn"), t("SQL interview questions"), t("Python interview questions"), t("ML & AI interview questions"), t("Remote & freelance work")],
  },
];

export interface Goal {
  id: string;
  name: string;
  /** Track ids this goal needs. null = everything. */
  tracks: string[] | null;
}

export const goals: Goal[] = [
  { id: "all", name: "All the way to AI", tracks: null },
  { id: "analyst", name: "Data Analyst", tracks: ["basics", "sheets", "python", "sql", "pandas", "charts", "stats", "projects", "career"] },
  { id: "engineer", name: "Data Engineer", tracks: ["basics", "python", "sql", "pandas", "spark", "de", "cloud", "projects", "career"] },
  { id: "scientist", name: "Data Scientist", tracks: ["basics", "python", "sql", "pandas", "charts", "stats", "math", "ml", "special", "projects", "career"] },
  { id: "ml", name: "ML Engineer", tracks: ["basics", "python", "sql", "pandas", "stats", "math", "ml", "dl", "mlops", "cloud", "projects", "career"] },
  { id: "ai", name: "AI Engineer", tracks: ["basics", "python", "sql", "pandas", "ml", "llm", "agents", "mlops", "cloud", "ethics", "projects", "career"] },
];
