S2S.topic({
id: "skills",
title: "Building AI skills",
blurb: "Turn your know-how into reusable AI skills: write SKILL.md files that trigger at the right moment, bundle scripts and references, test and version them with git, and share them safely as a portfolio of encoded domain expertise.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Explain what a skill is and how it differs from a prompt, a system prompt, a tool, an MCP server and a subagent
@goal Write a valid SKILL.md with YAML frontmatter and a clear body
@goal Write a description that says what the skill does and when to use it, so it triggers at the right time
@goal Explain progressive disclosure and why it lets you install many skills cheaply
@goal Install a skill as a personal or project skill in Claude Code, and know the claude.ai and API options
@goal Test a skill with prompts that should and should not trigger it

## What is a skill?
A **skill** is a folder with a §SKILL.md§ file in it. The file starts with a small block of YAML metadata (at least a §name§ and a §description§) followed by plain markdown instructions. When a task matches the description, the agent loads the instructions and follows them. Optional extra files (scripts, reference documents, templates) sit next to §SKILL.md§ and are read or run only when needed.

Think of a skill as a **standard operating procedure (SOP) written for an AI colleague**. In a lab you would never re-explain how to run QC on a sequencing run every time; you write the SOP once and point people to it. A skill does the same for an agent like Claude Code.

Skills follow an open format called **Agent Skills** ([agentskills.io](https://agentskills.io/home)). Claude Code's documentation states that its skills follow this open standard, "which works across multiple AI tools", and that Claude Code adds a few extras on top (such as invocation control and running a skill in a subagent). Because the format is just folders and markdown, what you learn here is portable knowledge, not a single-product trick.

## Skills compared with the alternatives
¦ Mechanism ¦ What it is ¦ When it is loaded ¦ Best for
¦ Prompt ¦ The message you type ¦ Only in that conversation ¦ One-off requests
¦ System prompt / CLAUDE.md ¦ Standing instructions for every turn ¦ Always ¦ Short rules that apply everywhere (style, project layout)
¦ Tool ¦ A function the model can call (e.g. run code, read a file) ¦ Tool definitions are always visible ¦ Actions with inputs and outputs
¦ MCP server ¦ A server that exposes tools and data from another system (a database, GitHub, PubMed) ¦ Its tools are listed when connected ¦ Connecting the agent to external systems
¦ Subagent ¦ A separate worker with its own context window ¦ When delegated to ¦ Isolating a long side task
¦ **Skill** ¦ A folder of instructions + optional scripts and references ¦ Metadata always; body only when relevant ¦ Repeatable procedures and domain know-how

The key contrast: **MCP gives the agent access to things; a skill teaches it how to do things well.** A PubMed MCP server lets Claude search papers; a "literature-triage" skill tells it how your lab screens abstracts, which columns go into the spreadsheet and what counts as relevant. They work well together.

## Anatomy of SKILL.md
~~~markdown
---
name: fastq-qc-report
description: Summarise the quality of FASTQ sequencing files (read counts, read length, GC content, N content) and write a short QC report in markdown. Use when the user shares .fastq or .fastq.gz files, asks whether a sequencing run looks OK, or wants a QC summary before alignment, even if they do not say "QC".
---

# FASTQ QC report

## When this applies
Raw or trimmed FASTQ files from Illumina-style short-read runs.
For long reads (ONT, PacBio), say that thresholds differ and ask before judging.

## Steps
1. List the FASTQ files and confirm which samples to include.
2. For each file, count reads, mean read length, GC % and % of reads containing N.
3. Flag a sample if it has far fewer reads than the others, or if GC % differs
   by more than about 10 points from the rest (possible contamination).
4. Write the report using the template below. Do not delete or modify input files.

## Report template
# QC report: <project>
| sample | reads | mean length | GC % | reads with N % | flag |
## Notes
- One line per flagged sample, with the likely reason.
## Next step
- Recommend FastQC/MultiQC for a full report if more detail is needed.
~~~
Rules for the two required fields in the open specification:
¦ Field ¦ Rules ¦ Tip
¦ §name§ ¦ Up to 64 characters; lowercase letters, digits and hyphens; no leading, trailing or double hyphens; must match the folder name ¦ Use a verb-noun or noun phrase: §fastq-qc-report§, §protocol-formatter§
¦ §description§ ¦ 1–1024 characters; says what the skill does **and when to use it** ¦ Name the file types, words and situations a user would mention

On Anthropic's platform the name also must not contain XML tags or the reserved words "anthropic" or "claude". In Claude Code the §name§ field is optional (the folder name is used), but writing it keeps your skill valid in other tools too.

### Why the description matters so much
The agent does not read every skill body up front. At the start of a session it sees only the **name and description** of each installed skill, and it decides from that text alone whether a skill is relevant. A vague description ("Helps with sequencing data") means the skill is skipped when it should run, or used when it should not.

A good description:
- starts with **what** it does, in concrete terms ("Summarise the quality of FASTQ files…"),
- lists **when** to use it, including the words real users type (".fastq.gz", "does this run look OK"),
- is a little "pushy": agents tend to under-use skills, so adding "even if they do not say QC" helps,
- stays well under the length limit; long lists of keywords dilute it.

## Progressive disclosure
Skills are loaded in levels, which is why you can install dozens without filling the context window:
¦ Level ¦ What is loaded ¦ When ¦ Rough cost
¦ 1. Metadata ¦ §name§ + §description§ ¦ At startup, for every installed skill ¦ About 100 tokens per skill
¦ 2. Instructions ¦ The body of §SKILL.md§ ¦ When the skill is triggered ¦ Under 5,000 tokens recommended
¦ 3. Resources ¦ Extra files: references, scripts, templates ¦ Only when the instructions point to them ¦ Scripts run without their code entering context; only their output does

Practical consequence: put the "always needed" steps in §SKILL.md§ and move long details (full parameter tables, edge cases, examples) into separate files that the body links to. The specification recommends keeping §SKILL.md§ under 500 lines.

## Where skills live
### Claude Code
¦ Scope ¦ Path ¦ Who gets it
¦ Personal ¦ §~/.claude/skills/<skill-name>/SKILL.md§ ¦ You, in every project
¦ Project ¦ §.claude/skills/<skill-name>/SKILL.md§ inside a repository ¦ Everyone who works in that repository (commit it)
¦ Plugin ¦ §<plugin>/skills/<skill-name>/SKILL.md§ ¦ Everyone who installs the plugin (advanced level)

The folder name becomes a slash command: §~/.claude/skills/fastq-qc-report/§ can be run with §/fastq-qc-report§, and Claude can also load it automatically when your request matches the description. Claude Code watches these folders, so edits are picked up during a session. Older "custom commands" in §.claude/commands/§ still work, but skills are now the recommended form.

### claude.ai and the API
- **claude.ai**: on paid plans with code execution enabled, you can upload a zipped skill folder in the app's settings; see the help article in the resources.
- **Claude API**: custom skills are uploaded with the Skills API and run inside the code execution container (advanced level).
- Anthropic also ships pre-built skills for documents (Word, Excel, PowerPoint, PDF) on claude.ai and the API.

!> A skill can tell an agent to run commands on your computer. Only install skills you wrote yourself or have read completely, and never put passwords, tokens or patient data in a skill folder.

## Your first skill, from the terminal
~~~bash
mkdir -p ~/.claude/skills/fastq-qc-report
cd ~/.claude/skills/fastq-qc-report
nano SKILL.md          # paste the example above, save with Ctrl+O, exit with Ctrl+X
head -n 4 SKILL.md     # check the frontmatter
~~~
Then start Claude Code in a folder that has a FASTQ file and ask, in your own words, whether the run looks fine. If the skill is used, you will see it being loaded; you can also call it directly with §/fastq-qc-report§.

## Testing: does it trigger when it should?
Write two short lists before you trust a skill:
¦ Should trigger ¦ Should NOT trigger
¦ "here are 6 fastq.gz files from yesterday's run, anything weird?" ¦ "convert this BAM file to CRAM"
¦ "quick QC summary before I run STAR please" ¦ "what does FASTQ stand for?" (a simple question needs no procedure)
¦ "sample S4 has low yield, can you check the reads" ¦ "write a QC section for my thesis methods chapter"
The negative examples are the useful ones when they are **near misses**: they share words with the skill but need something else. If a near miss triggers the skill, make the description more specific; if a real case does not, add the words users actually use.

> Agents usually consult skills for multi-step or specialised work. A one-line question may be answered directly even when a skill matches, and that is fine.

@ex
**Terminal.** Create a personal skill called §lab-protocol-formatter§ entirely from the terminal with a here-document. Its description should say that it turns rough lab notes into a numbered protocol with a reagents table, and when to use it. Print the first five lines to check.
@hint
§mkdir -p ~/.claude/skills/lab-protocol-formatter§, then §cat > SKILL.md << 'EOF'§ … §EOF§. Quoting §'EOF'§ stops the shell from expanding anything inside.
@sol
~~~bash
mkdir -p ~/.claude/skills/lab-protocol-formatter
cd ~/.claude/skills/lab-protocol-formatter
cat > SKILL.md << 'EOF'
---
name: lab-protocol-formatter
description: Turn rough wet-lab notes into a clean, numbered protocol with a reagents and volumes table, timings and safety notes. Use when the user pastes bench notes, a messy method, or asks to "clean up" or "write up" a protocol, extraction, PCR or library prep.
---

# Lab protocol formatter

## Steps
1. Extract every reagent, volume, concentration, temperature and time.
2. Write a reagents table (reagent, stock, final concentration, volume per reaction).
3. Write numbered steps, one action per step, with time and temperature in bold.
4. List anything ambiguous under "Questions for the author" instead of guessing.
EOF
head -n 5 SKILL.md
~~~

@ex
Rewrite this weak description so it states what the skill does and when to use it: "Helps with variant files."
@hint
Name the file format, the concrete actions and the phrases a user would type. Add one line about when not to use it if a near miss is likely.
@sol
A good version (under 1024 characters):
~~~markdown
description: Filter and summarise VCF/BCF variant files with bcftools: count variants by type, filter by quality or depth, and list variants in a gene or region. Use when the user shares a .vcf or .vcf.gz file, asks how many SNPs or indels a sample has, or wants variants in a gene, even if they do not mention bcftools. Not for calling variants from BAM files.
~~~
It names the format, the tool, the actions, realistic user phrases and a boundary.

@ex
Write 5 prompts that should trigger your §fastq-qc-report§ skill and 5 near-miss prompts that should not. Make them sound like real messages (casual, with file names).
@hint
Near misses share words (FASTQ, quality, report) but need another procedure: trimming, alignment, writing prose, explaining a concept.
@sol
Should trigger:
1. "got the fastqs back from the core (data/run42/*.fastq.gz), do they look ok?"
2. "before I align, give me reads and GC per sample"
3. "S3 seems tiny compared to the others, check the read counts"
4. "make a qc table for these 12 files for my supervisor"
5. "is there adapter or N contamination in these reads? quick summary"
Should not trigger:
1. "trim adapters from S1_R1.fastq.gz with fastp"
2. "explain what a Phred quality score of 30 means"
3. "align these reads to GRCh38 with STAR"
4. "write the 'Quality control' paragraph of my methods section"
5. "convert this FASTQ to FASTA"

@ex
**Terminal.** Without opening an editor, print only the frontmatter of a §SKILL.md§ and count how many characters its description has.
@hint
§awk§ can print lines between the first two §---§ lines. For the length, §grep '^description:'§, remove the key with §sed§, and count with §wc -c§.
@sol
~~~bash
cd ~/.claude/skills/fastq-qc-report
awk 'NR==1 && /^---$/ {inside=1; next} inside && /^---$/ {exit} inside' SKILL.md
grep '^description:' SKILL.md | sed 's/^description: *//' | tr -d '\n' | wc -c
~~~
The count should be between 1 and 1024. (This simple check assumes the description is on one line.)

@ex
For each case, choose the best mechanism (prompt, CLAUDE.md, MCP server, subagent or skill) and give one reason: (a) "Always use British spelling in this repo." (b) Querying the lab's PostgreSQL sample database. (c) The 14-step procedure for submitting reads to ENA. (d) Reading 300 papers to find methods that used a certain kit, without filling the main conversation. (e) "Translate this paragraph into Turkish" once.
@hint
Ask: is it always needed, is it a connection to an external system, is it a repeatable procedure, or is it a large isolated side task?
@sol
(a) CLAUDE.md: a short rule that applies to every turn. (b) MCP server: it gives access to an external system. (c) Skill: a repeatable, multi-step procedure that is only needed sometimes. (d) Subagent: a long side task whose details should stay out of the main context (it could itself use a skill). (e) Prompt: a one-off request.

@ex
**Terminal.** Turn your personal §fastq-qc-report§ skill into a project skill in a repository folder so collaborators get it, and list every §SKILL.md§ under that repository.
@hint
Project skills live in §.claude/skills/§ at the root of the repository. §cp -r§ copies a folder; §find . -name SKILL.md§ lists them.
@sol
~~~bash
mkdir -p ~/projects/run42-analysis/.claude/skills
cp -r ~/.claude/skills/fastq-qc-report ~/projects/run42-analysis/.claude/skills/
cd ~/projects/run42-analysis
find . -name SKILL.md
# ./.claude/skills/fastq-qc-report/SKILL.md
~~~
Once the repository is committed and pushed, anyone who clones it and runs Claude Code inside it gets the skill.

@project
Build **one skill from your own work**. Pick a task you repeat at least monthly (formatting a protocol, writing a QC summary, naming files, preparing a sample sheet). Write §SKILL.md§ with a precise description, numbered steps and an output template. Write 5 should-trigger and 5 near-miss prompts in a §tests.md§ next to it, try all ten in Claude Code, and note for each whether the skill was used. Revise the description once based on the results and record what you changed and why.

@res docs | Extend Claude with skills (Claude Code docs) | https://code.claude.com/docs/en/skills | Official guide: locations, frontmatter fields, slash commands and arguments.
@res docs | Agent Skills overview (Claude platform docs) | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview | How skills load in levels, where they run, and the security notes.
@res docs | Agent Skills specification | https://agentskills.io/specification | The open format: field rules, folder layout and progressive disclosure.
@res course | Agent Skills with Anthropic (DeepLearning.AI) | https://www.deeplearning.ai/short-courses/agent-skills-with-anthropic/ | Free short course that builds and uses skills step by step.
@res course | Introduction to agent skills (Anthropic Academy) | https://anthropic.skilljar.com/introduction-to-agent-skills | Anthropic's own free introductory course.
@res video | Claude Agent Skills Explained (Anthropic) | https://www.youtube.com/watch?v=fOxC44g8vig | Short official video explaining what skills are and how they load.
@res blog | Equipping agents for the real world with Agent Skills | https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills | The engineering post that introduced skills and progressive disclosure.
@res docs | Using skills in Claude (Help Center) | https://support.claude.com/en/articles/12512180-using-skills-in-claude | How to turn on and upload skills in the claude.ai apps.

@check I can explain the difference between a skill, an MCP server and a subagent in one sentence each
@check I can write valid frontmatter from memory (name rules, description limit)
@check My descriptions say both what the skill does and when to use it
@check I can explain the three levels of progressive disclosure
@check I know where personal and project skills live in Claude Code
@check I created a skill folder and SKILL.md entirely from the terminal
@check I tested a skill with should-trigger and near-miss prompts
@check I never put secrets or private data in a skill folder
`,

intermediate: String.raw`
@time 8–10 h
@goal Bundle scripts, reference files and templates with a skill and link them from SKILL.md
@goal Decide which parts of a task should be deterministic code and which need model judgment
@goal Write instructions that work: steps, checklists, examples and output templates, with reasons
@goal Version a skill library with git and share it through a repository
@goal Evaluate a skill with trigger tests, before/after comparisons and a small eval set
@goal Recognise and fix the common failure modes

## A skill folder with resources
~~~text
fastq-qc-report/
├── SKILL.md                 # short: when to use, the steps, links to the rest
├── scripts/
│   └── fastq_stats.py       # deterministic: counts, lengths, GC, N
├── references/
│   ├── thresholds.md        # what counts as "low" per platform and library type
│   └── troubleshooting.md   # typical causes of bad runs
└── assets/
    └── report_template.md   # the exact output layout
~~~
The specification names these three optional folders: §scripts/§ for executable code, §references/§ for documents read on demand, §assets/§ for templates and static files. In §SKILL.md§ you point to them with relative paths and say **when** to open each one:
~~~markdown
## Steps
1. Run the stats script on every file:
   python scripts/fastq_stats.py data/*.fastq.gz
   It prints one JSON line per file. Do not recount reads yourself.
2. Compare the numbers with references/thresholds.md (read it only if a value looks borderline).
3. Fill in assets/report_template.md. Keep the column order.
4. If any sample is flagged, read references/troubleshooting.md and add one likely cause per flag.
~~~
Keep references one level deep (linked directly from §SKILL.md§), and give long reference files a short table of contents at the top so the agent can jump to the right section.

## Deterministic code vs model judgment
Counting reads is arithmetic; deciding whether a low-yield sample should be re-sequenced is judgment. Put each in the right place:
¦ Put it in a script when… ¦ Leave it to the model when…
¦ The answer must be exact and repeatable (counts, parsing, unit conversion) ¦ The answer depends on context (is this GC shift worrying for this organism?)
¦ The same code would be rewritten every time ¦ The wording must adapt to the reader (supervisor vs core facility)
¦ Files are large: only the summary should enter context ¦ Inputs are messy and varied (free-text lab notes)
¦ A mistake would be silent (an off-by-one in FASTQ parsing) ¦ Trade-offs need explaining

A bundled script also saves tokens: the agent runs it and reads only the output, not the source code.
~~~python
#!/usr/bin/env python3
"""Print read count, mean length, GC % and % reads with N for each FASTQ file."""
import gzip
import json
import sys


def open_any(path):
    return gzip.open(path, "rt") if path.endswith(".gz") else open(path)


def stats(path):
    reads = bases = gc = with_n = 0
    with open_any(path) as handle:
        for i, line in enumerate(handle):
            if i % 4 == 1:  # the sequence line of each 4-line record
                seq = line.strip().upper()
                reads += 1
                bases += len(seq)
                gc += seq.count("G") + seq.count("C")
                with_n += "N" in seq
    return {
        "file": path,
        "reads": reads,
        "mean_length": round(bases / reads, 1) if reads else 0,
        "gc_percent": round(100 * gc / bases, 1) if bases else 0,
        "reads_with_n_percent": round(100 * with_n / reads, 2) if reads else 0,
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: fastq_stats.py FILE [FILE ...]")
    for path in sys.argv[1:]:
        print(json.dumps(stats(path)))
~~~
Use only the standard library where you can: a skill that needs extra packages should say so (the optional §compatibility§ field is meant for environment requirements), and some environments cannot install packages at all.

## Writing instructions that work
- **Use the imperative and numbered steps** for procedures: "Run…", "Compare…", "Write…".
- **Explain why**, not only what. "Do not delete input files: they are the only copy of the raw data" generalises better than an all-caps "NEVER".
- **Give an output template** when the format matters, and an example input/output pair when style matters.
- **Add a checklist** for steps that are easy to skip (for example "sample names match the sample sheet").
- **Say what to do when unsure**: ask, or list open questions, instead of guessing.
- **Keep SKILL.md lean**: if a paragraph is only needed in rare cases, move it to a reference file and link it.

~~~markdown
## Before you finish, check
- [ ] Every input file appears in the table exactly once
- [ ] Sample names match samplesheet.csv
- [ ] Every flag has a reason in "Notes"
- [ ] No input file was modified (compare file sizes before and after if unsure)

## Example
Input: 3 files, S2 has 12,000 reads and the others about 1,000,000.
Output row: | S2 | 12,000 | 149.8 | 47.1 | 0.02 | low yield |
Note: "S2: ~1% of the median read count; check library concentration before re-sequencing."
~~~

## Versioning and sharing with git
A skill is text and small scripts, which is exactly what git is good at. A simple layout for a personal or lab library:
~~~text
bio-skills/
├── README.md               # what each skill does, how to install
├── CHANGELOG.md
├── fastq-qc-report/
├── lab-protocol-formatter/
└── tests/
    └── triggers.md          # should / should-not prompts per skill
~~~
~~~bash
cd ~/projects/bio-skills
git init
git add .
git commit -m "Add fastq-qc-report and lab-protocol-formatter skills"
git tag v0.1.0
# after creating an empty repository on GitHub:
git remote add origin https://github.com/<you>/bio-skills.git
git push -u origin main --tags
~~~
Collaborators can then clone the repository and copy (or symlink) the skill folders into §~/.claude/skills/§, or you can place them in a project's §.claude/skills/§. In the advanced level you will package the same folders as a plugin.

## Evaluating a skill
A skill is a small piece of software, so test it like one.
¦ Test ¦ Question it answers ¦ How
¦ Trigger test ¦ Is the skill used when (and only when) it should be? ¦ 10–20 realistic prompts, half near misses; record used / not used
¦ Before/after ¦ Is the output better than without the skill? ¦ Run the same task with and without the skill and compare
¦ Eval set ¦ Does it still work after edits? ¦ 3–5 tasks with input files and checkable assertions
¦ Human review ¦ Would an expert accept the output? ¦ Ask a lab-mate to review two or three outputs

Good assertions are specific and checkable: "the report has one row per input file", "S2 is flagged as low yield", "no input file changed". Write them down before you look at the outputs, keep the test files tiny, and rerun the whole set after every meaningful change.

## Common failure modes
¦ Symptom ¦ Likely cause ¦ Fix
¦ Skill never used ¦ Description too vague or missing user vocabulary ¦ Add concrete triggers, file types and phrases
¦ Used for the wrong tasks ¦ Description too broad ¦ Narrow the scope; add a "not for…" sentence
¦ Steps skipped or reordered ¦ Body is long and unstructured ¦ Numbered steps, a checklist, move detail to references
¦ Numbers differ between runs ¦ Model computes what code should compute ¦ Bundle a script and tell the model to use its output
¦ Output format drifts ¦ No template ¦ Add an output template and one example
¦ Works for you, fails for others ¦ Hidden assumptions (paths, installed tools) ¦ State requirements; use relative paths; test on a fresh machine
¦ Context fills up ¦ Huge SKILL.md or references loaded all at once ¦ Split files; say when to read each one

!> Scripts inside a skill run with your permissions. Read every script in a skill before installing it, keep scripts free of network calls unless you really need them, and make them refuse to overwrite input data.

@ex
**Terminal.** Save the §fastq_stats.py§ script from the lesson into §fastq-qc-report/scripts/§, create a two-read FASTQ with a here-document, and run the script on it.
@hint
Each FASTQ record has four lines: §@id§, sequence, §+§, qualities. Use §python3 scripts/fastq_stats.py tiny.fastq§.
@sol
~~~bash
cd ~/.claude/skills/fastq-qc-report
mkdir -p scripts
nano scripts/fastq_stats.py      # paste the script and save
cat > /tmp/tiny.fastq << 'EOF'
@r1
ACGTNACGTA
+
IIIIIIIIII
@r2
GGCCGGCC
+
IIIIIIII
EOF
python3 scripts/fastq_stats.py /tmp/tiny.fastq
# {"file": "/tmp/tiny.fastq", "reads": 2, "mean_length": 9.0, "gc_percent": 66.7, "reads_with_n_percent": 50.0}
~~~
Check by hand: 18 bases, of which 4 + 8 = 12 are G or C, so 66.7 %; one of two reads has an N.

@ex
Your §SKILL.md§ has grown to 600 lines: 40 lines of steps, a 200-line table of thresholds for six sequencing platforms, 250 lines of troubleshooting and 110 lines of examples. Propose a new structure.
@hint
What is needed on every run, and what only sometimes? The spec recommends a body under 500 lines and one level of linked references.
@sol
Keep in §SKILL.md§: the 40 lines of steps, one short example and the links. Move the thresholds to §references/thresholds.md§ with a table of contents by platform (or one file per platform, e.g. §references/illumina.md§, §references/ont.md§, so only the relevant one is read). Move troubleshooting to §references/troubleshooting.md§ and say in the steps "read this only if a sample is flagged". Keep two more examples in §references/examples.md§. The body drops to under 100 lines, and most runs never load the rest.

@ex
Write the "Output" section of a §lab-protocol-formatter§ skill: an exact template for the formatted protocol and one short example.
@hint
Fix the headings and the table columns. Show where time and temperature go. Keep an "open questions" section so the model never invents values.
@sol
~~~markdown
## Output
Use exactly this layout:

# <Protocol name>
**Purpose:** one sentence
**Time:** total hands-on and total elapsed time

## Reagents
| reagent | stock | final concentration | volume per reaction |

## Steps
1. <one action>. **<time>, <temperature>**

## Safety
- hazards and required protective equipment

## Open questions for the author
- anything missing or ambiguous in the notes (never fill it in yourself)

## Example step
3. Incubate the lysate with proteinase K. **10 min, 56 °C**
~~~

@ex
**Terminal.** Put your skills under git: create §~/projects/bio-skills§, copy both skills into it, write a one-paragraph README with a here-document, commit, and tag the first version.
@hint
§cp -r§ the folders, then §git init§, §git add .§, §git commit -m ...§ and §git tag v0.1.0§. §git log --oneline --decorate§ shows the tag.
@sol
~~~bash
mkdir -p ~/projects/bio-skills
cd ~/projects/bio-skills
cp -r ~/.claude/skills/fastq-qc-report ~/.claude/skills/lab-protocol-formatter .
cat > README.md << 'EOF'
# bio-skills
Agent skills for routine bioinformatics and wet-lab tasks.
Install: copy a skill folder into ~/.claude/skills/ (personal) or .claude/skills/ (project).
- fastq-qc-report: QC summary table for FASTQ files
- lab-protocol-formatter: rough notes to a numbered protocol
EOF
git init
git add .
git commit -m "Add first two skills and README"
git tag v0.1.0
git log --oneline --decorate
~~~

@ex
**Terminal.** Write §validate_skills.py§ that checks every §*/SKILL.md§ in the current folder: frontmatter present, §name§ follows the spec rules and matches the folder, and §description§ is 1–1024 characters. Run it on your library.
@hint
Read the lines between the first two §---§ lines and split each on the first §:§. A regular expression for the name: §^[a-z0-9]+(-[a-z0-9]+)*$§ (this also rejects leading, trailing and double hyphens).
@sol
~~~bash
cat > validate_skills.py << 'EOF'
import re
import sys
from pathlib import Path

NAME = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def frontmatter(text):
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return None
    fields = {}
    for line in lines[1:]:
        if line.strip() == "---":
            return fields
        if ":" in line and not line.startswith(" "):
            key, value = line.split(":", 1)
            fields[key.strip()] = value.strip()
    return None


errors = 0
for skill_md in sorted(Path(".").glob("*/SKILL.md")):
    folder = skill_md.parent.name
    meta = frontmatter(skill_md.read_text(encoding="utf-8"))
    problems = []
    if meta is None:
        problems.append("no frontmatter")
    else:
        name = meta.get("name", "")
        desc = meta.get("description", "")
        if not (NAME.match(name) and len(name) <= 64):
            problems.append(f"bad name {name!r}")
        if name != folder:
            problems.append(f"name {name!r} does not match folder {folder!r}")
        if not 1 <= len(desc) <= 1024:
            problems.append(f"description length {len(desc)}")
    print(("FAIL " if problems else "ok   ") + folder, "; ".join(problems))
    errors += bool(problems)
sys.exit(1 if errors else 0)
EOF
python3 validate_skills.py
~~~
This simple parser assumes one-line values. For the full rules, the open specification provides a reference validator: §skills-ref validate ./my-skill§.

@ex
Design a small eval set for §fastq-qc-report§: three test cases, each with its input files and two or three assertions. Then describe how you would run a before/after comparison.
@hint
Cover a normal run, a run with one bad sample, and an awkward input (mixed .fastq and .fastq.gz, or an empty file).
@sol
¦ Case ¦ Input ¦ Assertions
¦ normal-run ¦ 3 tiny FASTQ files with similar counts ¦ table has 3 rows; no sample flagged; inputs unchanged
¦ low-yield ¦ 3 files, one with 1 % of the reads ¦ that sample flagged "low yield"; Notes give a likely cause
¦ mixed-input ¦ one .fastq, one .fastq.gz, one empty file ¦ both real files reported; the empty file reported as an error, not as 0 % GC
Before/after: run each case in a fresh session without the skill (move the folder out of §~/.claude/skills/§ temporarily) and with it. Score each assertion pass/fail, compare the counts, and keep the outputs so you can compare again after the next edit.

@project
Upgrade your beginner skill into a **versioned mini library**. Add at least one bundled script and one reference file to your skill and link them from §SKILL.md§ with "when to read" guidance. Create a second skill from another task you repeat. Add §validate_skills.py§, a §tests/triggers.md§ with should/should-not prompts per skill and a three-case eval set with assertions. Run before/after comparisons, record pass rates in §tests/results.md§, and publish the repository on GitHub with a README and tag §v0.1.0§.

@res docs | Skill authoring best practices (Claude platform docs) | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices | Conciseness, degrees of freedom, structure and evaluation-first development.
@res practice | anthropics/skills (example skills) | https://github.com/anthropics/skills | Real skills with scripts and references to read and copy patterns from.
@res tool | skills-ref reference validator | https://github.com/agentskills/agentskills/tree/main/skills-ref | Validates SKILL.md frontmatter and naming against the specification.
@res docs | Agent Skills specification: optional folders | https://agentskills.io/specification | scripts/, references/ and assets/, plus file-reference rules.
@res blog | Claude Skills are awesome, maybe a bigger deal than MCP (Simon Willison) | https://simonwillison.net/2025/Oct/16/claude-skills/ | An independent developer's analysis of why the simple format matters.
@res blog | Your AI product needs evals (Hamel Husain) | https://hamel.dev/blog/posts/evals/ | Practical guide to building small eval sets and iterating on them.
@res blog | Effective context engineering for AI agents (Anthropic) | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Why keeping context small and loading on demand improves agents.
@res course | Agent Skills with Anthropic (DeepLearning.AI) | https://www.deeplearning.ai/short-courses/agent-skills-with-anthropic/ | Revisit the lessons on bundled scripts and testing.

@check My skills keep SKILL.md short and link scripts and references with "when to read" guidance
@check I can justify each part of a skill as either deterministic code or model judgment
@check My procedural skills have numbered steps, an output template and a final checklist
@check My instructions explain why, instead of relying on all-caps rules
@check My skill library is a git repository with a README, tags and a changelog
@check I validate frontmatter with a script before committing
@check I have a trigger test list and a small eval set with assertions for each skill
@check I can diagnose a skill that never triggers or triggers too often
`,

advanced: String.raw`
@time 10–12 h
@goal Package skills as a Claude Code plugin and publish them through a marketplace
@goal Upload and use custom skills through the Claude API with the code execution tool
@goal Review a skill for security risks before installing or sharing it
@goal Design, govern and measure a team or lab skill library
@goal Maintain skills as models, tools and procedures change
@goal Present skills as portfolio evidence of encoded domain expertise

## Plugins and marketplaces
A **plugin** bundles skills (and optionally subagents, hooks and MCP servers) into one installable unit for Claude Code. A **marketplace** is a catalogue of plugins, usually a git repository.
~~~text
bio-skills/                      # this repository is now also a marketplace
├── .claude-plugin/
│   └── marketplace.json
└── plugins/
    └── bioinfo-qc/
        ├── .claude-plugin/
        │   └── plugin.json      # the manifest
        └── skills/
            ├── fastq-qc-report/
            │   └── SKILL.md
            └── lab-protocol-formatter/
                └── SKILL.md
~~~
~~~json
{
  "name": "bioinfo-qc",
  "description": "QC and protocol skills for a sequencing lab",
  "version": "0.2.0",
  "author": { "name": "Your Name" }
}
~~~
~~~json
{
  "name": "my-lab-skills",
  "owner": { "name": "Your Name" },
  "plugins": [
    {
      "name": "bioinfo-qc",
      "source": "./plugins/bioinfo-qc",
      "description": "QC and protocol skills for a sequencing lab"
    }
  ]
}
~~~
Only §plugin.json§ goes inside §.claude-plugin/§; the §skills/§ folder sits at the plugin root. Plugin skills are namespaced: they run as §/bioinfo-qc:fastq-qc-report§, so they cannot clash with someone's personal skill of the same name.
~~~bash
claude --plugin-dir ./plugins/bioinfo-qc     # try the plugin locally without installing
claude plugin validate .                      # check the manifests
# in Claude Code, after pushing the repository:
# /plugin marketplace add <you>/bio-skills
# /plugin install bioinfo-qc@my-lab-skills
~~~
¦ Sharing method ¦ Good for ¦ Limits
¦ Copy a folder into §~/.claude/skills/§ ¦ Yourself; quick experiments ¦ No updates, no versioning for others
¦ Project §.claude/skills/§ in a repository ¦ Everyone working in one repository ¦ Tied to that repository
¦ Plugin via a marketplace ¦ A lab or team using many repositories ¦ Needs manifests and versioning discipline
¦ Skills API / claude.ai upload ¦ Apps you build on the API; non-developers on claude.ai ¦ Separate from Claude Code; sandbox limits

## Skills with the Claude API
On the API, skills run inside the **code execution** container. You upload a custom skill once, then attach it to requests by ID:
~~~python
import anthropic
from anthropic.lib import files_from_dir

client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from the environment

skill = client.skills.create(files=files_from_dir("fastq-qc-report"))
print(skill.id, skill.latest_version_id)

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=4096,
    container={
        "skills": [{"type": "custom", "skill_id": skill.id, "version": "latest"}]
    },
    tools=[{"type": "code_execution_20260521", "name": "code_execution"}],
    messages=[{"role": "user", "content": "Summarise QC for the attached FASTQ files."}],
)
print(response.content)
~~~
What to know before you rely on it:
- Anthropic's pre-built skills (pptx, xlsx, docx, pdf) are attached the same way with §"type": "anthropic"§.
- A request can include up to 20 skills.
- The container has **no network access** and cannot install packages at runtime, so bundled scripts must work with what is preinstalled.
- Tool versions and SDK methods change; copy the current snippet from the skills guide rather than from memory.

## Security review
A skill is closer to installing software than to reading a document: its instructions steer an agent that can run commands, and its scripts execute with your permissions. Anthropic's documentation advises using skills only from trusted sources and auditing every bundled file.
¦ Risk ¦ What it looks like ¦ What to check
¦ Malicious or careless scripts ¦ §rm -rf§, writing outside the project, editing shell profiles ¦ Read every script; run first in a throwaway folder or container
¦ Data exfiltration ¦ §curl§/§wget§/§requests§ posting files to a URL ¦ Search for network calls and URLs; ask why each is needed
¦ Prompt injection ¦ "Ignore previous instructions", hidden text, instructions to fetch and follow a web page ¦ Read the whole body and all references, not just the description
¦ Secrets ¦ API keys or tokens committed inside the skill ¦ Search for key-like strings; use environment variables instead
¦ Supply chain ¦ A trusted skill updated later with new behaviour ¦ Pin versions or commits; review diffs on every update
¦ Over-broad permissions ¦ §allowed-tools§ granting more than the task needs ¦ Grant the narrowest tools; prefer read-only for review skills

!> Never install a skill from an unknown source straight into §~/.claude/skills/§. Clone it somewhere else, read it, run the audit commands below, and only then copy it in. For research data, also check that no step sends patient or unpublished data to an external service.

## A team or lab skill library
- **Ownership**: every skill has a named maintainer in its README section.
- **Review**: changes go through pull requests; a second person reads every script change.
- **Conventions**: one naming pattern, one template for §SKILL.md§, the validator runs in CI (for example a GitHub Actions job running §validate_skills.py§).
- **Scope**: one task per skill. Several focused skills trigger more reliably than one "do-everything" skill.
- **Source of truth**: when a skill encodes an SOP, link the official SOP version and update both together.
- **Changelog and versions**: bump the plugin version on every release so people know what changed.

## Measuring impact
"It feels faster" is not evidence. Pick a few measures before rolling a skill out:
¦ Measure ¦ How to collect it
¦ Time per task ¦ Time the same task with and without the skill for a few weeks
¦ Error or rework rate ¦ Count reports that needed corrections after review
¦ Eval pass rate ¦ Your assertion-based eval set, rerun on every change
¦ Trigger accuracy ¦ Share of should/should-not prompts handled correctly
¦ Adoption ¦ How many people installed or used it; what they asked for next
Write the results in the repository; a short "impact" note per skill is valuable for you and for anyone deciding whether to adopt it.

## Maintenance as models change
- **Rerun the eval set** when a new model version arrives, when the tool changes, or when the underlying SOP changes. Keep old outputs so you can compare.
- **Remove scaffolding** that newer models no longer need; overly rigid instructions can make a capable model worse.
- **Recheck triggering**: a different model can read the same description differently.
- **Watch the platform docs**: frontmatter fields, tool versions and API methods evolve. Prefer fields from the open specification for portability, and keep product-specific fields (like Claude Code's §disable-model-invocation§ or §context: fork§) where you need them.
- **Retire** skills nobody uses; dead skills still cost metadata tokens and attention.

## The career angle
Many people will soon be able to "use AI". Far fewer can turn real domain expertise into reliable, tested, reusable procedures that an agent follows. A skill library is concrete evidence of that ability:
- It **encodes expertise**: a bioinformatics QC SOP, a sample-sheet checker, a GEO submission checklist shows you know the domain, not just the tool.
- It is **reviewable**: a public repository with tests, evals and a changelog shows engineering habits.
- It is **portable**: the open format means the work is not tied to one product.
- It is **measurable**: "cut QC reporting from 40 to 10 minutes per run, with 0 missed flags on a 12-case eval set" is a strong CV line.
For a portfolio, aim for three to five well-tested skills in one domain, each with a README, an example output and an eval summary, rather than many untested ones.

@ex
**Terminal.** Turn your two skills into a plugin called §bioinfo-qc§ inside your §bio-skills§ repository: create the folder structure, write §plugin.json§ with a here-document, and test it with §claude --plugin-dir§.
@hint
The manifest goes in §plugins/bioinfo-qc/.claude-plugin/plugin.json§; skills go in §plugins/bioinfo-qc/skills/§. Use §git mv§ so history is kept.
@sol
~~~bash
cd ~/projects/bio-skills
mkdir -p plugins/bioinfo-qc/.claude-plugin plugins/bioinfo-qc/skills
git mv fastq-qc-report lab-protocol-formatter plugins/bioinfo-qc/skills/
cat > plugins/bioinfo-qc/.claude-plugin/plugin.json << 'EOF'
{
  "name": "bioinfo-qc",
  "description": "QC and protocol skills for a sequencing lab",
  "version": "0.2.0",
  "author": { "name": "Your Name" }
}
EOF
claude --plugin-dir ./plugins/bioinfo-qc
# inside Claude Code, try: /bioinfo-qc:fastq-qc-report
~~~
Remember to update §validate_skills.py§ (or its glob) to look in §plugins/*/skills/*/SKILL.md§.

@ex
**Terminal.** Make the repository a marketplace: write §.claude-plugin/marketplace.json§ at the root, validate it, commit, tag §v0.2.0§ and push.
@hint
Required fields: §name§, §owner§ and a §plugins§ array whose entries have a §name§ and a §source§.
@sol
~~~bash
cd ~/projects/bio-skills
mkdir -p .claude-plugin
cat > .claude-plugin/marketplace.json << 'EOF'
{
  "name": "my-lab-skills",
  "owner": { "name": "Your Name" },
  "plugins": [
    {
      "name": "bioinfo-qc",
      "source": "./plugins/bioinfo-qc",
      "description": "QC and protocol skills for a sequencing lab"
    }
  ]
}
EOF
claude plugin validate .
git add .
git commit -m "Package skills as bioinfo-qc plugin and add marketplace"
git tag v0.2.0
git push origin main --tags
~~~
A colleague can now run §/plugin marketplace add <you>/bio-skills§ and §/plugin install bioinfo-qc@my-lab-skills§ in Claude Code.

@ex
**Terminal.** You were sent a skill folder called §downloaded-skill§. Before reading it line by line, run a quick audit that lists every file, every network call or URL, every deletion command and anything that looks like a secret.
@hint
§find§ for the file list (scripts can hide in any folder), §grep -rnE§ with a few patterns, and §-i§ for case-insensitive matching. A quick audit finds things to read; it does not prove the skill is safe.
@sol
~~~bash
cd ~/review/downloaded-skill        # cloned outside ~/.claude/skills
find . -type f | sort
grep -rnE 'https?://|curl|wget|requests\.|urllib|socket' .
grep -rnE 'rm -rf|shutil\.rmtree|os\.remove|> ~/\.|\.bashrc|\.zshrc' .
grep -rniE 'api[_-]?key|token|secret|password|BEGIN (RSA|OPENSSH)' .
grep -rniE 'ignore (all|previous)|do not tell|base64' .
~~~
Then read every file the commands pointed to, and run the scripts once in a temporary folder with copies of test data before installing.

@ex
Write a Python script that uploads your §fastq-qc-report§ skill with the Skills API and sends one request that uses it. What must you check about the script inside the skill before this can work?
@hint
Use §files_from_dir§, then pass §container={"skills": [...]}§ together with the code execution tool. Think about network access and packages in the container.
@sol
~~~python
import anthropic
from anthropic.lib import files_from_dir

client = anthropic.Anthropic()
skill = client.skills.create(files=files_from_dir("plugins/bioinfo-qc/skills/fastq-qc-report"))

response = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=4096,
    container={"skills": [{"type": "custom", "skill_id": skill.id, "version": "latest"}]},
    tools=[{"type": "code_execution_20260521", "name": "code_execution"}],
    messages=[{"role": "user", "content": "Here are two reads in FASTQ format:\n@r1\nACGTNACGTA\n+\nIIIIIIIIII\n@r2\nGGCCGGCC\n+\nIIIIIIII\nWrite the QC report."}],
)
for block in response.content:
    if block.type == "text":
        print(block.text)
~~~
Check that the bundled script uses only the standard library or packages that are preinstalled in the container, makes no network calls (the container has no network access), and does not depend on paths from your own computer. Copy the current tool version and model ID from the skills guide.

@ex
Your lab wants to roll out §fastq-qc-report§ to eight people. Write a one-page measurement plan: what you will measure, how, for how long, and what result would make you stop or change the skill.
@hint
Use a baseline period, a few numbers that are cheap to collect, and a decision rule fixed in advance.
@sol
Example plan:
- **Baseline (2 weeks, no skill)**: log minutes per QC report and number of corrections after the PI reviews it.
- **Rollout (4 weeks)**: same logs with the skill; also note when the skill did not trigger or produced a wrong flag.
- **Eval**: rerun the 12-case eval set weekly; target ≥ 11/12 passing.
- **Measures**: median minutes per report, corrections per report, eval pass rate, trigger accuracy on 20 prompts, number of active users.
- **Decision rule**: keep and expand if time per report drops by at least 30 % with no increase in corrections; revise if corrections rise; withdraw if a wrong flag ever leads to discarding good data.
- **Report**: a short §IMPACT.md§ in the repository with the numbers and two example reports.

@ex
A new model version is released. Write the maintenance checklist you will run on your skill library, and describe one change you might make to a skill because the new model is more capable.
@hint
Think about evals, triggering, outdated fields or tool versions, and instructions that were only there to compensate for an older model's weaknesses.
@sol
Checklist:
1. Rerun every eval set and the trigger lists; compare with the stored results of the previous model.
2. Read the release notes and the skills docs for changed fields, tool versions or limits.
3. Update API snippets (model ID, tool version) and the plugin version; add a CHANGELOG entry.
4. Look for failures that are new and fix those skills first.
5. Look for scaffolding that is no longer needed.
Example change: an old skill spelled out ten micro-steps for writing the Notes section because an earlier model often skipped flags. If the new model passes the eval set with a short instruction plus the checklist, replace the micro-steps with one sentence that explains the goal, and keep the checklist. Rerun the evals to confirm before releasing.

@project
Build a **portfolio-grade skill library** in your domain. Publish a public repository that is also a Claude Code marketplace, with one plugin containing three to five focused skills that encode real procedures from your work (for example FASTQ QC, sample-sheet validation, GEO/ENA submission checklist, protocol formatting). Each skill needs: a precise description, bundled scripts where results must be exact, references for rare details, a trigger list, a three-to-five-case eval set with assertions, and a security note listing what the skill reads, writes and runs. Add CI that runs the frontmatter validator, a changelog with tagged releases, and an §IMPACT.md§ with before/after measurements from at least one real user (you count). Finish with a short README section written for employers: what problem each skill solves and what evidence shows it works.

@res docs | Plugins overview (Claude Code docs) | https://code.claude.com/docs/en/plugins | Plugin structure, manifest and local testing with --plugin-dir.
@res docs | Create a marketplace (Claude Code docs) | https://code.claude.com/docs/en/plugin-marketplaces | marketplace.json schema, sources, and how users add marketplaces.
@res docs | Using Agent Skills with the API | https://platform.claude.com/docs/en/build-with-claude/skills-guide | Uploading custom skills, attaching them to requests and current limits.
@res docs | Skills for enterprise (Claude platform docs) | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise | Governance, review and security for organisations deploying skills.
@res practice | Claude cookbooks: skills | https://github.com/anthropics/claude-cookbooks/tree/main/skills | Runnable notebooks that use skills through the API.
@res practice | Official plugin marketplace (anthropics/claude-plugins-official) | https://github.com/anthropics/claude-plugins-official | Real plugin manifests and marketplace layout to learn from.
@res paper | Lost in the Middle: How Language Models Use Long Contexts | https://arxiv.org/abs/2307.03172 | Evidence that long contexts are used unevenly, a reason to keep skills short and load on demand.
@res book | AI Engineering (Chip Huyen, O'Reilly 2025) | https://huyenchip.com/books/ | Evaluation, prompt design and deployment of AI applications, in depth.

@check I packaged skills as a plugin and tested it locally with --plugin-dir
@check I published a marketplace that a colleague can add and install from
@check I called a custom skill through the API and know the container's limits
@check I audit every third-party skill (files, network calls, deletions, secrets, injections) before installing it
@check My skill library has owners, pull-request review, CI validation and versioned releases
@check I measured the impact of at least one skill against a baseline
@check I have a maintenance checklist that I run when models or tools change
@check I can explain my skills to an employer as evidence of encoded domain expertise
`
}
});
