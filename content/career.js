S2S.topic({
id: "portfolio",
title: "Portfolio & GitHub profile",
blurb: "Turn what you learn into public, readable evidence: clean repositories, a profile that explains who you are, and a few projects people can run.",
tiers: {

beginner: String.raw`
@time 3–4 h
@goal Set up a GitHub profile README that says who you are and what you build
@goal Write a project README that lets a stranger run your code in five minutes
@goal Choose a license and keep secrets and private data out of public repos
@goal Pin your best repositories

## What a hiring person actually looks at
Most reviewers spend a minute or two on a profile. They open the profile page, read the pinned repositories' names and descriptions, click one, and read the top of its README. They rarely read code unless the README convinces them. So the order of effort is: **profile text → pinned repos → README → code quality**.

## Profile README
Create a public repository with exactly your username as its name; its §README.md§ appears on your profile.
~~~markdown
# Hi, I'm Ayşe

Bioinformatician moving towards data engineering. I build reproducible
pipelines (Nextflow, Docker, SLURM) and clean, tested Python for data work.

**Currently:** learning dbt and Airflow; building an RNA-seq QC pipeline.

**Selected projects**
- [mini-qc-nf](link) – Nextflow QC pipeline with nf-test tests and CI
- [variant-report](link) – Python package that summarises VCFs into tidy tables

**Contact:** LinkedIn · email
~~~
Keep it short. Badges, animated graphics and long tech-logo walls add noise.

## A README that works
¦ Section ¦ Answers
¦ title + one-sentence description ¦ what is this?
¦ example output (table, figure, screenshot) ¦ why should I care?
¦ quick start (copy-paste commands) ¦ how do I run it?
¦ inputs and outputs ¦ what does it need and produce?
¦ how it works (short) ¦ what are the steps / design?
¦ tests / CI badge ¦ can I trust it?
¦ license ¦ may I use it?

!> Never push patient data, unpublished lab data, credentials or §.env§ files. Use public datasets (SRA, nf-core test data, Kaggle, government open data) and a §.gitignore§. If a secret was pushed, revoke it immediately; deleting the commit is not enough.

## License and hygiene
- Add a license (MIT or Apache-2.0 are common for code) via GitHub's "Add file → Create new file → LICENSE" template.
- Write a one-line repository description and add topics (§nextflow§, §bioinformatics§, §data-engineering§).
- Archive or make private half-finished experiments; five strong repos beat forty weak ones.

@ex
Write the first five lines of a README for a script that counts reads per FASTQ file.
@hint
Title, one sentence, example output, one command.
@sol
~~~markdown
# fastq-counts
Counts reads and mean read length for every FASTQ file in a folder and writes a TSV.

    ./count_reads.sh data/raw > counts.tsv

| sample | reads | mean_length |
~~~

@ex
List three things in your current repositories that a reviewer could see as a red flag.
@hint
Data, secrets, empty READMEs, notebooks with errors, committed large files.
@sol
Example answer: a repository with only "Initial commit" and no README; a notebook whose last cells show errors; a committed §results/§ folder with 300 MB of BAM files. Fix: add READMEs, clear or re-run notebooks, remove data and add a §.gitignore§.

@ex
Write the profile one-liner you would use today, in under 25 words.
@hint
Current identity + direction + concrete tools.
@sol
"Bioinformatician building reproducible data pipelines in Nextflow and Python; moving into data engineering with SQL, dbt and cloud storage."

@project
Create your profile README, pin 2–4 repositories (start with your terminal and Nextflow projects from this site), give each a description, topics, license and a README following the table above. Ask a friend who does not know the project to run it from the README alone and note where they got stuck.

@res docs | Managing your profile README | https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-github-profile/customizing-your-profile/managing-your-profile-readme | Official instructions.
@res guide | Make a README | https://www.makeareadme.com/ | Short guide and template.
@res tool | Choose a license | https://choosealicense.com/ | Plain-language comparison of licenses.
@res docs | Pinning items to your profile | https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-github-profile/customizing-your-profile/pinning-items-to-your-profile | How to pin repositories.

@check My profile README states who I am, what I build and how to contact me
@check I pinned 2–4 repositories with descriptions and topics
@check Each pinned repo has a README with quick start and example output
@check Each pinned repo has a license and a .gitignore
@check No private data or secrets in any public repository
@check Someone else ran one of my projects from the README alone
`,

intermediate: String.raw`
@time 6–10 h
@goal Plan 3 flagship projects that match the job you want
@goal Make projects reproducible with environments, tests and CI
@goal Write a short case-study style write-up for each project
@goal Publish a simple personal site

## Pick projects by target role
¦ Target role ¦ Strong flagship project ¦ Shows
¦ pipeline / bioinformatics engineer ¦ nf-core-style pipeline with nf-test, containers, CI and a cluster config ¦ reproducibility, testing, scaling
¦ data analyst ¦ end-to-end analysis of an open dataset: SQL + pandas + clear charts + 1-page findings ¦ questions → insight, communication
¦ data engineer ¦ pipeline that loads an open API into a warehouse, models it with dbt, scheduled, with data tests ¦ ingestion, modelling, quality
¦ AI agent builder ¦ RAG or tool-using agent over a real document set, with an evaluation suite ¦ grounding, evaluation, engineering
A project that bridges biology and the new field (e.g. a dbt model of public GEO metadata, an agent that answers questions over nf-core docs) is memorable and plays to your background.

## Reproducibility signals
- An environment file (§pyproject.toml§ / §environment.yml§ / Dockerfile) with pinned versions.
- §make test§ or §pytest§ that runs in under a minute on tiny data.
- A green CI badge from GitHub Actions.
- Releases with version tags and a §CHANGELOG.md§.
- A §CITATION.cff§ file and, for research code, a Zenodo DOI from a GitHub release.

## Write the case study
Each flagship repo gets a short write-up (in the README or on your site):
1. **Problem**: one paragraph, in business or research terms.
2. **Data**: source, size, licence.
3. **Approach**: diagram or bullet steps; key design choices and why.
4. **Result**: a number, a chart, or a before/after ("runtime 9 h → 40 min on 48 samples").
5. **What I would do next**: shows judgement.

> Numbers make claims believable: samples processed, rows per day, test coverage, evaluation accuracy, cost per run.

## A simple site
GitHub Pages serves a repository as a website for free. A single page (about, 3 projects with images, links, CV PDF) is enough. Quarto, MkDocs or plain HTML all work; pick the one you will actually maintain.

!> Do not let a site become a project in itself. A plain page with strong projects beats a beautiful empty one.

@ex
Choose your three flagship projects for your main target role and write one sentence each describing the result you will show.
@hint
Use the table; end each sentence with a measurable result.
@sol
Example for data engineering: 1. "Daily ingestion of ENA run metadata into DuckDB/BigQuery with dbt models and 25 data tests." 2. "Nextflow QC pipeline with CI that cut a 48-sample QC from 9 h to 40 min." 3. "RAG assistant over nf-core docs, evaluated on 60 questions with 85% correct answers."

@ex
Rewrite this result line so it shows impact: "Made a pipeline for RNA-seq."
@hint
Who used it, how much data, what improved.
@sol
"Built a containerised Nextflow RNA-seq pipeline used by 4 lab members; processed 300 samples on SLURM with automatic retries, reducing manual reruns from weekly to none."

@ex
What files would you add to make a Python analysis repo citable and easy to install?
@hint
Packaging, citation, licence, version.
@sol
§pyproject.toml§ (dependencies, entry points), §LICENSE§, §CITATION.cff§, §CHANGELOG.md§, a tagged GitHub release archived on Zenodo for a DOI, and a §tests/§ folder run by CI.

@project
Finish one flagship project to "portfolio grade": pinned environment, tests, CI badge, release tag, case-study write-up with a result number and a figure. Publish a one-page site on GitHub Pages linking to it, your profile and your CV.

@res docs | GitHub Pages | https://pages.github.com/ | Free hosting for a personal site.
@res tool | Quarto websites | https://quarto.org/docs/websites/ | Build a site from Markdown and notebooks.
@res docs | Citation File Format | https://citation-file-format.github.io/ | Make your repository citable.
@res docs | Referencing and citing content (GitHub + Zenodo) | https://docs.github.com/en/repositories/archiving-a-github-repository/referencing-and-citing-content | Get a DOI for a GitHub release.
@res practice | TidyTuesday datasets | https://github.com/rfordatascience/tidytuesday | Weekly open datasets for analysis projects.

@check I chose three flagship projects that match my target role
@check Each flagship has pinned environment, tests and CI
@check Each flagship has a case-study write-up with a measurable result
@check I published a one-page personal site
@check My projects have versioned releases
`,

advanced: String.raw`
@time ongoing, 2 h/week
@goal Contribute to established open-source projects
@goal Share what you learn in public through posts or talks
@goal Keep the portfolio current with a light routine

## Contribute upstream
Merged contributions to known projects are strong evidence that you can work in a real codebase with review.
- **nf-core**: add or update a module in nf-core/modules, fix docs, or add your cluster to nf-core/configs. Join the nf-core Slack and follow the contribution guide; hackathons are a friendly start.
- **Data tools**: documentation fixes and small bugs in pandas, dbt packages, Polars or DuckDB. Look for "good first issue" labels.
- **AI tools**: examples, integrations or bug fixes in libraries you used for your agent project.
Workflow: read §CONTRIBUTING.md§ → comment on an issue to claim it → small pull request → respond to review quickly and politely.

## Learn in public
- One short post per finished project: the problem, one surprising thing you learned, a chart.
- A lightning talk at a lab meeting, local meetup, nf-core bytesize or a conference.
- A curated "notes" repository (commands, patterns, fixes) can itself be a useful portfolio item.

> Writing about a mistake and its fix is often more convincing than a polished success story.

## Maintenance routine (monthly, 30 minutes)
1. Update the profile "Currently" line.
2. Archive anything stale; re-pin the best work.
3. Check CI is still green and dependencies install.
4. Add the newest result to your CV and LinkedIn.

!> Activity graphs do not get people hired. Avoid empty daily commits; a few meaningful merged pull requests say much more.

@ex
Find two "good first issue" tickets in projects you use and write what you would need to learn to fix each.
@hint
Search GitHub: §label:"good first issue" is:open§ in the project's issues.
@sol
Example: nf-core/modules issue to add a module for a tool you use (need: module template, nf-test snapshot); a pandas documentation issue for an unclear parameter (need: docs build, numpydoc format).

@ex
Outline a 600-word blog post about one of your projects.
@hint
Hook, problem, approach, one chart, lesson, link.
@sol
1. Hook: "Our QC took 9 hours; now it takes 40 minutes." 2. Problem and constraints. 3. Approach in 3 steps with a diagram. 4. Chart of runtime before/after. 5. One lesson (e.g. caching with §-resume§). 6. Link to the repository and what you will try next.

@ex
Write the pull request description for a small documentation fix.
@hint
What, why, how tested, related issue.
@sol
"Fixes #1234. The docs said §--min_len§ defaults to 20; the code uses 15 (§main.nf§ line 42). Updated the parameter table and the schema description. Checked by building the docs locally and running §nf-core pipelines lint§."

@project
Get one pull request merged into an external open-source project and publish one write-up (blog post, talk or long README) about a flagship project. Add both to your profile and CV.

@res docs | nf-core contributing guide | https://nf-co.re/docs/contributing | Modules, pipelines, configs and hackathons.
@res guide | How to contribute to open source | https://opensource.guide/how-to-contribute/ | Finding projects and making a first contribution.
@res practice | Good first issues | https://goodfirstissue.dev/ | Curated beginner-friendly issues.
@res docs | GitHub flow | https://docs.github.com/en/get-started/using-github/github-flow | Branch, pull request, review, merge.

@check I had at least one pull request merged into an external project
@check I published a write-up or gave a talk about my work
@check I review and update my portfolio monthly
@check My profile shows recent, meaningful work rather than empty activity
`
}
});

