S2S.topic({
id: "sdk",
title: "Building agents",
blurb: "Go from a single model call to an agent that plans, calls tools and checks its work: the agent loop, good tool design, MCP servers, agent SDKs, guardrails and human approval.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Tell a workflow from an agent and choose the simpler one when it is enough
@goal Name the common workflow patterns and when each fits
@goal Write the agent loop yourself: call, run tools, return results, repeat
@goal Design a small tool with a clear name, description and schema
@goal Put a hard limit on steps and cost

## Workflow or agent?
A **workflow** is code you write that calls a model at fixed points: extract, then classify, then summarise. An **agent** is a loop in which the **model** decides which tool to call next and when it is finished. Agents handle open-ended tasks but cost more, take longer and are harder to test. Start with the simplest thing that works:
1. A single call with a good prompt.
2. A workflow of a few calls.
3. An agent, only when the number and order of steps truly cannot be known in advance.

### Workflow patterns worth knowing
¦ Pattern ¦ What it is ¦ Bioinformatics example
¦ Prompt chaining ¦ fixed sequence, output of one call feeds the next ¦ extract methods from a paper, then turn them into a Nextflow params file
¦ Routing ¦ a cheap call classifies input and sends it to a specialised prompt ¦ route a help-desk question to "pipeline error", "statistics" or "access request"
¦ Parallelisation ¦ several calls on parts of the input, results combined ¦ summarise 40 abstracts at once, then merge
¦ Orchestrator–workers ¦ a model splits a task, workers do parts, the orchestrator combines ¦ review each module of a pipeline, then write one report
¦ Evaluator–optimiser ¦ one call writes, another critiques, repeat ¦ draft a methods section, check it against the actual parameters, revise
These names come from Anthropic's "Building effective agents" post, which is the best short read on the subject.

## The agent loop
~~~python
import json, subprocess, anthropic
client = anthropic.Anthropic()

TOOLS = [{
    "name": "count_reads",
    "description": ("Count reads in a gzipped FASTQ file in the data/ folder. "
                    "Returns an integer. Use for questions about sequencing depth."),
    "input_schema": {
        "type": "object",
        "properties": {"filename": {"type": "string", "description": "file name inside data/, e.g. S01_R1.fastq.gz"}},
        "required": ["filename"],
        "additionalProperties": False,
    },
}, {
    "name": "list_files",
    "description": "List FASTQ files in the data/ folder.",
    "input_schema": {"type": "object", "properties": {}, "additionalProperties": False},
}]

def run(name, args):
    import os, gzip
    if name == "list_files":
        return "\n".join(sorted(f for f in os.listdir("data") if f.endswith(".fastq.gz")))
    if name == "count_reads":
        path = os.path.join("data", os.path.basename(args["filename"]))   # stay inside data/
        with gzip.open(path, "rt") as fh:
            return str(sum(1 for _ in fh) // 4)
    raise ValueError(f"unknown tool {name}")

messages = [{"role": "user", "content": "Which sample has the fewest reads?"}]
for step in range(10):                                   # hard step limit
    r = client.messages.create(model="claude-opus-5-5", max_tokens=4000,
                               tools=TOOLS, messages=messages)
    messages.append({"role": "assistant", "content": r.content})
    if r.stop_reason != "tool_use":
        break
    results = []
    for b in r.content:
        if b.type == "tool_use":
            print("->", b.name, b.input)
            try:
                results.append({"type": "tool_result", "tool_use_id": b.id, "content": run(b.name, b.input)})
            except Exception as e:
                results.append({"type": "tool_result", "tool_use_id": b.id,
                                "content": f"Error: {e}", "is_error": True})
    messages.append({"role": "user", "content": results})

print("".join(b.text for b in r.content if b.type == "text"))
~~~
That is the whole idea. Frameworks only wrap this loop.

## Designing tools
Tools are an interface for a model, so design them the way you would design a function for a new colleague who cannot ask you questions.
- **Few, meaningful tools** beat many tiny ones. §count_reads(filename)§ is better than §open_file§ + §read_line§ + §count§.
- **Descriptions say when to use it, what it returns, units and limits.**
- **Inputs are validated** by your code (paths stay inside a folder, numbers are in range).
- **Errors are informative**: "File S99_R1.fastq.gz not found; available: S01..S12" lets the model recover.
- **Outputs are short**: return the answer, not 50 MB of log. Truncate and say you did.
!> A tool runs with **your** permissions. A tool that runs arbitrary shell commands lets the model (and anyone who can inject text into its input) do anything you can do. Start with narrow, read-only tools.

@ex
Add a §read_qc_summary(sample)§ tool that returns the first 20 lines of §qc/<sample>_fastqc.txt§. Ask the agent "Which samples failed per-base quality?" and watch the tool calls.
@hint
Validate §sample§ with a regular expression like §^S\d{2}$§ before building the path.
@sol
~~~python
import re
def read_qc_summary(sample):
    if not re.fullmatch(r"S\d{2}", sample):
        raise ValueError("sample must look like S01")
    with open(f"qc/{sample}_fastqc.txt") as fh:
        return "".join(fh.readlines()[:20])
~~~
Add its schema to §TOOLS§ and a branch in §run§. Expect a §list_files§ call followed by several §read_qc_summary§ calls, possibly in parallel.

@ex
Which of these tasks needs an agent, and which a workflow? (a) Summarise each of 200 abstracts in three sentences. (b) Find why last night's pipeline run failed by reading logs and config files. (c) Convert a sample sheet from one format to another.
@hint
Can you write the sequence of steps in advance?
@sol
(a) workflow (parallel single calls), (c) plain code or one call, (b) a good agent case: the files to read depend on what earlier files reveal.

@ex
Your agent sometimes loops forever calling §list_files§. Give two fixes.
@hint
One in the loop code, one in the tool or prompt.
@sol
Keep the hard step limit (and stop with a clear message when it is hit), and make the tool result more useful, for example include file sizes so the model does not need to look again, or state in the system prompt that the file list does not change during the task.

@ex
**Terminal.** Before you hand a task to an agent, make sure you can do it yourself, otherwise you cannot check its answer. Answer "Which sample has the fewest reads?" for §data/*.fastq.gz§ with one shell loop, printing a tab-separated table sorted by read count.
@hint
Loop over the files, count lines with §zcat ... | wc -l§, divide by 4 with §$(( ))§, print §name<TAB>count§ with §printf§, then §sort -t$'\t' -k2,2n§.
@sol
~~~bash
for f in data/*.fastq.gz; do
  n=$(( $(zcat "$f" | wc -l) / 4 ))
  printf '%s\t%d\n' "$(basename "$f")" "$n"
done | sort -t$'\t' -k2,2n | head -3
~~~
Keep this output: it is the ground truth you compare the agent's answer against. An agent you cannot verify is an agent you cannot trust.

@ex
**Terminal.** Give your agent script a command-line interface (§python depth_agent.py --max-steps 10 "question"§) and make it append every tool call as one JSON line (§step§, §tool§, §input§) to §agent_log.jsonl§. Then, with §jq§, count calls per tool and find calls that were repeated with identical input (a sign of looping).
@hint
Open the log file in append mode and write §json.dumps({...}) + "\n"§ for each §tool_use§ block. For repeats, turn each line into a compact §[tool, input]§ pair and use §sort | uniq -d§.
@sol
~~~python
import argparse, json
p = argparse.ArgumentParser()
p.add_argument("question")
p.add_argument("--max-steps", type=int, default=10)
a = p.parse_args()

messages = [{"role": "user", "content": a.question}]
with open("agent_log.jsonl", "a") as log:
    for step in range(a.max_steps):
        r = client.messages.create(model="claude-opus-5-5", max_tokens=4000,
                                   tools=TOOLS, messages=messages)
        messages.append({"role": "assistant", "content": r.content})
        if r.stop_reason != "tool_use":
            break
        results = []
        for b in r.content:
            if b.type == "tool_use":
                log.write(json.dumps({"step": step, "tool": b.name, "input": b.input}) + "\n")
                results.append({"type": "tool_result", "tool_use_id": b.id,
                                "content": run(b.name, b.input)})
        messages.append({"role": "user", "content": results})
~~~
~~~bash
jq -r '.tool' agent_log.jsonl | sort | uniq -c | sort -nr     # calls per tool
jq -c '[.tool, .input]' agent_log.jsonl | sort | uniq -d       # repeated identical calls
~~~
In a real script, also catch tool errors as in the lesson so one bad call does not crash the run.

@project
Build §depth_agent.py§: an agent with three read-only tools over a folder of FASTQ and FastQC outputs (list files, count reads, read QC summary). It must answer questions such as "Which samples have under 10 million reads or failed adapter content?", print every tool call, stop after 15 steps, and report total tokens. Write in the README which parts could be a plain workflow instead.

@res blog | Building effective agents (Anthropic) | https://www.anthropic.com/engineering/building-effective-agents | Workflows vs agents and the five patterns.
@res docs | Tool use overview | https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview | Defining tools and the request–result loop.
@res blog | Writing effective tools for agents (Anthropic) | https://www.anthropic.com/engineering/writing-tools-for-agents | How to design and test tools.
@res course | Hugging Face Agents Course | https://huggingface.co/learn/agents-course/unit0/introduction | Free, framework-neutral introduction to agents.
@res video | Tips for building AI agents (Anthropic) | https://www.youtube.com/watch?v=LP5OCa20Zpg | Anthropic engineers on when agents help and how to start small.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | Chapter 6 covers agents, tools and planning; the repo has summaries.
@res blog | Agents (Chip Huyen) | https://huyenchip.com/2025/01/07/agents.html | Long, clear essay on tools, planning and failure modes.

@check I can explain the difference between a workflow and an agent
@check I can name five workflow patterns with an example of each
@check I wrote an agent loop by hand with a step limit
@check My tools have clear descriptions, validated inputs and helpful errors
@check I start agents with narrow, read-only tools
@check I print and read every tool call while developing
@check Before giving a task to an agent, I can do it by hand in the terminal so I can check its answer
@check I log tool calls as JSON lines and look for loops with jq
`,

intermediate: String.raw`
@time 8–10 h
@goal Use an SDK tool runner instead of a hand-written loop
@goal Expose your own tools through an MCP server and use them from a client
@goal Add human approval for risky actions
@goal Keep state and memory between steps and sessions deliberately
@goal Add guardrails on inputs, tool arguments and outputs

## Tool runner: let the SDK drive the loop
The Anthropic Python SDK can generate the schema from a typed function and run the loop for you (a beta helper):
~~~python
import anthropic
from anthropic import beta_tool

client = anthropic.Anthropic()

@beta_tool
def count_reads(filename: str) -> str:
    """Count reads in a gzipped FASTQ file inside data/.

    Args:
        filename: file name inside data/, e.g. S01_R1.fastq.gz
    """
    import gzip, os
    with gzip.open(os.path.join("data", os.path.basename(filename)), "rt") as fh:
        return str(sum(1 for _ in fh) // 4)

runner = client.beta.messages.tool_runner(
    model="claude-opus-5-5",
    max_tokens=4000,
    tools=[count_reads],
    messages=[{"role": "user", "content": "How many reads are in S01_R1.fastq.gz?"}],
)
for message in runner:          # one message per turn, until the model is done
    print(message.stop_reason)
~~~
The docstring becomes the description and the type hints become the schema, so write them carefully.

## MCP: tools as a reusable server
The **Model Context Protocol** is an open standard for connecting models to tools and data. You write a server once; any MCP client (Claude Desktop, Claude Code, IDEs, your own agent) can use it.
~~~python
# pip install "mcp[cli]"
# server.py
from mcp.server.fastmcp import FastMCP
import csv

mcp = FastMCP("sample-sheet")

@mcp.tool()
def find_samples(condition: str) -> list[str]:
    """Return sample IDs whose condition column equals the given value."""
    with open("samples.csv") as fh:
        return [r["sample"] for r in csv.DictReader(fh) if r["condition"] == condition]

@mcp.resource("samples://sheet")
def sheet() -> str:
    """The full sample sheet as CSV text."""
    return open("samples.csv").read()

if __name__ == "__main__":
    mcp.run()          # stdio transport by default
~~~
Test it with the MCP Inspector (§mcp dev server.py§), then register it in a client. In Claude Code, for example: §claude mcp add sample-sheet -- python server.py§.
¦ MCP concept ¦ Meaning
¦ Tool ¦ an action the model can call (function with a schema)
¦ Resource ¦ read-only data the client can load into context
¦ Prompt ¦ a reusable prompt template the user can pick
¦ Transport ¦ stdio (local process) or streamable HTTP (remote server)
!> Installing an MCP server means running someone else's code with your permissions and letting its tool descriptions into your model's context. Use servers you trust, pin versions, and read what tools they expose.

## Human in the loop
Put approval on the **action**, not in the prompt. In a manual loop, stop before running a risky tool:
~~~python
RISKY = {"delete_files", "submit_job", "send_email"}

def execute(block):
    if block.name in RISKY:
        print(f"Agent wants to run {block.name} with {block.input}")
        if input("Approve? [y/N] ").strip().lower() != "y":
            return {"type": "tool_result", "tool_use_id": block.id,
                    "content": "The user declined this action.", "is_error": True}
    return {"type": "tool_result", "tool_use_id": block.id, "content": run(block.name, block.input)}
~~~
With the tool runner, put the check inside the tool function itself, because the runner always calls the function.

## State and memory
- **Within a task**: the message list is the state. Keep tool outputs short so it does not overflow.
- **Between tasks**: write what matters to a file or database (a §notes.md§, a JSON of decisions) and give the agent a tool to read it, instead of replaying old conversations.
- **Structured state in your code** (which samples were processed, job IDs) is more reliable than asking the model to remember.

## Guardrails
¦ Where ¦ Examples
¦ Input ¦ reject requests outside the agent's purpose; strip or flag suspicious instructions in documents
¦ Tool arguments ¦ schemas with §strict: True§, path allow-lists, numeric ranges, dry-run flags
¦ Tool permissions ¦ read-only credentials, sandboxed working directory, no network unless needed
¦ Output ¦ validate format, check claims against tool results, block secrets in output
¦ Budget ¦ step limit, token or time budget, stop with a clear message

@ex
Convert your hand-written §depth_agent§ to the tool runner. What did you have to change in your functions?
@hint
The runner builds schemas from type hints and docstrings.
@sol
Each tool became a §@beta_tool§ function with typed arguments, a docstring summary and an §Args:§ section; the manual §TOOLS§ list and the loop disappeared. Validation and error messages still live in the functions.

@ex
Write an MCP server with one tool §gene_info(symbol)§ that reads from a local TSV of gene symbols, chromosomes and descriptions. Connect it to an MCP client and ask a question that needs two genes.
@hint
Copy the FastMCP example; return a dict; use §mcp dev server.py§ to test before connecting.
@sol
~~~python
from mcp.server.fastmcp import FastMCP
import csv
mcp = FastMCP("genes")
GENES = {r["symbol"]: r for r in csv.DictReader(open("genes.tsv"), delimiter="\t")}

@mcp.tool()
def gene_info(symbol: str) -> dict:
    """Chromosome and short description for a human gene symbol (HGNC)."""
    g = GENES.get(symbol.upper())
    return g if g else {"error": f"{symbol} not found"}

if __name__ == "__main__":
    mcp.run()
~~~

@ex
Your agent can submit SLURM jobs. List the guardrails you would add before letting a colleague use it.
@hint
Think about who approves, limits, and what the agent can touch.
@sol
Human approval for every §sbatch§ call showing the full script; an allow-list of partitions and maximum resources (CPUs, memory, time); a working directory it cannot leave; a cap on jobs per session; logging of every submitted job ID; and a read-only tool for checking job status so it does not need broader access.

@ex
**Terminal.** Your MCP server works in the Inspector, but after you add a §print("loaded", len(GENES))§ line for debugging, the client reports that it cannot talk to the server. Why, and how do you fix and re-check it from the terminal?
@hint
With the stdio transport, what travels over the server's standard output?
@sol
With stdio, the client and server exchange protocol messages over the server's **standard output**; any extra §print§ corrupts that stream. Send diagnostics to standard error instead:
~~~python
import sys, logging
logging.basicConfig(stream=sys.stderr, level=logging.INFO)
logging.info("loaded %d genes", len(GENES))     # or print(..., file=sys.stderr)
~~~
~~~bash
mcp dev server.py                               # test again in the Inspector
claude mcp add genes -- python server.py        # register with Claude Code (one example client)
claude mcp list                                 # list configured servers and their status
~~~
The same stdout/stderr discipline you use for command-line tools is a hard requirement here.

@ex
**Terminal.** Your approval prompt uses §input()§. A colleague runs the agent from a cron job (§python agent.py "..." < /dev/null§) and it crashes with §EOFError§ the first time a risky tool is requested. Make approvals safe when no human is at the terminal, and allow pre-approved tools from the command line (§--approve submit_job§).
@hint
§sys.stdin.isatty()§ tells you whether a person is typing. Deny by default; the safe failure is "action declined", not "action run".
@sol
~~~python
import argparse, sys
p = argparse.ArgumentParser()
p.add_argument("question")
p.add_argument("--approve", action="append", default=[],
               help="tool names approved in advance (repeatable)")
args = p.parse_args()

def approved(block):
    if block.name not in RISKY or block.name in args.approve:
        return True
    if not sys.stdin.isatty():                   # nobody there to ask
        print(f"denied {block.name}: no interactive terminal", file=sys.stderr)
        return False
    print(f"Agent wants to run {block.name} with {block.input}", file=sys.stderr)
    return input("Approve? [y/N] ").strip().lower() == "y"
~~~
Return the "user declined" tool result when §approved§ is false, as in the lesson. Pre-approval should be explicit, per tool and visible in the command, so the cron line itself documents what may happen unattended.

@project
Package your lab tools as an MCP server: sample-sheet lookup, read counts, QC summaries and a §submit_job§ tool that only writes a job script and asks for approval before running it. Use it from an MCP client and from your own tool-runner script, and document in the README every tool, its permissions and its guardrails.

@res docs | Model Context Protocol | https://modelcontextprotocol.io/ | Specification, concepts and quickstarts.
@res docs | MCP Python SDK | https://github.com/modelcontextprotocol/python-sdk | FastMCP servers, transports and the Inspector.
@res docs | Anthropic SDK for Python | https://github.com/anthropics/anthropic-sdk-python | Tool runner and helpers; see the README and examples.
@res docs | Strict tool use | https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use | Guaranteed schema-valid tool arguments.
@res course | Anthropic: Introduction to MCP | https://anthropic.skilljar.com/introduction-to-model-context-protocol | Free course with a Python server walkthrough.
@res tool | MCP Inspector | https://github.com/modelcontextprotocol/inspector | Test and debug MCP servers interactively.
@res video | Building Agents with Model Context Protocol (Anthropic workshop) | https://www.youtube.com/watch?v=kQmXtrmQ5Zg | Full workshop on MCP concepts, servers and clients.
@res blog | LLM Powered Autonomous Agents (Lilian Weng) | https://lilianweng.github.io/posts/2023-06-23-agent/ | Planning, memory and tool use, with references to the research.

@check I can use a tool runner and write good docstrings for generated schemas
@check I built and tested an MCP server and connected it to a client
@check Risky actions in my agents need explicit human approval
@check I keep task state in code or files rather than relying on the model's memory
@check I add guardrails at input, tool, permission, output and budget level
@check I only install MCP servers I trust and know what they can do
@check I run and debug MCP servers from the terminal and keep stdout clean for stdio servers
@check My approval prompts deny by default when no human is at the terminal
`,

advanced: String.raw`
@time 10–12 h
@goal Build on a full agent harness (Claude Agent SDK) with built-in tools, permissions and hooks
@goal Manage context in long-running agents
@goal Decide when multiple agents are worth it and design the hand-offs
@goal Deploy an agent safely: sandboxing, secrets, budgets and observability

## Agent harnesses
Writing the loop is easy; writing a good **harness** (file tools, shell, search, permissions, context management, sub-agents, sessions) is a lot of work. Options:
¦ Approach ¦ You write ¦ Good for
¦ Manual loop or SDK tool runner ¦ the tools and (optionally) the loop ¦ narrow agents with your own tools
¦ Claude Agent SDK ¦ a prompt and options; it brings the Claude Code harness and built-in tools ¦ coding, file and research agents you host
¦ Hosted agents (e.g. Claude Managed Agents) ¦ agent configuration and your tool results ¦ when you do not want to host the loop or sandbox
¦ Frameworks (LangGraph, smolagents, OpenAI Agents SDK, Pydantic AI) ¦ graphs or agents in their abstractions ¦ multi-vendor setups, existing team choice

### Claude Agent SDK in a few lines
~~~python
# pip install claude-agent-sdk
import anyio
from claude_agent_sdk import query, ClaudeAgentOptions

async def main():
    options = ClaudeAgentOptions(
        system_prompt="You audit Nextflow pipelines for reproducibility problems.",
        allowed_tools=["Read", "Grep", "Glob"],        # read-only
        cwd="my-pipeline/",
        max_turns=30,
    )
    async for message in query(prompt="List processes without a pinned container.",
                               options=options):
        print(message)

anyio.run(main)
~~~
Check the current SDK documentation for options such as permission modes, hooks (code that runs before or after each tool call, for logging or blocking), MCP servers and sub-agents; these evolve quickly.

## Context management in long runs
Long agent runs fill the context with tool output. Techniques, roughly in order of preference:
- Make tools return less (summaries, counts, the first N lines with a note).
- Let the agent write notes to a file and re-read them (simple, inspectable memory).
- Use sub-agents for reading-heavy sub-tasks so only their conclusions return.
- Use provider features such as server-side compaction or clearing of old tool results.

## Multiple agents: only when needed
Multi-agent systems help when work splits into **independent** parts (search ten sources, review twelve modules) or needs very different tools. They cost several times more tokens, and every hand-off loses information.
- Give each sub-agent a self-contained brief: goal, inputs, what to return, in what format.
- Return structured results (JSON or a short report), not transcripts.
- Use a cheaper model for reading-heavy workers and a stronger one to combine.
- Measure against a single agent on the same tasks before keeping the extra complexity.
!> A common failure: an orchestrator delegates a task, receives a confident summary and passes it on unchecked. Build in verification (tests, re-reading a source, a reviewer step) wherever a wrong result would be costly.

## Deploying safely
¦ Concern ¦ Practice
¦ Blast radius ¦ run in a container or VM with only the folders and network it needs
¦ Secrets ¦ inject at runtime from a secret manager; never in prompts, files the agent reads, or logs
¦ Permissions ¦ separate read-only and write tools; approvals for irreversible or outward actions
¦ Budgets ¦ max turns, token budget, wall-clock timeout, spend alerts
¦ Observability ¦ trace every model call and tool call with inputs, outputs, tokens and timing (OpenTelemetry or a tracing tool)
¦ Evaluation ¦ a task suite run on every change to prompts, tools or model (see "Evaluating AI systems")

@ex
Run the Agent SDK example on one of your pipeline repositories with only read tools. Then add a write tool and a hook or permission rule that asks before any edit. How did behaviour change?
@hint
Look in the SDK docs for permission modes and hooks; keep the first run read-only.
@sol
The read-only run produces a report but cannot change anything. With an edit tool plus an approval rule, you see each proposed change before it is applied; denying one should make the agent adjust or explain. Record one case where the approval step stopped a change you did not want.

@ex
You want an agent to review 15 modules of an nf-core-style pipeline. Sketch a single-agent design and a multi-agent design. Which would you try first and how would you decide?
@hint
Think about context size, cost, independence of modules and how you would measure quality.
@sol
Single agent: one loop with Read/Grep tools reviewing modules in turn and writing notes to a file. Multi-agent: an orchestrator assigns each module to a worker with a fixed review checklist and JSON output, then merges. Try the single agent first; switch if its context overflows or quality drops on later modules, and compare both on the same modules against issues you know about.

@ex
List what you would log for every agent run so you can debug a bad result a week later.
@hint
Imagine the run failed silently. What would you need to replay it?
@sol
Run id, timestamps, model and settings, system prompt version, tool definitions version, every message and tool call with inputs and (truncated) outputs, errors, approvals and their outcomes, token usage and cost per step, final answer and any user feedback.

@ex
**Terminal.** Run your auditor agent in a container so that it can read the pipeline but not change it, runs as your user rather than root, and gets the API key without the key appearing in the command, the image or your shell history.
@hint
§docker run§ options: §-v host:container:ro§ for a read-only mount, §-u "$(id -u):$(id -g)"§, §--read-only§ with a §--tmpfs /tmp§, and §-e VAR§ with no value, which copies §VAR§ from your current environment.
@sol
~~~bash
docker run --rm \
  --read-only --tmpfs /tmp \
  -u "$(id -u):$(id -g)" \
  -e ANTHROPIC_API_KEY \
  -v "$PWD/my-pipeline:/work:ro" \
  -v "$PWD/reports:/reports" \
  -w /work \
  auditor:latest python /app/audit.py --out /reports/audit.md
~~~
Only §reports/§ is writable. The agent still needs network access to reach the API; limiting it to that one host needs a firewall or proxy rule, which is the next step for anything that reads untrusted content.

@ex
**Terminal.** Your tracing writes one JSON line per model call to §traces.jsonl§: §{"run_id": "...", "step": 3, "in": 5120, "out": 410, "tool": "Grep"}§. With §jq§, produce per run: number of steps, total input and output tokens, and cost in dollars at $4 / $20 per million input / output tokens, most expensive run first.
@hint
§jq -s 'group_by(.run_id) | map({...})'§, then add a cost field and §sort_by(-.usd)§.
@sol
~~~bash
jq -s 'group_by(.run_id)
       | map({run: .[0].run_id, steps: length,
              in: (map(.in) | add), out: (map(.out) | add)})
       | map(. + {usd: (((.in * 4) + (.out * 20)) / 1e6)})
       | sort_by(-.usd)' traces.jsonl
~~~
Run it after each change to prompts, tools or model. A run that suddenly takes twice the steps is usually a tool returning too much text or an error message that does not help the agent recover.

@project
Build a "pipeline auditor" agent with the Claude Agent SDK (or a harness of your choice): read-only by default, a checklist of reproducibility problems (unpinned containers, missing §publishDir§ modes, hard-coded paths, missing test profile), sub-agents for large repositories, a report in Markdown, full tracing, and a task suite of three repositories with known issues. Report precision and recall of found issues and the cost per audit.

@res docs | Claude Agent SDK overview | https://code.claude.com/docs/en/agent-sdk/overview | Built-in tools, permissions, hooks, sessions and sub-agents.
@res blog | Effective context engineering for AI agents (Anthropic) | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | Keeping long-running agents focused.
@res blog | How we built our multi-agent research system (Anthropic) | https://www.anthropic.com/engineering/multi-agent-research-system | Real lessons on when multi-agent pays off.
@res docs | LangGraph | https://langchain-ai.github.io/langgraph/ | Graph-based agent framework, useful for comparison.
@res docs | OpenTelemetry for Python | https://opentelemetry.io/docs/languages/python/ | Standard tracing for model and tool calls.
@res video | How we build effective agents (Barry Zhang, Anthropic) | https://www.youtube.com/watch?v=D7_ipDqhtwk | Talk on keeping agents simple and thinking like the agent.
@res paper | ReAct: reasoning and acting in language models (Yao et al., 2022) | https://arxiv.org/abs/2210.03629 | The paper behind the think, act, observe loop.
@res book | AI Engineering (Chip Huyen, 2025) | https://github.com/chiphuyen/aie-book | Agent evaluation, failure modes and production concerns.

@check I can explain what an agent harness adds beyond the basic loop
@check I built an agent on the Claude Agent SDK or a similar harness with restricted tools
@check I manage context with short tool outputs, notes files or sub-agents
@check I can argue for or against multi-agent designs with measurements
@check My deployed agents run sandboxed, with injected secrets, budgets and approvals
@check Every agent run is traced well enough to debug it later
@check I run agents in a container with read-only mounts, a non-root user and the key passed from the environment
@check I compute steps, tokens and cost per run from trace files with jq
`
}
});
