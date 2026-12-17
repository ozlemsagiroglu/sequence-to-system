S2S.topic({
id: "testing",
title: "Testing & code quality",
blurb: "Prove that your code does what you think with pytest, catch bugs before they reach results, and keep code readable with formatters, linters and type checks.",
tiers: {

beginner: String.raw`
@time 5–7 h
@goal Explain why scientific code needs tests
@goal Write and run tests with pytest
@goal Test edge cases and expected errors
@goal Format and lint code automatically with ruff
@goal Read a failing test report and fix the cause

## Why test analysis code?
A bug in a plotting script is visible. A bug in a filter that keeps 2 % too many variants silently changes your results. Tests are small programs that run your functions on inputs whose correct answer you already know. They also let you change code later without fear.

## Your first test
~~~python
# seqtools.py
def gc_content(seq: str) -> float:
    seq = seq.upper()
    if not seq:
        return 0.0
    return (seq.count("G") + seq.count("C")) / len(seq)
~~~
~~~python
# test_seqtools.py
from seqtools import gc_content

def test_gc_simple():
    assert gc_content("GGCC") == 1.0

def test_gc_mixed_case():
    assert gc_content("atGC") == 0.5

def test_gc_empty():
    assert gc_content("") == 0.0
~~~
~~~bash
pip install pytest
pytest                 # finds files named test_*.py and functions named test_*
pytest -v              # one line per test
pytest -x              # stop at the first failure
pytest -k empty        # only tests whose name contains "empty"
~~~

## Reading a failure
~~~text
    def test_gc_mixed_case():
>       assert gc_content("atGC") == 0.5
E       AssertionError: assert 0.25 == 0.5
E        +  where 0.25 = gc_content('atGC')
~~~
pytest shows the actual value (0.25) and the expected one (0.5). Here the function forgot §.upper()§, so lowercase "g" and "c" were not counted.

## What to test
¦ Kind of case ¦ Example for gc_content
¦ typical input ¦ §"ATGC"§ → 0.5
¦ boundaries ¦ all GC → 1.0; no GC → 0.0
¦ empty / tiny input ¦ §""§, one base
¦ unusual but valid ¦ lowercase, §N§ bases
¦ invalid input ¦ §None§, numbers: should raise a clear error
Write a test **before** fixing a bug: first watch it fail, then fix the code and watch it pass. The bug can never quietly return.

## Testing errors and floats
~~~python
import pytest
from seqtools import parse_region

def test_bad_region_raises():
    with pytest.raises(ValueError, match="start"):
        parse_region("chr1:500-100")

def test_mean_depth():
    assert mean_depth([1, 2, 2]) == pytest.approx(1.6667, rel=1e-3)
~~~
!> Never compare floats with §==§ after arithmetic: §0.1 + 0.2 == 0.3§ is §False§. Use §pytest.approx§.

## Formatting and linting with ruff
~~~bash
pip install ruff
ruff format .          # rewrites code into one consistent style
ruff check .           # finds unused imports, undefined names, likely bugs
ruff check --fix .     # fixes what it safely can
~~~
A formatter ends all style debates; a linter catches mistakes such as a variable used before assignment, before you even run the code.

@ex
Write three tests for §reverse_complement(seq)§: a normal case, lowercase input and the empty string.
@hint
Expected values: §"ATGC"§ → §"GCAT"§. Decide what lowercase should return and test that decision.
@sol
~~~python
from seqtools import reverse_complement

def test_revcomp_basic():
    assert reverse_complement("ATGC") == "GCAT"

def test_revcomp_lowercase():
    assert reverse_complement("atgc") == "GCAT"

def test_revcomp_empty():
    assert reverse_complement("") == ""
~~~

@ex
§parse_region("chr1:100-200")§ should return §("chr1", 100, 200)§ and raise §ValueError§ when start > end. Write the tests first, then the function.
@hint
Use §pytest.raises§. In the function, split on §":"§ and §"-"§.
@sol
~~~python
import pytest

def parse_region(text):
    chrom, span = text.split(":")
    start, end = (int(x) for x in span.split("-"))
    if start > end:
        raise ValueError(f"start {start} is after end {end}")
    return chrom, start, end

def test_parse_ok():
    assert parse_region("chr1:100-200") == ("chr1", 100, 200)

def test_parse_reversed():
    with pytest.raises(ValueError, match="start"):
        parse_region("chr1:500-100")
~~~

@ex
Run §ruff check§ on your Python project. Pick three different rule codes it reports and explain each one.
@hint
§ruff rule F401§ prints the explanation of a rule.
@sol
Typical examples: §F401§ unused import (delete it); §F841§ local variable assigned but never used (often a typo or dead code); §E711§ comparison to §None§ with §==§ (use §is None§). Use §ruff rule <code>§ for the official explanation.

@ex
In the terminal: run only §test_gc_empty§, then run the whole suite quietly and stop at the first failure, then after a fix rerun **only** the tests that failed last time. Finally, see the output of a §print()§ inside a test.
@hint
A single test is addressed as §file::function§. Look for §-q§, §-x§, §--lf§ (last failed) and §-s§ in §pytest --help§.
@sol
~~~bash
pytest test_seqtools.py::test_gc_empty
pytest -q -x
pytest --lf          # only the tests that failed in the previous run
pytest -s -k empty   # -s shows print output instead of capturing it
~~~

@ex
Before committing, run ruff only on the Python files you changed, using Git to list them.
@hint
§git diff --name-only§ lists changed files; a pathspec like §'*.py'§ filters them; §xargs§ passes the list as arguments.
@sol
~~~bash
git diff --name-only -- '*.py' | xargs ruff check
git diff --name-only -- '*.py' | xargs ruff format --diff   # show, do not change
~~~
If no Python file changed, §xargs§ still runs ruff once with no file names; add §-r§ (GNU xargs) to skip that.

@project
Add a §tests/§ folder to your seqtools project with at least 12 tests covering every function, including edge cases and expected errors. Format the code with §ruff format§, fix all §ruff check§ findings, and add a "Running tests" section to the README.

@res docs | pytest: Get started | https://docs.pytest.org/en/stable/getting-started.html | Official tutorial.
@res course | Testing and Continuous Integration (Carpentries Incubator) | https://carpentries-incubator.github.io/python-testing/ | Lesson on testing scientific Python code.
@res docs | Ruff | https://docs.astral.sh/ruff/ | Formatter and linter; see the rules list.
@res book | Research Software Engineering with Python | https://third-bit.com/py-rse/ | Free book; chapters on testing and code style.
@res docs | The Turing Way: code testing | https://book.the-turing-way.org/reproducible-research/testing | Why and how to test research code.
@res video | Getting Started Testing (Ned Batchelder, PyCon) | https://www.youtube.com/watch?v=FxSsnHeWQBY | Clear introduction to why and how to test Python code.
@res blog | Getting Started Testing: the text version | https://nedbatchelder.com/text/test0.html | The same talk as an article, easy to re-read.
@res blog | Effective Python Testing With pytest (Real Python) | https://realpython.com/pytest-python-testing/ | Practical tour of pytest features.

@check I write tests with assert and run them with pytest
@check I test edge cases, not only typical input
@check I test that bad input raises the right error
@check I compare floats with pytest.approx
@check I write a failing test before fixing a bug
@check My code is formatted with ruff format and passes ruff check
@check I run a single test, or only the last failures, from the terminal
@check I lint just the files I changed, using git and xargs
`,

intermediate: String.raw`
@time 6–8 h
@goal Organise tests with fixtures and temporary files
@goal Run one test on many inputs with parametrize
@goal Test command-line scripts and file outputs
@goal Measure coverage and decide what still needs tests
@goal Add type hints and check them with mypy or pyright

## Project layout
~~~text
seqtools/
├── pyproject.toml
├── src/seqtools/...
└── tests/
    ├── conftest.py          # shared fixtures
    ├── data/tiny.fasta      # small, hand-checked test files
    ├── test_fasta.py
    └── test_cli.py
~~~
~~~toml
[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-ra"
~~~

## Parametrize: many cases, one test
~~~python
import pytest
from seqtools import gc_content

@pytest.mark.parametrize("seq, expected", [
    ("GGCC", 1.0),
    ("ATAT", 0.0),
    ("ATGC", 0.5),
    ("", 0.0),
    ("gcAT", 0.5),
])
def test_gc(seq, expected):
    assert gc_content(seq) == pytest.approx(expected)
~~~
Each tuple becomes its own test in the report, so you see exactly which case failed.

## Fixtures: reusable setup
~~~python
# tests/conftest.py
import pytest
from pathlib import Path

@pytest.fixture
def tiny_fasta(tmp_path: Path) -> Path:
    path = tmp_path / "tiny.fasta"
    path.write_text(">a\nACGT\nAC\n>b\nGGG\n")
    return path

# tests/test_fasta.py
from seqtools.fasta import read_fasta

def test_read_fasta_multiline(tiny_fasta):
    records = list(read_fasta(str(tiny_fasta)))
    assert [r.id for r in records] == ["a", "b"]
    assert records[0].seq == "ACGTAC"
~~~
§tmp_path§ is a built-in fixture: a fresh temporary folder for each test, cleaned up automatically. Other useful built-ins: §capsys§ (captured stdout/stderr), §monkeypatch§ (temporarily change environment variables or functions).

## Testing a command-line script
~~~python
from seqtools.cli import main

def test_cli_stats(tiny_fasta, capsys):
    exit_code = main(["stats", str(tiny_fasta)])
    out = capsys.readouterr().out
    assert exit_code == 0
    assert out.splitlines()[0].startswith("a\t6\t")

def test_cli_missing_file(tmp_path):
    with pytest.raises(SystemExit) as e:
        main(["stats", str(tmp_path / "nope.fa")])
    assert e.value.code != 0
~~~
This is why the Python topic made §main(argv)§ accept an argument list: the test calls it directly, no subprocess needed.

## Coverage
~~~bash
pip install pytest-cov
pytest --cov=seqtools --cov-report=term-missing
~~~
§term-missing§ lists line numbers never executed by any test. Coverage tells you what is **untested**, not what is correct: 100 % coverage with weak asserts proves little. Aim for full coverage of parsing and filtering logic, the parts that change results.

## Type hints and checkers
~~~python
def filter_by_qual(records: list[Variant], min_qual: float = 30.0) -> list[Variant]:
    return [v for v in records if v.qual is not None and v.qual >= min_qual]
~~~
~~~bash
pip install mypy
mypy src/              # or: pyright src/
~~~
¦ Tool ¦ Catches
¦ pytest ¦ wrong results on known inputs
¦ ruff ¦ style, unused code, many likely bugs
¦ mypy / pyright ¦ wrong types: passing a str where a Path or int is expected, forgetting §None§
¦ coverage ¦ code no test runs
!> Tests that depend on each other's order, on network access, or on files outside the repository will fail randomly on other machines. Each test should build its own inputs (fixtures, §tmp_path§).

@ex
Parametrize a test for §parse_region§ with three valid inputs and use a second parametrized test for three invalid inputs that must raise §ValueError§.
@hint
Two §@pytest.mark.parametrize§ decorators on two functions; the second uses §pytest.raises§ inside.
@sol
~~~python
@pytest.mark.parametrize("text, expected", [
    ("chr1:1-10", ("chr1", 1, 10)),
    ("chrX:5-5", ("chrX", 5, 5)),
    ("MT:100-200", ("MT", 100, 200)),
])
def test_region_ok(text, expected):
    assert parse_region(text) == expected

@pytest.mark.parametrize("text", ["chr1:10-1", "chr1", "chr1:a-b"])
def test_region_bad(text):
    with pytest.raises(ValueError):
        parse_region(text)
~~~
Note: §"chr1"§ makes §split(":")§ return one item, so unpacking raises ValueError too; check your function's message is still helpful.

@ex
Write a fixture that creates a small VCF file in §tmp_path§ and a test that your QUAL filter keeps exactly the right lines.
@hint
Write header + 3 records with QUAL 10, 30 and ".". Decide what "." should do and assert it.
@sol
~~~python
@pytest.fixture
def small_vcf(tmp_path):
    p = tmp_path / "s.vcf"
    p.write_text(
        "##fileformat=VCFv4.2\n"
        "#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\n"
        "chr1\t10\t.\tA\tG\t10\tPASS\t.\n"
        "chr1\t20\t.\tC\tT\t30\tPASS\t.\n"
        "chr1\t30\t.\tG\tA\t.\tPASS\t.\n"
    )
    return p

# main() is the VCF filter CLI from the Python topic (intermediate)

def test_filter_keeps_qual30(small_vcf, tmp_path):
    out = tmp_path / "out.vcf"
    main([str(small_vcf), "--min-qual", "30", "--out", str(out)])
    body = [l for l in out.read_text().splitlines() if not l.startswith("#")]
    assert [l.split("\t")[1] for l in body] == ["20"]
~~~

@ex
Coverage says your §read_fasta§ is 85 % covered and the missing lines are the "empty line" branch and the gzip branch. Write tests for both.
@hint
Write a file with blank lines; write a gzipped file with §gzip.open(path, "wt")§.
@sol
~~~python
import gzip

def test_blank_lines_ignored(tmp_path):
    p = tmp_path / "b.fa"
    p.write_text(">a\nAC\n\nGT\n")
    assert next(read_fasta(str(p))).seq == "ACGT"

def test_gzip(tmp_path):
    p = tmp_path / "g.fa.gz"
    with gzip.open(p, "wt") as fh:
        fh.write(">g\nAAA\n")
    assert next(read_fasta(str(p))).seq == "AAA"
~~~

@ex
From the terminal, produce an HTML coverage report that also measures **branches** (both sides of every §if§), and open it.
@hint
pytest-cov has §--cov-branch§ and §--cov-report=html§; the report lands in §htmlcov/§.
@sol
~~~bash
pytest --cov=seqtools --cov-branch --cov-report=term-missing --cov-report=html
xdg-open htmlcov/index.html      # macOS: open htmlcov/index.html
explorer.exe "$(wslpath -w htmlcov/index.html)"   # WSL on Windows
~~~
Branch coverage shows partial lines: an §if§ whose §else§ path never ran. Add §htmlcov/§ and §.coverage§ to §.gitignore§.

@ex
Your suite has grown to 300 tests and feels slow. In the terminal, find the five slowest tests and then run the suite on all CPU cores.
@hint
pytest has §--durations=N§. The pytest-xdist plugin adds §-n§.
@sol
~~~bash
pytest --durations=5 -q
pip install pytest-xdist
pytest -n auto -q
~~~
Parallel runs only work if tests are independent: each must use its own §tmp_path§ and never write to shared files.

@project
Bring seqtools to at least 90 % coverage with meaningful asserts: fixtures in §conftest.py§, parametrized edge cases, CLI tests with §capsys§ and §tmp_path§, and a type-checked §src/§ (mypy or pyright with no errors). Put the pytest, ruff and mypy settings in §pyproject.toml§ so one command runs each. Next step: run them automatically in CI (CI/CD topic).

@res docs | pytest: how to use fixtures | https://docs.pytest.org/en/stable/how-to/fixtures.html | Scopes, conftest.py and built-in fixtures.
@res docs | pytest: parametrizing tests | https://docs.pytest.org/en/stable/how-to/parametrize.html | Official guide.
@res docs | pytest-cov | https://pytest-cov.readthedocs.io/en/latest/ | Coverage reports from pytest.
@res docs | mypy: getting started | https://mypy.readthedocs.io/en/stable/getting_started.html | Type checking step by step.
@res book | Python Testing with pytest, 2nd ed. (Brian Okken) | https://pragprog.com/titles/bopytest2/python-testing-with-pytest-second-edition/ | The practical pytest book.
@res docs | pytest-xdist | https://pytest-xdist.readthedocs.io/en/stable/ | Run tests in parallel across CPU cores.
@res blog | Test & Code podcast archive (Brian Okken) | https://testandcode.com/ | Short episodes on testing practice; good for commutes.

@check I use parametrize for many input cases
@check I create test inputs with fixtures and tmp_path
@check I test a CLI's output and exit codes
@check I read a coverage report and add tests for untested branches
@check I add type hints and fix what mypy or pyright reports
@check My test configuration lives in pyproject.toml
@check I produce branch coverage reports from the terminal
@check I find slow tests with §--durations§ and run the suite in parallel
`,

advanced: String.raw`
@time 6–8 h
@goal Test data pipelines end to end with small fixture datasets
@goal Use property-based testing to find edge cases you did not think of
@goal Validate data with schemas and assertions at runtime
@goal Isolate slow or external dependencies with mocks
@goal Apply code review, refactoring and documentation practices

## Test pyramid for data work
¦ Level ¦ What ¦ Speed ¦ Example
¦ unit ¦ one function ¦ milliseconds ¦ §gc_content§
¦ integration ¦ several parts with real files ¦ seconds ¦ CLI reads FASTA, writes TSV
¦ end-to-end ¦ whole pipeline on a tiny dataset ¦ minutes ¦ §nextflow run . -profile test§ and compare outputs
¦ data validation ¦ checks on real inputs and outputs at runtime ¦ varies ¦ schema says §qual >= 0§
Most tests should be fast units; a few end-to-end tests prove the parts fit together. nf-core uses **nf-test** for Nextflow modules and pipelines with snapshot comparisons (see Nextflow topic).

## Snapshot (golden file) tests
~~~python
def test_report_matches_golden(tmp_path):
    out = tmp_path / "report.tsv"
    main(["stats", "tests/data/tiny.fasta", "--out", str(out)])
    assert out.read_text() == Path("tests/data/tiny.expected.tsv").read_text()
~~~
When output changes on purpose, regenerate the golden file and review the diff in the pull request. Avoid timestamps and absolute paths in outputs, or strip them before comparing.

## Property-based testing with Hypothesis
Instead of picking examples, describe **any** valid input and a property that must always hold:
~~~python
from hypothesis import given, strategies as st

dna = st.text(alphabet="ACGT", max_size=200)

@given(dna)
def test_revcomp_twice_is_identity(seq):
    assert reverse_complement(reverse_complement(seq)) == seq

@given(dna)
def test_gc_between_0_and_1(seq):
    assert 0.0 <= gc_content(seq) <= 1.0
~~~
Hypothesis generates hundreds of inputs and, when one fails, **shrinks** it to the smallest failing example.

## Validating data, not only code
~~~python
import pandera.pandas as pa   # older versions: import pandera as pa

schema = pa.DataFrameSchema({
    "sample": pa.Column(str, unique=True),
    "reads": pa.Column(int, pa.Check.ge(0)),
    "condition": pa.Column(str, pa.Check.isin(["control", "treated"])),
})
df = schema.validate(pd.read_csv("samples.csv"))   # raises with a clear report
~~~
Validate at boundaries: when data enters (sample sheets, external tables) and before it leaves (final tables). Pydantic does the same for JSON and config files.

## Mocks: isolating the outside world
~~~python
def test_fetch_uses_cache(monkeypatch):
    calls = []
    def fake_get(url, timeout):
        calls.append(url)
        return FakeResponse(text=">x\nACGT\n")
    monkeypatch.setattr("seqtools.remote.requests.get", fake_get)
    fetch_sequence("NM_000546")
    fetch_sequence("NM_000546")
    assert len(calls) == 1
~~~
Mock the network, clocks and expensive tools; never mock the code you are trying to test.
!> Heavily mocked tests can pass while the real system is broken. Keep at least one integration test that uses real (small) files and real tools.

## Quality beyond tests
- **Code review checklist**: does it do what the PR says; are there tests for new behaviour; are names clear; are errors handled; could a newcomer run it?
- **Refactor** in small steps with tests passing after each: extract function, rename, remove duplication.
- **Docs**: docstrings for public functions, a README with install and a 1-minute example, a CHANGELOG. Tools such as MkDocs build a site from Markdown.
- **Mark slow tests** (§@pytest.mark.slow§) and run them separately: §pytest -m "not slow"§ for quick local runs.

@ex
Write two Hypothesis properties for §kmer_counts(seq, k)§.
@hint
What must the total of all counts be? What must every key's length be?
@sol
~~~python
@given(st.text(alphabet="ACGT", max_size=100), st.integers(1, 6))
def test_kmer_properties(seq, k):
    counts = kmer_counts(seq, k)
    assert sum(counts.values()) == max(len(seq) - k + 1, 0)
    assert all(len(kmer) == k for kmer in counts)
~~~

@ex
A sample sheet sometimes arrives with negative read counts and a typo condition "contol". Where and how do you catch this?
@hint
At the boundary, with a schema, before any analysis runs.
@sol
Validate right after reading, with a pandera schema (§Check.ge(0)§, §Check.isin([...])§) or the pipeline's own input schema (nf-core uses §nextflow_schema.json§ and nf-schema for sample sheets). Fail fast with a message listing the bad rows; never silently drop them.

@ex
Your test suite takes 12 minutes because 3 tests run a real aligner. How do you keep fast feedback without losing those tests?
@hint
Markers and separate CI jobs.
@sol
Mark them §@pytest.mark.slow§ (register the marker in §pyproject.toml§), run §pytest -m "not slow"§ locally and on every push, and run the full suite nightly or before merging to main. Also check whether a smaller fixture dataset makes them fast enough.

@ex
A test that passed at tag §v0.2.0§ fails now, 40 commits later. Use Git and pytest from the terminal to find the exact commit that broke it, without checking commits by hand.
@hint
§git bisect§ does a binary search over history. §git bisect run CMD§ uses the command's exit code: 0 means good, non-zero means bad.
@sol
~~~bash
git bisect start
git bisect bad                 # the current commit is broken
git bisect good v0.2.0         # this tag was fine
git bisect run pytest -q -x tests/test_fasta.py::test_read_fasta_multiline
# ... "abc1234 is the first bad commit"
git bisect reset               # go back to where you started
~~~
About six test runs are enough to search 40 commits (2⁶ = 64).

@ex
Make ruff run automatically on every §git commit§, so unformatted code never gets committed. Set it up from the terminal.
@hint
The pre-commit tool reads §.pre-commit-config.yaml§ and installs a Git hook. §pre-commit autoupdate§ fills in the latest versions.
@sol
~~~yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.8.0          # placeholder; autoupdate sets the newest tag
    hooks:
      - id: ruff
        args: [--fix]
      - id: ruff-format
~~~
~~~bash
pip install pre-commit
pre-commit autoupdate
pre-commit install            # adds the hook to .git/hooks
pre-commit run --all-files    # check the whole repository once
~~~
From now on a commit with lint errors is stopped and the fixes are applied; review them, §git add§ again and commit.

@project
Add an end-to-end test that runs your whole tool or small pipeline on a tiny dataset and compares to golden files; add Hypothesis properties for every pure function; validate inputs with pandera or pydantic; mock any network access. Document the test strategy (what is tested at each level and why) in §TESTING.md§.

@res docs | Hypothesis documentation | https://hypothesis.readthedocs.io/en/latest/ | Property-based testing for Python.
@res docs | pandera | https://pandera.readthedocs.io/en/stable/ | DataFrame schemas and validation.
@res docs | nf-test | https://www.nf-test.com/ | Testing framework for Nextflow pipelines.
@res docs | pytest: monkeypatch | https://docs.pytest.org/en/stable/how-to/monkeypatch.html | Safely patch functions and environment variables.
@res paper | Ten simple rules for making research software more robust (PLOS Comp Biol, 2017) | https://doi.org/10.1371/journal.pcbi.1005412 | Short, practical and still current.
@res docs | Google Engineering Practices: code review | https://google.github.io/eng-practices/review/ | How to review and be reviewed.
@res tool | pre-commit | https://pre-commit.com/ | Git hooks that run linters and formatters before each commit.
@res blog | What is property-based testing? (Hypothesis) | https://hypothesis.works/articles/what-is-property-based-testing/ | Short article by the Hypothesis authors.

@check I structure tests as unit, integration and end-to-end
@check I use golden-file tests for outputs and review their diffs
@check I write property-based tests with Hypothesis
@check I validate input and output data with schemas
@check I mock external services but keep real integration tests
@check I separate slow tests with markers
@check I review code with a checklist and refactor in small, tested steps
@check I find the commit that broke a test with §git bisect run§
@check pre-commit runs my formatters and linters before every commit
`
}
});