S2S.topic({
id: "position",
title: "Positioning & job search",
blurb: "Translate bioinformatics experience into the language of data and AI roles, write a focused CV, and prepare for technical interviews and take-home tasks.",
tiers: {

beginner: String.raw`
@time 3–4 h
@goal Choose one or two target roles and read real job ads for them
@goal Translate your bioinformatics work into transferable skills
@goal Write CV bullet points that show actions and results

## Pick a target, then read 20 job ads
"Data" covers very different jobs. Decide which one or two you are aiming at, then collect 20 real ads and count the skills that appear repeatedly.
¦ Role ¦ Day to day ¦ Core skills usually asked for
¦ bioinformatics / pipeline engineer ¦ build and run genomics pipelines ¦ Python, Bash, Nextflow/Snakemake, containers, HPC/cloud
¦ data analyst ¦ answer business questions with data ¦ SQL, spreadsheets, Python or R, BI tools, statistics, communication
¦ data engineer ¦ build reliable data pipelines and warehouses ¦ SQL, Python, orchestration, dbt, cloud, data modelling
¦ analytics engineer ¦ model and test warehouse data ¦ SQL, dbt, testing, documentation
¦ ML / AI engineer (agents, LLM apps) ¦ build LLM features, RAG, agents ¦ Python, APIs, retrieval, evaluation, software engineering
Mark each skill as "have", "partly", "missing". The missing column becomes your study plan on this site.

## Translate your experience
Bioinformatics already involves most data-engineering ideas, under different names:
¦ What you did ¦ How data teams say it
¦ wrote a Nextflow/Snakemake pipeline ¦ built and orchestrated a multi-step data pipeline
¦ QC of sequencing runs ¦ data-quality checks and monitoring
¦ merged sample metadata from several sources ¦ data integration and cleaning
¦ ran jobs on SLURM ¦ distributed batch processing on shared compute
¦ differential expression analysis ¦ statistical analysis and hypothesis testing
¦ figures for papers ¦ data visualisation and communicating results

## Bullet points that work
Pattern: **action verb + what + how/tool + measurable result**.
- Weak: "Responsible for RNA-seq analysis."
- Strong: "Built a containerised Nextflow RNA-seq pipeline that processed 300 samples on SLURM and cut turnaround from 2 weeks to 2 days."

!> Do not list every tool you have touched. A skills list of 40 items reads as "expert in nothing". List what you could discuss in an interview.

@ex
Rewrite: "Did analysis of single-cell data."
@hint
Verb, scale, tool, outcome.
@sol
"Analysed 120,000 single cells from 14 donors with Scanpy, built a reproducible QC and clustering workflow, and identified 3 disease-associated cell states reported in a manuscript."

@ex
Collect 10 job ads for your target role and list the five most frequent skills.
@hint
Copy the requirements into a text file and count.
@sol
Example for data engineer: SQL (10/10), Python (9/10), cloud platform such as AWS/GCP/Azure (8/10), orchestration such as Airflow (6/10), dbt (5/10).

@ex
Translate two lines from your current CV into data-team language.
@hint
Use the translation table.
@sol
"Maintained the lab's variant-calling workflow" → "Maintained a production batch data pipeline processing 2 TB/month with automated QC checks."

@project
Create a "target role" document: chosen role(s), skills matrix from 20 job ads (have / partly / missing), your 10 strongest bullet points rewritten in the action–result pattern, and the three topics on this site you will study next.

@res guide | Tech Interview Handbook: resume | https://www.techinterviewhandbook.org/resume/ | Free, practical CV guidance for technical roles.
@res guide | roadmap.sh: data engineer | https://roadmap.sh/data-engineer | Skill map for comparison with job ads.
@res guide | roadmap.sh: AI engineer | https://roadmap.sh/ai-engineer | Skill map for LLM/agent roles.
@res guide | Harvard career services: resume guide | https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/ | Action verbs and formatting examples.

@check I chose one or two target roles
@check I built a skills matrix from at least 20 real job ads
@check I can describe my bioinformatics work in data-team language
@check My CV bullets follow action + tool + result
@check My skills list only contains things I can discuss in an interview
`,

intermediate: String.raw`
@time 5–8 h
@goal Write a one-page targeted CV and adapt it per application
@goal Prepare stories for behavioural interviews with the STAR method
@goal Practise SQL and Python screening questions under time pressure

## The targeted CV
- One page (two for senior roles), simple layout that passes applicant tracking systems: no tables for layout, no text inside images, standard headings.
- Top: name, role-focused headline ("Bioinformatician → Data Engineer: Python, SQL, Nextflow, cloud"), links to GitHub and site.
- Projects section near the top if your job titles do not yet match the target role.
- For each application, reorder skills and bullets to mirror the ad's wording, without inventing anything.

## Behavioural questions: STAR
**S**ituation, **T**ask, **A**ction, **R**esult. Prepare 6–8 stories you can adapt:
¦ Theme ¦ Example question
¦ conflict / disagreement ¦ Tell me about a time you disagreed with a colleague.
¦ failure ¦ Tell me about a mistake and what you changed.
¦ ambiguity ¦ Describe a project with unclear requirements.
¦ impact ¦ What is the work you are most proud of?
¦ learning fast ¦ When did you learn a new tool quickly?
¦ stakeholder communication ¦ Explain a technical result to non-experts.
Keep each story under two minutes; spend most of the time on **Action** (what you did, not "we") and end with a number in **Result**.

## Technical screens
¦ Role ¦ Typical screen ¦ Practise with
¦ analyst ¦ SQL (joins, GROUP BY, window functions), a small case ¦ SQL exercises, case questions
¦ data engineer ¦ SQL, Python data manipulation, pipeline design discussion ¦ SQL + system design basics
¦ pipeline engineer ¦ Bash/Python task, workflow design, debugging a pipeline ¦ your own Nextflow projects
¦ AI engineer ¦ Python coding, LLM app design, evaluation questions ¦ your RAG/agent project
Practise with a timer and talk out loud. Explaining your reasoning matters as much as the final answer.

!> Never claim experience you cannot explain in detail. Interviewers follow up on CV lines; one exposed exaggeration undoes the rest.

@ex
Write a STAR story for "Tell me about a time something you built broke."
@hint
Situation (1 sentence), task, three actions, a numeric result, what you changed afterwards.
@sol
S: Our variant-calling pipeline started failing for 20% of samples after a cluster update. T: I owned the pipeline and had to fix it before a data freeze in a week. A: I read the failing tasks' logs, found an out-of-memory pattern, added retries with growing memory, pinned containers, and added a test dataset to CI. R: All samples passed within two days; no failures in the following six months, and the CI test caught two later breaking changes.

@ex
Solve under 10 minutes: given §orders(customer_id, order_date, amount)§, find each customer's largest order and its date.
@hint
Window function §ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...)§.
@sol
~~~sql
SELECT customer_id, order_date, amount
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC) AS rn
  FROM orders
) t
WHERE rn = 1;
~~~

@ex
Write a role-focused headline for your CV for your main target role.
@hint
Current identity + target + 3–4 core skills.
@sol
"Bioinformatics data engineer: Python, SQL, Nextflow, Docker, AWS. Building reliable, tested data pipelines."

@project
Produce a one-page base CV and two tailored versions for two real job ads. Write six STAR stories. Do three timed practice screens (SQL or Python) and note what you need to revise.

@res guide | Tech Interview Handbook: behavioral interviews | https://www.techinterviewhandbook.org/behavioral-interview/ | Question lists and STAR examples.
@res practice | SQLZoo | https://sqlzoo.net/wiki/SQL_Tutorial | Free interactive SQL practice, from SELECT to window functions.
@res practice | DataLemur | https://datalemur.com/ | SQL and data interview questions from real companies.
@res practice | StrataScratch | https://www.stratascratch.com/ | Data analyst and engineer interview problems.

@check I have a one-page base CV and tailor it per application
@check I prepared six STAR stories with numeric results
@check I solved timed SQL problems with window functions
@check I can explain every line of my CV in depth
`,

advanced: String.raw`
@time 6–10 h
@goal Handle take-home assignments and system-design conversations
@goal Use networking and referrals instead of only cold applications
@goal Evaluate offers and negotiate

## Take-home tasks
Treat them like a small professional project:
1. Read the brief twice; list explicit requirements and assumptions. If anything is unclear, ask once by email.
2. Respect the suggested time box; note what you would do with more time instead of over-building.
3. Deliver a repository with a README (how to run, decisions, trade-offs, limitations), tests for the core logic and pinned dependencies.
4. Make it run with one command (§make run§, §docker compose up§ or §nextflow run§).

## Design interviews
Typical prompts: "Design a pipeline that ingests sequencing run metadata daily", "Design a RAG assistant for internal documents". Structure your answer:
¦ Step ¦ What to cover
¦ clarify ¦ users, data volume, latency, freshness, budget
¦ high-level design ¦ boxes: sources → ingestion → storage → transformation → serving
¦ data model ¦ main tables or documents, keys, partitioning
¦ reliability ¦ retries, idempotency, monitoring, data tests, backfills
¦ trade-offs ¦ batch vs streaming, managed vs self-hosted, cost
¦ evaluation ¦ how you know it works (metrics, tests, evals for LLM systems)

## Networking that works
- Most hires come through people. Reach out to people in roles you want with a specific question, not a request for a job.
- Communities: nf-core Slack, local data meetups, dbt Community, open-source projects you contribute to.
- After a useful conversation, a short thank-you and later an update on your progress keeps the contact warm.

## Offers
Research salary ranges for the role and location (public salary data, colleagues, recruiters). Compare total compensation: salary, bonus, pension, remote policy, learning budget, visa support. It is normal to ask for time to decide and to negotiate politely once, with a specific number and reason.

!> Do not spend 30 hours on an unpaid take-home for a single application. It is reasonable to ask about the expected time or to propose a shorter scope.

@ex
Outline (bullet points only) a design for: "Ingest public sequencing run metadata daily and make it queryable for analysts."
@hint
Use the design-step table.
@sol
Clarify: ~50k new runs/day, daily freshness, SQL access for analysts. Ingestion: scheduled job (Airflow/GitHub Actions) calling the ENA API, raw JSON to object storage partitioned by date. Transformation: dbt models into staged and mart tables in a warehouse (BigQuery/DuckDB). Reliability: idempotent loads per date, retries, data tests (unique run IDs, not-null accessions), alert on failures, backfill command. Trade-off: daily batch is enough; streaming would add cost without benefit.

@ex
Write a 4-sentence message to someone working in your target role at a company you like.
@hint
Who you are, why them specifically, one concrete question, low-effort ask.
@sol
"Hi Deniz, I'm a bioinformatician moving into data engineering and enjoyed your talk on dbt testing at the meetup. I'm building a dbt project on public sequencing metadata and wondered how your team decides which tests to run in CI versus in production. If you have 15 minutes in the coming weeks, I'd love to hear your view. Either way, thanks for sharing the talk."

@ex
An offer is below your researched range. Draft a short negotiation reply.
@hint
Enthusiasm, number, reason, flexibility.
@sol
"Thank you, I'm excited about the role and the team. Based on the responsibilities and market data for data engineers in this city, I was expecting a base salary around X. Is there flexibility to reach that? I'm also open to discussing other parts of the package, such as the learning budget or remote days."

@project
Do a mock take-home under a time box (for example a small ETL with tests and a README), and ask someone to review it. Practise two design interviews out loud. Have five informational conversations with people in your target role and write down what you learned.

@res guide | Tech Interview Handbook: negotiation | https://www.techinterviewhandbook.org/negotiation/ | Scripts and principles for offers.
@res book | Designing Data-Intensive Applications (Kleppmann) | https://dataintensive.net/ | The standard reference for data-system design discussions.
@res guide | System design primer | https://github.com/donnemartin/system-design-primer | Free design-interview fundamentals.
@res community | dbt Community | https://www.getdbt.com/community | Slack and meetups for analytics and data engineers.

@check I delivered a take-home with README, tests and one-command run
@check I can structure a data or LLM system design answer out loud
@check I had at least five informational conversations
@check I researched salary ranges and can negotiate politely
`
}
});
