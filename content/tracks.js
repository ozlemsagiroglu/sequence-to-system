/* Sequence to System: track and path definitions.
   Topic files call S2S.topic({...}); see README for the content format. */
window.S2S = {
  tracks: [
    { id: "core", title: "Core tools", topics: ["terminal", "python", "git", "env"] },
    { id: "softeng", title: "Software practice", topics: ["testing", "cicd"] },
    { id: "pipelines", title: "Pipelines & compute", topics: ["nextflow", "containers", "hpc"] },
    { id: "analysis", title: "Data analysis", topics: ["pandas", "sql", "viz", "stats"] },
    { id: "ml", title: "Machine learning", topics: ["ml-basics"] },
    { id: "engineering", title: "Data engineering", topics: ["etl", "model", "cloud", "ai-data"] },
    { id: "agents", title: "AI agents", topics: ["llm-api", "rag", "sdk", "eval"] },
    { id: "career", title: "Career", topics: ["portfolio", "position"] }
  ],
  paths: [
    { id: "pipeline", title: "Bioinformatics pipeline engineer",
      text: "Reproducible pipelines that run on a laptop, a cluster or the cloud. The closest step from where you are now.",
      topics: ["terminal", "python", "git", "env", "nextflow", "containers", "hpc", "testing", "cicd", "portfolio"] },
    { id: "analyst", title: "Data analyst",
      text: "Clean data, query it, test claims and explain the result with clear charts.",
      topics: ["python", "pandas", "sql", "stats", "viz", "ml-basics", "git", "position"] },
    { id: "dataeng", title: "Data engineer",
      text: "Move data reliably from sources into tested, modelled tables that others can trust.",
      topics: ["python", "sql", "git", "etl", "model", "cloud", "containers", "testing", "cicd", "ai-data"] },
    { id: "agents", title: "AI agent builder",
      text: "Prepare data for language models, then build, ground and evaluate agents that use tools.",
      topics: ["python", "git", "llm-api", "ai-data", "rag", "sdk", "eval", "testing"] }
  ],
  topics: {},
  topic: function (t) { this.topics[t.id] = t; }
};
