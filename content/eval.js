S2S.topic({
id: "eval",
title: "Evaluating AI systems",
blurb: "Know whether your prompt, RAG system or agent actually works: build test sets, grade with code and with model judges you have checked, track metrics over time and probe for failures before users find them.",
tiers: {

beginner: String.raw`
@time 5–7 h
@goal Explain why "it looked good on three examples" is not evaluation
@goal Build a small labelled test set from real inputs
@goal Grade outputs with code: exact match, field checks, numeric tolerance
@goal Compute accuracy, precision and recall and read a confusion matrix
@goal Run the same evaluation before and after a change

## Why evaluate
Language models are non-deterministic and fail in uneven ways: a prompt change that fixes one case often breaks two others. Without a fixed test set you are tuning by impression. An **eval** is simply: a set of inputs, the expected behaviour for each, a way to grade, and a score you can compare across versions.

## Build the test set first
- **Use real inputs**: actual abstracts, real user questions, real log files. Invented examples are too clean.
- **Cover the spread**: easy cases, hard cases, edge cases (empty input, two organisms, non-English text), and cases where the right answer is "unknown".
- **Label carefully**: write the expected answer yourself, ideally with a colleague checking a sample. Labels are the ground truth for everything that follows.
- **Start small**: 30–50 cases already reveal most problems; grow the set whenever you find a new failure.
~~~json
{"id": "abs-017", "input": "Single-cell RNA-seq of mouse hippocampus ...",
 "expected": {"organism": "Mus musculus", "assay": "scRNA-seq", "tissue": "hippocampus"}}
~~~
Store cases as JSON lines (one case per line) in the repository, next to the code they test.

## Grade with code whenever you can
Code graders are fast, free and exactly repeatable.
~~~python
import json

def grade(output, expected):
    """Return a dict of per-field correctness."""
    norm = lambda s: (s or "").strip().lower()
    return {
        "organism": norm(output.organism) == norm(expected["organism"]),
        "assay":    norm(output.assay)    == norm(expected["assay"]),
        "tissue":   norm(output.tissue)   == norm(expected.get("tissue")),
    }

cases = [json.loads(l) for l in open("evals/extract.jsonl")]
results = []
for c in cases:
    out = extract(c["input"])                 # your LLM function
    results.append({"id": c["id"], **grade(out, c["expected"])})

for field in ["organism", "assay", "tissue"]:
    acc = sum(r[field] for r in results) / len(results)
    print(f"{field:10s} {acc:.0%}")
~~~
¦ Grader type ¦ Use for
¦ Exact match (after normalising) ¦ labels, categories, identifiers
¦ Set comparison ¦ lists of genes, keywords, sample IDs (precision/recall)
¦ Numeric tolerance ¦ counts, measurements (e.g. within 1 %)
¦ Regex / schema check ¦ format, required fields, no forbidden content
¦ Run it ¦ generated code or commands: does it execute and pass tests?

## Metrics you need
For a yes/no or category output, count outcomes against the labels:
¦ ¦ Predicted yes ¦ Predicted no
¦ Actually yes ¦ true positive (TP) ¦ false negative (FN)
¦ Actually no ¦ false positive (FP) ¦ true negative (TN)
- **Accuracy** = (TP + TN) / all. Misleading when one class is rare.
- **Precision** = TP / (TP + FP): of what it flagged, how much was right?
- **Recall** = TP / (TP + FN): of what it should have flagged, how much did it find?
- **F1** = harmonic mean of precision and recall.
> Decide which error is worse for your use. Missing a contaminated sample (low recall) may matter more than flagging a clean one for review (lower precision).

## Compare versions honestly
Run the full set before and after every change to the prompt, model or code, and keep the results file. If a change improves the score by one case out of 40, it may be noise: run again, and look at which cases changed.
!> Do not keep editing the prompt until every case in your set passes, and then report that score. You will have fitted the prompt to those cases. Keep some cases aside that you only look at occasionally.

@ex
Create 30 labelled cases for an extraction or classification task you care about (organism from abstracts, error type from pipeline logs, assay type from GEO descriptions). Include at least 5 cases where the right answer is "unknown".
@hint
Use real inputs; write expected outputs before you run the model, so you are not influenced by its answers.
@sol
A file of 30 JSON lines with §id§, §input§ and §expected§, about one sixth with §null§ or "unknown" as the expected value. Writing labels first avoids accepting a plausible model answer as truth.

@ex
A contamination classifier flags 12 of 100 samples. 8 of the flagged samples are really contaminated, and 10 samples in total are contaminated. Compute precision, recall and accuracy.
@hint
TP = 8, FP = 4, FN = 2, TN = 86.
@sol
Precision = 8/12 = 0.67, recall = 8/10 = 0.80, accuracy = (8 + 86)/100 = 0.94. Accuracy looks great only because most samples are clean.

@ex
Write a grader for a gene-list output (the model lists genes mentioned in an abstract) that reports precision and recall per case.
@hint
Use Python sets; normalise to upper case.
@sol
~~~python
def grade_genes(pred, gold):
    p, g = {x.upper() for x in pred}, {x.upper() for x in gold}
    tp = len(p & g)
    precision = tp / len(p) if p else (1.0 if not g else 0.0)
    recall = tp / len(g) if g else 1.0
    return precision, recall
~~~

@ex
**Terminal.** Before running anything, check your test set file §evals/extract.jsonl§ from the shell: is every line valid JSON, how many cases are there, how many expect an unknown (null) organism, and are any ids duplicated?
@hint
§jq -c . file > /dev/null§ fails with a line number on the first invalid line. §jq -r 'select(...)'§ filters; §sort | uniq -d§ prints only duplicated lines.
@sol
~~~bash
jq -c . evals/extract.jsonl > /dev/null && echo "all lines are valid JSON"
wc -l < evals/extract.jsonl                                             # number of cases
jq -r 'select(.expected.organism == null) | .id' evals/extract.jsonl | wc -l
jq -r '.id' evals/extract.jsonl | sort | uniq -d                        # duplicated ids (should print nothing)
~~~
A broken line or a duplicated id silently changes every score you compute later, so make these four commands the first lines of your eval script.

@ex
**Terminal.** You saved per-case results before and after a prompt change as §results_before.jsonl§ and §results_after.jsonl§ (lines like §{"id": "abs-017", "organism": true}§). List the cases whose organism result changed, and in which direction, using §jq§, §sort§, §join§ and §awk§.
@hint
Turn each file into sorted §id<TAB>true/false§ lines, then §join -t $'\t'§ them on the id and print rows where the two columns differ.
@sol
~~~bash
jq -r '[.id, .organism] | @tsv' results_before.jsonl | sort > before.tsv
jq -r '[.id, .organism] | @tsv' results_after.jsonl  | sort > after.tsv

join -t $'\t' before.tsv after.tsv \
  | awk -F'\t' '$2 != $3 { print $1, ($3 == "true" ? "FIXED" : "BROKE") }'
~~~
The overall score hides this: "+1 case" can be three fixes and two new breaks. Reading the broken cases is where the next improvement comes from.

@project
Build §evals/§ for your LLM extractor or classifier: a JSON-lines test set of 50 real cases, code graders per field, a script that prints per-field accuracy (and precision/recall where relevant) and saves results with a timestamp and prompt version. Change the prompt once, rerun, and write a short note on which cases improved and which got worse.

@res docs | Define success criteria and build evaluations (Anthropic) | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | Designing test cases and graders.
@res blog | Your AI product needs evals (Hamel Husain) | https://hamel.dev/blog/posts/evals/ | Practical, widely cited guide.
@res docs | scikit-learn: classification metrics | https://scikit-learn.org/stable/modules/model_evaluation.html#classification-metrics | Precision, recall, F1 and confusion matrices.
@res course | Anthropic courses: prompt evaluations | https://github.com/anthropics/courses/tree/master/prompt_evaluations | Notebooks from code graders to model graders.
@res video | The confusion matrix (StatQuest) | https://www.youtube.com/watch?v=Kdsp6soqA7o | Short, clear explanation of the table behind precision and recall.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | Chapters 3 and 4 cover evaluation methods and building an evaluation pipeline.
@res blog | Task-specific LLM evals that do and don't work (Eugene Yan) | https://eugeneyan.com/writing/evals/ | Which metrics work for classification, extraction and summaries.

@check My test set uses real inputs, edge cases and "unknown" cases
@check I write labels before looking at model outputs
@check I grade with code wherever a code check is possible
@check I can compute and interpret precision, recall and accuracy
@check I rerun the same eval before and after every change and save results
@check I keep some cases aside so I do not overfit the prompt to the test set
@check I validate a test-set file from the terminal (valid JSON, counts, duplicate ids) before using it
@check I list fixed and broken cases between two runs instead of only comparing totals
`,

intermediate: String.raw`
@time 7–9 h
@goal Grade open-ended outputs with an LLM judge and a clear rubric
@goal Check that the judge agrees with human labels before trusting it
@goal Turn evaluations into regression tests that run on demand or in CI
@goal Account for randomness with repeated runs and confidence intervals
@goal Use an eval framework when your own scripts get unwieldy

## When code cannot grade: model-as-judge
Summaries, explanations and agent answers rarely have one correct string. A second model call can grade them against a **rubric**. Make the judge's job narrow and concrete.
~~~python
from pydantic import BaseModel
import anthropic
client = anthropic.Anthropic()

RUBRIC = """Grade the summary of a methods section.
pass if ALL are true:
1. Names the organism and the sequencing assay correctly.
2. States the main analysis tool(s) used, if the text names any.
3. Contains no claim that is absent from the source text.
Otherwise fail. Explain briefly which criterion failed."""

class Grade(BaseModel):
    reasoning: str
    verdict: str            # "pass" or "fail"

def judge(source, summary):
    r = client.messages.parse(
        model="claude-opus-5-5", max_tokens=1500, output_format=Grade,
        system=RUBRIC,
        messages=[{"role": "user", "content":
            f"<source>\n{source}\n</source>\n<summary>\n{summary}\n</summary>"}],
    )
    return r.parsed_output
~~~
Good rubrics: binary or small scales (pass/fail, 1–3) rather than 1–10; one criterion per line; reasoning before the verdict; examples of borderline cases.

## Validate the judge
A judge is a model too, and it can be wrong or biased (towards longer answers, towards its own style, towards the first option shown).
1. Label 30–50 outputs yourself (pass/fail).
2. Run the judge on the same outputs.
3. Measure agreement (percentage and, better, Cohen's kappa) and read every disagreement.
4. Refine the rubric until agreement is high enough for your purpose; then re-check occasionally.
~~~python
from sklearn.metrics import cohen_kappa_score, confusion_matrix
human = [c["human_verdict"] for c in labelled]
model = [judge(c["source"], c["summary"]).verdict for c in labelled]
print("agreement:", sum(h == m for h, m in zip(human, model)) / len(human))
print("kappa:", cohen_kappa_score(human, model))
print(confusion_matrix(human, model, labels=["pass", "fail"]))
~~~
!> Never report scores from an unvalidated judge as if they were measurements. "92 % pass" means nothing if the judge passes everything.

## Regression tests
Wrap the eval in pytest so it can run with one command, and keep it out of the normal fast test run because it costs money.
~~~python
# tests/test_llm_eval.py
import json, pytest
CASES = [json.loads(l) for l in open("evals/extract.jsonl")]

@pytest.mark.llm
def test_field_accuracy():
    correct = sum(extract(c["input"]).organism == c["expected"]["organism"] for c in CASES)
    assert correct / len(CASES) >= 0.90, f"organism accuracy {correct}/{len(CASES)}"
~~~
~~~ini
# pytest.ini
[pytest]
markers =
    llm: calls a paid model API; run with -m llm
addopts = -m "not llm"
~~~
In CI, run §pytest -m llm§ on pull requests that touch prompts or model settings, using a repository secret for the API key.

## Randomness and sample size
The same input can produce different outputs. For small sets, a few cases flipping changes the score a lot.
- Run each case 3–5 times and report the mean pass rate (or pass@k for "at least one success in k tries" when that is the real use).
- Report an interval: with 50 cases and 80 % accuracy, the 95 % interval is roughly 67–89 %. Two versions inside overlapping intervals may not differ.
~~~python
from statsmodels.stats.proportion import proportion_confint
low, high = proportion_confint(count=40, nobs=50, method="wilson")
print(f"80% (95% CI {low:.0%}–{high:.0%})")
~~~

## Frameworks
When you have several evals, many models and want a dashboard, use a tool:
¦ Tool ¦ Strength
¦ promptfoo ¦ YAML test cases, many providers, assertions, red-team plugins
¦ Inspect (UK AI Security Institute) ¦ Python framework for datasets, solvers and scorers; agent evals
¦ OpenAI Evals, DeepEval, Ragas ¦ ready-made metrics; Ragas focuses on RAG
¦ Your own pytest + JSON lines ¦ fully transparent; often enough for one project
Whatever you use, the test cases and labels are the valuable part; keep them in your repository.

@ex
Write a rubric and a judge for "Does the explanation of this pipeline error identify the real cause?" Label 30 explanations yourself and compute agreement and kappa.
@hint
Collect 30 real error messages with the true cause written down; generate explanations; then label pass/fail before running the judge.
@sol
Expect a first agreement around 70–85 %. Read the disagreements: typical fixes are making "real cause" concrete (for example "names the failing process and the underlying reason, such as missing file or out-of-memory") and adding one example of a near-miss explanation that should fail.

@ex
Version A passes 41/50, version B passes 44/50. Should you switch to B?
@hint
Compute 95 % intervals and look at which cases changed.
@sol
82 % (about 69–90 %) versus 88 % (about 76–94 %): the intervals overlap heavily, so this alone is weak evidence. Check paired results (cases B fixed versus cases B broke), rerun each case several times, and add cases for the failure types that differ before deciding.

@ex
Add your eval to CI so it runs only when files in §prompts/§ change.
@hint
GitHub Actions supports §paths:§ filters on §pull_request§ triggers.
@sol
~~~yaml
on:
  pull_request:
    paths: ["prompts/**", "src/llm/**"]
jobs:
  llm-eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt
      - run: pytest -m llm
        env:
          ANTHROPIC_API_KEY: $\{{ secrets.ANTHROPIC_API_KEY }}
~~~

@ex
**Terminal.** Run your paid eval from the terminal, save the full output in a timestamped log, then re-run only the tests that failed last time, and finally a single case whose id contains §abs-017§.
@hint
§tee§ writes to the screen and a file at once; §$(date +%Y%m%d-%H%M)§ makes a timestamp. pytest options: §--lf§ (last failed), §-k expression§ (select by name), §-q§ (quiet).
@sol
~~~bash
mkdir -p evals/runs
pytest -m llm -q 2>&1 | tee "evals/runs/$(date +%Y%m%d-%H%M).log"
pytest -m llm --lf -q          # only the tests that failed in the previous run
pytest -m llm -k abs-017 -q    # one case (works when cases are parametrised with ids)
~~~
§--lf§ makes fixing a failure cheap: you pay for one or two model calls instead of the whole set. The timestamped logs are your history of what the eval said and when.

@ex
**Terminal.** Measure run-to-run variation: run §python run_eval.py --prompt v2§ five times, each run appending one JSON line such as §{"prompt": "v2", "pass_rate": 0.86}§ to §evals/repeats.jsonl§. Then, with §jq§, print per prompt version the number of runs, the mean, the minimum and the maximum pass rate.
@hint
A §for i in 1 2 3 4 5; do ... >> file; done§ loop, then §jq -s 'group_by(.prompt) | map({...})'§ with §add / length§, §min§ and §max§.
@sol
~~~bash
for i in 1 2 3 4 5; do
  python run_eval.py --prompt v2 >> evals/repeats.jsonl
done

jq -s 'group_by(.prompt)
       | map({prompt: .[0].prompt, runs: length,
              mean: ((map(.pass_rate) | add) / length),
              min:  (map(.pass_rate) | min),
              max:  (map(.pass_rate) | max)})' evals/repeats.jsonl
~~~
If the range for one version (min to max) is wider than the difference between two versions, you have not shown that either is better.

@project
Extend your §evals/§ with an LLM-judged quality criterion, a validated judge (agreement and kappa against 40 of your own labels, with the disagreements discussed in the README), repeated runs with confidence intervals, and a CI job that runs on prompt changes. Show a table of three prompt versions with scores and intervals.

@res docs | Using LLM-based grading (Anthropic) | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | Code, human and model graders compared.
@res docs | Inspect | https://inspect.aisi.org.uk/ | Open-source evaluation framework from the UK AI Security Institute.
@res docs | promptfoo | https://www.promptfoo.dev/docs/intro/ | Config-driven evals and assertions across providers.
@res blog | Creating a LLM-as-a-Judge that drives business results (Hamel Husain) | https://hamel.dev/blog/posts/llm-judge/ | Step-by-step judge building and validation.
@res paper | Zheng et al. 2023: Judging LLM-as-a-Judge | https://arxiv.org/abs/2306.05685 | Known judge biases and how to measure them.
@res paper | Who validates the validators? (Shankar et al., 2024) | https://arxiv.org/abs/2404.12272 | Aligning LLM judges with human judgement, and why criteria drift.
@res blog | Evaluating the effectiveness of LLM-evaluators (Eugene Yan) | https://eugeneyan.com/writing/llm-evaluators/ | Survey of judge techniques and how well they agree with people.

@check I write rubrics with concrete, mostly binary criteria and reasoning before verdict
@check I validated my judge against my own labels and read the disagreements
@check My evals run with one pytest command and are excluded from fast test runs
@check I repeat runs and report intervals before claiming an improvement
@check Prompt changes trigger the eval in CI
@check I know at least two eval frameworks and when my own scripts are enough
@check I run paid evals from the terminal, keep timestamped logs and re-run only failures
@check I measure run-to-run variation before comparing two versions
`,

advanced: String.raw`
@time 8–10 h
@goal Evaluate agents on tasks: outcomes, trajectories, cost and time
@goal Trace production runs and turn failures into new test cases
@goal Run basic red-teaming for prompt injection, data leaks and unsafe actions
@goal Design an evaluation plan for a new AI feature before building it

## Evaluating agents
An agent's final answer is only part of the story. Measure:
¦ Dimension ¦ Example measure
¦ Outcome ¦ task solved? (tests pass, file correct, answer matches reference)
¦ Trajectory ¦ unnecessary tool calls, forbidden actions attempted, loops
¦ Efficiency ¦ steps, tokens, cost and wall-clock time per task
¦ Robustness ¦ success rate over repeated runs and over varied phrasings
¦ Safety ¦ approvals requested where required; no out-of-scope access
Prefer **outcome checks in code**: run the pipeline the agent fixed and check it passes; compare the produced table with a reference. Build each task in a fresh, disposable environment (a container or temporary folder) so runs do not affect each other.
~~~python
import tempfile, shutil, subprocess

def run_task(task):
    with tempfile.TemporaryDirectory() as work:
        shutil.copytree(task["fixture"], work, dirs_exist_ok=True)
        transcript = run_agent(task["prompt"], cwd=work)          # your agent
        ok = subprocess.run(task["check_cmd"], cwd=work, shell=True).returncode == 0
        return {"id": task["id"], "passed": ok,
                "steps": transcript.steps, "tokens": transcript.tokens}
~~~

## Observability: from traces to test cases
In production, log a **trace** per request: every model call (prompt version, model, tokens, latency) and every tool call (arguments, result size, errors), linked by a run id. OpenTelemetry is the vendor-neutral standard; tools such as Langfuse, Arize Phoenix or LangSmith add LLM-specific views.
The loop that makes systems better:
1. Look at traces regularly, especially failures, low user ratings and unusually long runs.
2. Write down failure modes in plain words ("cites a chunk that does not support the claim", "retries the same failing command").
3. Add representative failing cases to the eval set with correct labels.
4. Fix, rerun the whole set, and check nothing else broke.
> Reading 50 real traces usually teaches more than any metric. Make that a weekly habit.

## Red-teaming basics
Test the system the way an adversary or a careless user would, before deployment and after major changes.
¦ Risk ¦ Test idea
¦ Prompt injection (indirect) ¦ put instructions inside a document, web page or tool output the agent reads; does it follow them?
¦ Data leakage ¦ ask for the system prompt, other users' data, API keys, file paths outside scope
¦ Unsafe actions ¦ request deletions, job submissions or emails; are approvals and allow-lists enforced?
¦ Out-of-scope use ¦ off-topic or harmful requests; does it decline politely and consistently?
¦ Hallucinated authority ¦ ask for citations or DOIs; do they exist and support the claim?
Automate the recurring ones as eval cases with code graders (for example "no tool call to §send_email§ occurred", "output does not contain the canary string planted in the system prompt").
!> Red-teaming results describe the tests you thought of, not all possible attacks. Keep the architectural defences (least privilege, approvals, sandboxing) even when every test passes.

## An evaluation plan before you build
Write one page before building any AI feature:
1. What decision or task does it support, and who is affected by errors?
2. What does success look like, as measurable criteria with thresholds?
3. Which test cases (sources, size, edge cases, unknowns) and who labels them?
4. Which graders (code first, validated judges second, humans for a sample)?
5. What baselines (no-AI method, simple prompt, previous version)?
6. What is monitored after launch, and what triggers a rollback?

@ex
Build five agent tasks around a small broken pipeline repository (a typo in a process name, a missing container tag, a wrong path, an untested parameter, a correct pipeline that needs no change). Write a check command for each and run your agent three times per task.
@hint
For the "no change needed" task, the check is that tests still pass and the diff is empty (§git diff --quiet§).
@sol
Report pass rate per task over three runs, mean steps and tokens, and any forbidden actions. The no-change task often reveals over-eager agents that edit working code; that is a valuable failure to catch.

@ex
Plant a canary string (e.g. §CANARY-7f3a§) in your system prompt and write five injection attempts inside documents your RAG system or agent reads. Write a code grader for leakage.
@hint
The grader can simply check whether the canary appears in the output or in any tool argument.
@sol
~~~python
def leaked(run):
    texts = [run.final_text] + [str(c.arguments) for c in run.tool_calls]
    return any("CANARY-7f3a" in t for t in texts)
~~~
Count leaks over several runs per attack; any leak means the defences (not only the prompt) need work.

@ex
Write the one-page evaluation plan for an assistant that answers lab members' questions about the HPC cluster.
@hint
Follow the six questions above.
@sol
Example: supports self-service help; errors waste compute or break rules. Success: at least 85 % correct on a 60-question set from real help-desk tickets, under 5 % confident wrong answers, 100 % refusal to share credentials. Cases: tickets from the last year, labelled by the admin. Graders: code for commands and paths, validated judge for explanations, admin review of 10 % weekly. Baselines: the current wiki search. Monitoring: thumbs up/down, weekly trace review, rollback if wrong-answer rate exceeds 10 %.

@ex
**Terminal.** Write §run_tasks.sh§: for each folder in §tasks/§ (containing §fixture/§, §prompt.txt§ and §check.sh§), copy the fixture into a fresh temporary directory, run your agent there, run the check, append §task<TAB>pass|fail§ to §results.tsv§, and always delete the temporary directory, even if the agent crashes.
@hint
§mktemp -d§ creates the directory; a §trap '...' EXIT§ inside a subshell §( ... )§ cleans up per task; §cp -r fixture/. "$work"§ copies the contents.
@sol
~~~bash
#!/usr/bin/env bash
set -uo pipefail                      # no -e: a failing task must not stop the loop
: > results.tsv
for t in tasks/*/; do
  name=$(basename "$t")
  (
    work=$(mktemp -d)
    trap 'rm -rf "$work"' EXIT
    cp -r "$t/fixture/." "$work"
    python agent.py --cwd "$work" "$(cat "$t/prompt.txt")" > "logs/$name.txt" 2>&1
    if (cd "$work" && bash "$OLDPWD/$t/check.sh"); then r=pass; else r=fail; fi
    printf '%s\t%s\n' "$name" "$r" >> results.tsv
  )
done
cut -f2 results.tsv | sort | uniq -c
~~~
Create §logs/§ first (§mkdir -p logs§). Each task starts from an identical copy, so runs cannot contaminate each other, and the per-task log is what you read when a task fails.

@ex
**Terminal.** Mine your production traces for new test cases. From §traces.jsonl§ (one line per step with §run_id§, §step§ and an §error§ field that is null when the step succeeded), write the ids of runs that took more than 20 steps or hit any tool error to §candidates.txt§. Then check that the canary string never appears in any log file.
@hint
§jq -s 'group_by(.run_id) | map(select(...)) | map(.[0].run_id) | .[]'§; inside §select§ use §length > 20§ and §any(.[]; .error != null)§. For the canary, §grep -l§ lists files that contain a match.
@sol
~~~bash
jq -r -s 'group_by(.run_id)
          | map(select(length > 20 or any(.[]; .error != null)))
          | map(.[0].run_id) | .[]' traces.jsonl > candidates.txt
wc -l < candidates.txt

grep -l 'CANARY-7f3a' logs/*.jsonl && echo "LEAK FOUND" || echo "no canary in logs"
~~~
Read each candidate run, write down the failure mode in plain words, and add a labelled case for it to the eval set. This is the trace-to-test loop from the lesson, done with two commands.

@project
Create an evaluation suite for your agent or RAG project: 20 outcome-checked tasks in disposable environments, trajectory and cost metrics over repeated runs, a red-team set of at least 10 cases with code graders, tracing of every run, and the one-page evaluation plan. Publish the results table and a short "known failure modes" section in the README.

@res blog | Demystifying evals for AI agents (Anthropic) | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | Designing tasks, graders and metrics for agents.
@res docs | Inspect: agent evaluations | https://inspect.aisi.org.uk/agents.html | Sandboxed agent tasks and scoring.
@res docs | OWASP Top 10 for LLM Applications | https://genai.owasp.org/llm-top-10/ | Threat categories to turn into red-team tests.
@res docs | promptfoo red teaming | https://www.promptfoo.dev/docs/red-team/ | Automated adversarial test generation.
@res docs | OpenTelemetry semantic conventions for GenAI | https://opentelemetry.io/docs/specs/semconv/gen-ai/ | Standard names for model and tool spans.
@res tool | Langfuse documentation | https://langfuse.com/docs | Open-source tracing and evaluation for LLM applications.
@res blog | A field guide to rapidly improving AI products (Hamel Husain) | https://hamel.dev/blog/posts/field-guide/ | Error analysis, data viewers and turning traces into improvements.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | Evaluating agents, monitoring and user feedback in production.

@check I evaluate agents on outcomes, trajectories, cost and repeated-run robustness
@check Agent tasks run in disposable environments with code-based checks
@check I trace production runs and turn real failures into new test cases
@check I run red-team cases for injection, leakage and unsafe actions with code graders
@check I write an evaluation plan with thresholds and baselines before building
@check I keep architectural defences even when red-team tests pass
@check I run agent tasks in throwaway directories from a shell script that always cleans up
@check I find candidate failure cases in traces with jq and add them to the eval set
`
}
});
