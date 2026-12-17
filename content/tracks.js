/* Sequence to System: track and path definitions.
   English lessons: content/<file>.js call S2S.topic({...}).
   Turkish lessons: content/tr/<file>.js call S2S.tr({...}) with the same structure
   (same number and order of goals, exercises, resources and checklist items). */
window.S2S = {
  tracks: [
    { id: "core", title: { en: "Core tools", tr: "Temel araçlar" }, topics: ["terminal", "python", "git", "env"] },
    { id: "softeng", title: { en: "Software practice", tr: "Yazılım pratikleri" }, topics: ["testing", "cicd"] },
    { id: "pipelines", title: { en: "Pipelines & compute", tr: "Pipeline ve hesaplama" }, topics: ["nextflow", "containers", "hpc"] },
    { id: "analysis", title: { en: "Data analysis", tr: "Veri analizi" }, topics: ["pandas", "sql", "viz", "stats"] },
    { id: "ml", title: { en: "Machine learning", tr: "Makine öğrenmesi" }, topics: ["ml-basics"] },
    { id: "engineering", title: { en: "Data engineering", tr: "Veri mühendisliği" }, topics: ["etl", "model", "cloud", "ai-data"] },
    { id: "agents", title: { en: "AI agents", tr: "AI ajanları" }, topics: ["llm-api", "rag", "sdk", "eval"] },
    { id: "aiwork", title: { en: "AI-native work", tr: "Yapay zekâ ile çalışma" }, topics: ["ai-coding", "skills"] },
    { id: "career", title: { en: "Career", tr: "Kariyer" }, topics: ["portfolio", "position"] }
  ],
  paths: [
    { id: "pipeline",
      title: { en: "Bioinformatics pipeline engineer", tr: "Biyoinformatik pipeline mühendisi" },
      text: { en: "Reproducible pipelines that run on a laptop, a cluster or the cloud. The closest step from where you are now.",
              tr: "Dizüstünde, kümede ya da bulutta çalışan tekrarlanabilir pipeline'lar. Şu anki konumuna en yakın adım." },
      topics: ["terminal", "git", "python", "env", "nextflow", "containers", "hpc", "testing", "cicd", "portfolio"] },
    { id: "analyst",
      title: { en: "Data analyst", tr: "Veri analisti" },
      text: { en: "Clean data, query it, test claims and explain the result with clear charts.",
              tr: "Veriyi temizle, sorgula, iddiaları test et ve sonucu açık grafiklerle anlat." },
      topics: ["terminal", "git", "python", "pandas", "sql", "stats", "viz", "ml-basics", "position"] },
    { id: "dataeng",
      title: { en: "Data engineer", tr: "Veri mühendisi" },
      text: { en: "Move data reliably from sources into tested, modelled tables that others can trust.",
              tr: "Veriyi kaynaklardan güvenilir, test edilmiş ve modellenmiş tablolara taşı." },
      topics: ["terminal", "git", "python", "sql", "etl", "model", "cloud", "containers", "testing", "cicd", "ai-data"] },
    { id: "agents",
      title: { en: "AI agent builder", tr: "AI ajan geliştirici" },
      text: { en: "Prepare data for language models, then build, ground and evaluate agents that use tools.",
              tr: "Veriyi dil modellerine hazırla; araç kullanan ajanlar kur, kaynaklara dayandır ve değerlendir." },
      topics: ["terminal", "git", "python", "llm-api", "ai-data", "rag", "sdk", "skills", "eval", "testing"] },
    { id: "future",
      title: { en: "Future-ready professional", tr: "Geleceğe hazır profesyonel" },
      text: { en: "Work alongside AI without losing your own skills: strong fundamentals, AI coding agents used with discipline, reusable AI skills you build and share, and a portfolio that shows it.",
              tr: "Kendi becerilerini kaybetmeden yapay zekâyla birlikte çalış: sağlam temeller, disiplinle kullanılan AI kodlama ajanları, kendi yazıp paylaştığın AI skill'leri ve bunları gösteren bir portfolyo." },
      topics: ["terminal", "git", "python", "ai-coding", "llm-api", "skills", "eval", "portfolio", "position"] }
  ],
  topics: {},
  trs: {},
  topic: function (t) { this.topics[t.id] = t; },
  tr: function (t) { this.trs[t.id] = t; }
};
