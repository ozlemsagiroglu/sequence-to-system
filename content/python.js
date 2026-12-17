S2S.topic({
id: "python",
title: "Python for analysis scripts",
blurb: "Write Python that reads real files, makes decisions, and turns into clean, reusable command-line scripts and small packages.",
tiers: {

beginner: String.raw`
@time 8–10 h
@goal Use the core types: numbers, strings, lists, dictionaries and booleans
@goal Control flow with if, for and while
@goal Write and call your own functions
@goal Read and write text files line by line
@goal Read a traceback and fix the error it points to

## Running Python
You can run Python three ways: interactively (type §python§ and you get a §>>>§ prompt), as a script (§python count.py§), or in a notebook (Jupyter). Learn scripts first: notebooks hide the order in which code ran, scripts never do. Check your version with §python --version§; use 3.10 or newer.

## Values and variables
~~~python
n_reads = 1_250_000          # int (underscores are just for readability)
gc = 0.42                    # float
sample = "S01"               # str
paired = True                # bool
genes = ["TP53", "BRCA1"]    # list: ordered, changeable
lengths = {"chr1": 248_956_422, "chr2": 242_193_529}   # dict: key -> value

print(type(gc), len(genes), lengths["chr1"])
print(f"{sample}: {n_reads:,} reads, GC {gc:.1%}")    # f-string formatting
~~~
f-strings put expressions inside §{}§; §:,§ adds thousands separators and §:.1%§ prints a percentage with one decimal.

## Strings are sequences
~~~python
seq = "ATGCGTTAGC"
seq[0], seq[-1], seq[0:3]          # 'A', 'C', 'ATG'  (end index is excluded)
seq.count("G") + seq.count("C")    # 4
seq.lower(), seq.replace("T", "U")
"chr1\t100\t200".split("\t")       # ['chr1', '100', '200']
",".join(["a", "b", "c"])          # 'a,b,c'
line.strip()                       # remove spaces and the trailing newline
~~~

## Lists and dictionaries
¦ Operation ¦ List ¦ Dict
¦ create ¦ §xs = [1, 2]§ ¦ §d = {"a": 1}§
¦ add ¦ §xs.append(3)§ ¦ §d["b"] = 2§
¦ read ¦ §xs[0]§ ¦ §d["a"]§ or §d.get("z", 0)§
¦ test membership ¦ §2 in xs§ (slow for big lists) ¦ §"a" in d§ (fast)
¦ loop ¦ §for x in xs:§ ¦ §for k, v in d.items():§
¦ size ¦ §len(xs)§ ¦ §len(d)§

Use a **set** (§{"TP53", "EGFR"}§) when you only need fast "is it in here?" checks and no duplicates.

## Decisions and loops
~~~python
for gene, qual in [("TP53", 45), ("EGFR", 12), ("KRAS", 31)]:
    if qual >= 30:
        status = "pass"
    elif qual >= 20:
        status = "borderline"
    else:
        status = "fail"
    print(gene, status)
~~~
Indentation (4 spaces) **is** the syntax: it decides what belongs inside the loop.

## Functions
~~~python
def gc_content(seq):
    """Return the GC fraction of a DNA sequence (0–1)."""
    seq = seq.upper()
    if not seq:
        return 0.0
    return (seq.count("G") + seq.count("C")) / len(seq)

print(round(gc_content("ATGCGC"), 3))   # 0.667
~~~
A function should do one thing, take its inputs as arguments and **return** a result instead of printing it. The text in triple quotes is a docstring: §help(gc_content)§ shows it.

## Files
~~~python
counts = {}
with open("samples.tsv") as fh:          # "with" closes the file for you
    header = next(fh)                    # skip header line
    for line in fh:
        sample, condition = line.rstrip("\n").split("\t")[:2]
        counts[condition] = counts.get(condition, 0) + 1

with open("counts.tsv", "w") as out:
    for cond, n in sorted(counts.items()):
        out.write(f"{cond}\t{n}\n")
~~~
For gzipped files use §import gzip§ and §gzip.open(path, "rt")§ (the §t§ means text mode).

## Reading errors
A traceback is read **from the bottom up**: the last line names the error type and message, the lines above show where it happened.
¦ Error ¦ Usual cause
¦ §NameError§ ¦ typo in a variable name, or used before it was defined
¦ §TypeError§ ¦ wrong type, e.g. §"5" + 3§
¦ §KeyError§ ¦ dict key does not exist; use §.get()§ or check with §in§
¦ §IndexError§ ¦ list index past the end
¦ §FileNotFoundError§ ¦ wrong path; print §os.getcwd()§ to see where you are
¦ §IndentationError§ ¦ mixed tabs and spaces, or a missing indent

!> Never name your own file §random.py§, §csv.py§ or §statistics.py§: Python will import your file instead of the standard library module and fail in confusing ways.

@ex
Write §reverse_complement(seq)§ that returns the reverse complement of a DNA string (A↔T, C↔G), e.g. §"ATGC"§ → §"GCAT"§.
@hint
Use a dict for the pairs, loop over §reversed(seq)§ (or §seq[::-1]§) and §"".join(...)§.
@sol
~~~python
def reverse_complement(seq):
    pairs = {"A": "T", "T": "A", "C": "G", "G": "C", "N": "N"}
    return "".join(pairs[b] for b in reversed(seq.upper()))

print(reverse_complement("ATGC"))   # GCAT
~~~
A faster built-in way: §seq[::-1].translate(str.maketrans("ACGT", "TGCA"))§.

@ex
Read a FASTA file and print each record's ID and sequence length. Sequences may span several lines.
@hint
Keep a "current ID" and a running length. When you meet a new §>§ line, print the previous record first. Do not forget the last record after the loop.
@sol
~~~python
name, length = None, 0
with open("proteins.fasta") as fh:
    for line in fh:
        line = line.strip()
        if line.startswith(">"):
            if name is not None:
                print(name, length)
            name, length = line[1:].split()[0], 0
        else:
            length += len(line)
if name is not None:
    print(name, length)
~~~

@ex
Given §depths = [12, 0, 35, 8, 41, 0, 22]§, compute the mean depth and the fraction of positions with depth ≥ 10, without any library.
@hint
§sum()§ and §len()§; a list comprehension §[d for d in depths if d >= 10]§ filters.
@sol
~~~python
depths = [12, 0, 35, 8, 41, 0, 22]
mean = sum(depths) / len(depths)
covered = len([d for d in depths if d >= 10]) / len(depths)
print(f"mean {mean:.1f}, ≥10x {covered:.0%}")   # mean 16.9, ≥10x 57%
~~~

@ex
In the terminal, write §count_lines.py§ that takes any number of file names as arguments (§python count_lines.py a.txt b.txt§) and prints each name with its number of lines. Then run it on every §.txt§ file in a folder with one command.
@hint
§sys.argv§ is the list of words on the command line; §sys.argv[0]§ is the script name itself. The shell expands §*.txt§ before Python starts.
@sol
~~~python
import sys

for path in sys.argv[1:]:
    with open(path) as fh:
        n = sum(1 for _ in fh)
    print(f"{path}\t{n}")
~~~
~~~bash
python count_lines.py *.txt
python count_lines.py *.txt | sort -k2,2nr | head -3   # three longest files
~~~

@ex
Make §gc.py§ read DNA from **standard input** so it works inside a pipe: §grep -v '^>' seqs.fa | python gc.py§ should print the overall GC fraction.
@hint
§sys.stdin§ behaves like an open file: loop over it line by line. Strip newlines before counting.
@sol
~~~python
import sys

gc = total = 0
for line in sys.stdin:
    s = line.strip().upper()
    gc += s.count("G") + s.count("C")
    total += len(s)
print(f"{gc / total:.4f}" if total else "no sequence")
~~~
~~~bash
grep -v '^>' seqs.fa | python gc.py
zcat genome.fa.gz | grep -v '^>' | python gc.py
~~~
Scripts that read stdin and write stdout combine with every other tool from the Terminal topic.

@project
Write §fasta_stats.py§ that reads a FASTA file and writes a TSV with one row per record: ID, length, GC content and number of §N§ bases. Use one function per job (parse, compute, write). At the end print a summary: number of records, total length, shortest and longest. Run it on any small FASTA from Ensembl or NCBI and save the output in your repository.

@res course | Python for Everybody (Charles Severance) | https://www.py4e.com/ | Free book, videos and auto-graded exercises; chapters 1–10.
@res docs | The official Python tutorial | https://docs.python.org/3/tutorial/ | Sections 3–7 cover everything on this level.
@res course | Programming with Python (Software Carpentry) | https://swcarpentry.github.io/python-novice-inflammation/ | Lesson built around a real data analysis.
@res book | Automate the Boring Stuff with Python | https://automatetheboringstuff.com/ | Free online; great for files and everyday scripting.
@res practice | Rosalind: Python Village and Bioinformatics Stronghold | https://rosalind.info/problems/locations/ | Short bioinformatics problems with an automatic checker.
@res video | CS50's Introduction to Programming with Python | https://cs50.harvard.edu/python/ | Free Harvard lectures with problem sets; weeks 0–6 match this level.
@res book | Think Python, 3rd ed. (Allen Downey) | https://allendowney.github.io/ThinkPython/ | Free online book; clear chapters on functions, strings, lists and dicts.
@res blog | Reading and Writing Files in Python (Real Python) | https://realpython.com/read-write-files-python/ | Practical article on files, encodings and line endings.

@check I use lists, dicts and sets and know which to choose
@check I write functions that return values and have docstrings
@check I read a text or gzipped file line by line with §with open§
@check I format output with f-strings
@check I read a traceback from the bottom and fix the cause
@check I parsed a multi-line FASTA file without a library
@check I run my scripts from the terminal with arguments read from §sys.argv§
@check My scripts can read standard input, so they work inside a shell pipe
`,

intermediate: String.raw`
@time 10–12 h
@goal Organise code into modules and import your own functions
@goal Build command-line scripts with argparse and exit codes
@goal Handle errors with exceptions instead of crashing silently
@goal Use comprehensions, pathlib, csv and collections idiomatically
@goal Log progress instead of scattering print statements

## Comprehensions and useful built-ins
~~~python
lengths = [len(s) for s in seqs]                       # list comprehension
long_ids = {r.id for r in records if len(r.seq) > 500} # set comprehension
gc = {name: gc_content(s) for name, s in pairs}        # dict comprehension

for i, line in enumerate(fh, start=1): ...             # line numbers
for r1, r2 in zip(read1_files, read2_files): ...       # walk lists together
best = max(samples, key=lambda s: s["reads"])          # max by a field
ranked = sorted(genes, key=len, reverse=True)
~~~

## The standard library you will use weekly
¦ Module ¦ Use it for
¦ §pathlib§ ¦ paths: §Path("data") / "S01.fastq.gz"§, §.glob("*.vcf")§, §.stem§, §.exists()§
¦ §csv§ ¦ reading and writing CSV/TSV with correct quoting
¦ §collections§ ¦ §Counter§ (tallies), §defaultdict§ (grouping)
¦ §argparse§ ¦ command-line options and §--help§
¦ §logging§ ¦ timestamped messages with levels
¦ §gzip§, §json§ ¦ compressed files; JSON config and outputs
¦ §subprocess§ ¦ run other programs (samtools, etc.) safely
¦ §sys§ ¦ §sys.exit(1)§, §sys.stdin§, §sys.stderr§

~~~python
from collections import Counter, defaultdict
from pathlib import Path
import csv

chrom_counts = Counter()
by_condition = defaultdict(list)

with open("samples.tsv", newline="") as fh:
    for row in csv.DictReader(fh, delimiter="\t"):
        by_condition[row["condition"]].append(row["sample"])

for vcf in Path("calls").glob("*.vcf"):
    print(vcf.stem, vcf.stat().st_size)
~~~

## Exceptions
~~~python
def parse_qual(text):
    try:
        return float(text)
    except ValueError:
        raise ValueError(f"QUAL is not a number: {text!r}") from None

try:
    fh = open(path)
except FileNotFoundError:
    sys.exit(f"Input not found: {path}")     # message to stderr, exit code 1
~~~
Catch only the errors you can handle, and as close to the cause as possible.
!> A bare §except:§ (or §except Exception: pass§) hides every bug, including typos. If you must catch broadly, log the error and re-raise it.

## Command-line scripts
~~~python
#!/usr/bin/env python3
"""Filter a VCF by QUAL."""
import argparse
import logging
import sys

log = logging.getLogger(__name__)

def parse_args(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("vcf", help="input VCF (plain text)")
    p.add_argument("-q", "--min-qual", type=float, default=30.0)
    p.add_argument("-o", "--out", default="-", help="output file, '-' for stdout")
    p.add_argument("-v", "--verbose", action="store_true")
    return p.parse_args(argv)

def main(argv=None):
    args = parse_args(argv)
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO,
                        format="%(asctime)s %(levelname)s %(message)s")
    out = sys.stdout if args.out == "-" else open(args.out, "w")
    kept = 0
    with open(args.vcf) as fh:
        for line in fh:
            if line.startswith("#"):
                out.write(line)
                continue
            fields = line.split("\t")
            if fields[5] != "." and float(fields[5]) >= args.min_qual:
                out.write(line)
                kept += 1
    log.info("kept %d variants", kept)
    return 0

if __name__ == "__main__":
    sys.exit(main())
~~~
The §if __name__ == "__main__":§ guard lets other files (and tests) §import§ your functions without running the script. Passing §argv§ into §main§ makes it testable.

## Modules and imports
Put reusable functions in §seqtools.py§ and import them in scripts next to it:
~~~python
from seqtools import gc_content, reverse_complement
~~~
Once you have several modules, make a package (folder with code plus a §pyproject.toml§) and install it with §pip install -e .§ so imports work from anywhere. See the Advanced tier and the Environments topic.

## Running other programs
~~~python
import subprocess
subprocess.run(["samtools", "index", str(bam)], check=True)
result = subprocess.run(["samtools", "view", "-c", str(bam)],
                        capture_output=True, text=True, check=True)
n = int(result.stdout)
~~~
Pass a **list** of arguments and avoid §shell=True§: it breaks on spaces in file names and is a security risk with untrusted input.

@ex
Count k-mers of length 3 in a sequence and print the five most common.
@hint
Slide a window with §range(len(seq) - k + 1)§ and feed slices into §Counter§; it has §.most_common(5)§.
@sol
~~~python
from collections import Counter

def kmer_counts(seq, k=3):
    return Counter(seq[i:i + k] for i in range(len(seq) - k + 1))

print(kmer_counts("ATGATGATGCCC").most_common(5))
~~~

@ex
Group a sample sheet (§sample,condition,batch§ CSV) into a dict §{condition: [samples]}§ and write one text file per condition listing its samples.
@hint
§csv.DictReader§ and §defaultdict(list)§; write with §Path(f"{cond}.txt").write_text(...)§.
@sol
~~~python
import csv
from collections import defaultdict
from pathlib import Path

groups = defaultdict(list)
with open("samples.csv", newline="") as fh:
    for row in csv.DictReader(fh):
        groups[row["condition"]].append(row["sample"])

for cond, samples in groups.items():
    Path(f"{cond}.txt").write_text("\n".join(samples) + "\n")
~~~

@ex
Make §gc.py§ accept one or more FASTA files and a §--min-length§ option, print a TSV to stdout and exit with code 2 if any file is missing.
@hint
§nargs="+"§ for many files; check §Path(f).exists()§ first and call §sys.exit(2)§ with a message on stderr (§print(..., file=sys.stderr)§).
@sol
~~~python
import argparse, sys
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument("fasta", nargs="+")
p.add_argument("--min-length", type=int, default=0)
args = p.parse_args()

missing = [f for f in args.fasta if not Path(f).exists()]
if missing:
    print("missing:", *missing, file=sys.stderr)
    sys.exit(2)
# ... parse each file, print rows with len >= args.min_length
~~~
Check it from the terminal: §python gc.py nope.fa; echo $?§ prints §2§.

@ex
Extend the VCF filter from the lesson so the input can be §-§ (standard input). Then, in one terminal line, decompress §calls.vcf.gz§, filter at QUAL 50 and count the remaining variants.
@hint
Open §sys.stdin§ when the argument is §-§. Count non-header lines with §grep -vc '^#'§.
@sol
~~~python
fh = sys.stdin if args.vcf == "-" else open(args.vcf)
with fh:
    for line in fh:
        ...
~~~
~~~bash
zcat calls.vcf.gz | python filter_vcf.py - -q 50 | grep -vc '^#'
~~~

@ex
Write §check_bams.py§ that runs §samtools quickcheck§ on every BAM given as argument, prints the broken ones to stderr and exits with 1 if any failed. Show how to use it so the next shell command runs only when all BAMs are fine.
@hint
§subprocess.run([...]).returncode§ is 0 on success. In the shell, §&&§ runs the next command only after a zero exit code.
@sol
~~~python
import subprocess, sys

bad = [b for b in sys.argv[1:]
       if subprocess.run(["samtools", "quickcheck", b]).returncode != 0]
for b in bad:
    print(f"broken: {b}", file=sys.stderr)
sys.exit(1 if bad else 0)
~~~
~~~bash
python check_bams.py bams/*.bam && echo "all BAMs OK"
python check_bams.py bams/*.bam 2> broken.txt || wc -l broken.txt
~~~

@project
Turn your FASTA statistics script into a small toolkit: §seqtools.py§ (pure functions: parsing, GC, reverse complement, k-mers) and §fasta_stats.py§ (argparse CLI with §--min-length§, §--out§, §--verbose§ and logging). Handle missing files and malformed records with clear messages and non-zero exit codes. Add a README with usage examples.

@res docs | Python standard library reference | https://docs.python.org/3/library/index.html | Bookmark pathlib, collections, csv, argparse, logging.
@res docs | Argparse tutorial | https://docs.python.org/3/howto/argparse.html | Official step-by-step guide.
@res docs | Logging HOWTO | https://docs.python.org/3/howto/logging.html | When to use logging versus print.
@res book | Python for Biologists (Martin Jones) | https://pythonforbiologists.com/ | Exercises on real biological file formats.
@res practice | Exercism Python track | https://exercism.org/tracks/python | Free exercises with optional human mentoring.
@res docs | Biopython tutorial | https://biopython.org/DIST/docs/tutorial/Tutorial.html | Use after writing your own parsers: SeqIO, Entrez.
@res video | Transforming Code into Beautiful, Idiomatic Python (Raymond Hettinger) | https://www.youtube.com/watch?v=OSGv2VnC0go | Classic talk on loops, zip, enumerate, dicts and more.
@res blog | Build Command-Line Interfaces With argparse (Real Python) | https://realpython.com/command-line-interfaces-python-argparse/ | Long, careful article on options, sub-commands and help text.

@check I use comprehensions, enumerate, zip and sorted with key
@check I handle paths with pathlib and tables with csv
@check I write scripts with argparse, a main function and exit codes
@check I catch specific exceptions and give useful error messages
@check I use logging with levels instead of print for progress
@check I run external tools with subprocess.run and a list of arguments
@check I import my own functions from a separate module
@check My scripts accept §-§ for standard input and fit into shell pipes
@check I check exit codes in the shell with §$?§, §&&§ and §||§
`,

advanced: String.raw`
@time 12–15 h
@goal Package code with pyproject.toml and an installable command
@goal Model data with dataclasses and type hints
@goal Process large files with generators and constant memory
@goal Profile code and speed it up with the right data structures or NumPy
@goal Use parallelism (multiprocessing, concurrent.futures) where it helps

## A real package layout
~~~text
seqtools/
├── pyproject.toml
├── README.md
├── src/seqtools/
│   ├── __init__.py
│   ├── fasta.py
│   └── cli.py
└── tests/
    └── test_fasta.py
~~~
~~~toml
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "seqtools"
version = "0.1.0"
requires-python = ">=3.10"
dependencies = []

[project.scripts]
seqtools = "seqtools.cli:main"     # creates a "seqtools" command
~~~
Install it in editable mode with §pip install -e .§ (or §uv pip install -e .§). The §src/§ layout makes sure tests run against the installed package, not stray files in the current folder.

## Dataclasses and type hints
~~~python
from dataclasses import dataclass

@dataclass(frozen=True)
class Record:
    id: str
    seq: str

    @property
    def gc(self) -> float:
        s = self.seq.upper()
        return (s.count("G") + s.count("C")) / len(s) if s else 0.0

def longest(records: list[Record]) -> Record | None:
    return max(records, key=lambda r: len(r.seq), default=None)
~~~
Type hints do nothing at runtime; a checker such as mypy or pyright reads them and finds bugs before you run the code. §frozen=True§ makes records immutable and hashable.

## Generators: streaming big files
~~~python
from typing import Iterator
import gzip

def read_fasta(path: str) -> Iterator[Record]:
    opener = gzip.open if path.endswith(".gz") else open
    name, chunks = None, []
    with opener(path, "rt") as fh:
        for line in fh:
            line = line.rstrip()
            if line.startswith(">"):
                if name is not None:
                    yield Record(name, "".join(chunks))
                name, chunks = line[1:].split()[0], []
            elif line:
                chunks.append(line)
    if name is not None:
        yield Record(name, "".join(chunks))

total = sum(len(r.seq) for r in read_fasta("genome.fa.gz"))   # constant memory
~~~
§yield§ hands back one record at a time, so a 3 GB genome never has to fit in memory. Building strings with §"".join(list)§ is much faster than §+=§ in a loop.

## Performance: measure first
~~~bash
python -m cProfile -s cumtime fasta_stats.py genome.fa | head -20
python -m timeit -s "s='ACGT'*1000" "s.count('G')"
~~~
¦ Slow pattern ¦ Faster alternative
¦ §x in big_list§ inside a loop ¦ convert once to a §set§
¦ string §+=§ in a loop ¦ collect parts, then §"".join(parts)§
¦ Python loop over millions of numbers ¦ NumPy vectorised operations
¦ re-reading a file per sample ¦ read once, keep a dict
¦ computing the same value repeatedly ¦ §functools.lru_cache§

~~~python
import numpy as np
depth = np.loadtxt("depth.txt", usecols=2, dtype=np.int32)
print(depth.mean(), (depth >= 10).mean())   # vectorised: no Python loop
~~~

## Parallelism
~~~python
import glob
from concurrent.futures import ProcessPoolExecutor

def stats_for(path):
    return path, sum(len(r.seq) for r in read_fasta(path))

if __name__ == "__main__":
    files = sorted(glob.glob("assemblies/*.fa.gz"))
    with ProcessPoolExecutor(max_workers=4) as pool:
        for path, total in pool.map(stats_for, files):
            print(path, total)
~~~
Use **processes** for CPU-bound work (the GIL lets only one thread run Python bytecode at a time in standard CPython builds) and **threads** (§ThreadPoolExecutor§) for waiting on network or disk.
!> On Windows and macOS, process pools start fresh interpreters: the §if __name__ == "__main__":§ guard is mandatory, and functions passed to the pool must be defined at module top level.

@ex
Write a generator §windows(seq, size, step)§ that yields §(start, gc)§ for sliding windows, and use it to find the window with the highest GC.
@hint
§range(0, len(seq) - size + 1, step)§; §max(..., key=lambda t: t[1])§ consumes the generator.
@sol
~~~python
def windows(seq, size=100, step=50):
    for start in range(0, len(seq) - size + 1, step):
        w = seq[start:start + size]
        yield start, (w.count("G") + w.count("C")) / size

best = max(windows(genome_seq), key=lambda t: t[1])
~~~

@ex
A script checks §if read_id in seen_ids§ for 5 million reads, where §seen_ids§ is a list of 200 000 IDs. It takes hours. Why, and what is the fix?
@hint
What is the cost of membership tests in a list versus a set?
@sol
A list membership test scans every element (O(n)), so the loop does about 10¹² comparisons. Convert once: §seen_ids = set(seen_ids)§. Set lookups are on average O(1), and the loop finishes in seconds.

@ex
Turn §seqtools§ into an installable package with a §seqtools stats FILE§ command. What do you need in §pyproject.toml§ and §cli.py§?
@hint
§[project.scripts]§ maps a command name to §module:function§. Subcommands come from §argparse§ sub-parsers.
@sol
~~~python
# src/seqtools/cli.py
import argparse
from .fasta import read_fasta

def main(argv=None):
    p = argparse.ArgumentParser(prog="seqtools")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("stats", help="per-record length and GC")
    s.add_argument("file")
    args = p.parse_args(argv)
    if args.cmd == "stats":
        for r in read_fasta(args.file):
            print(f"{r.id}\t{len(r.seq)}\t{r.gc:.3f}")
    return 0
~~~
Plus §seqtools = "seqtools.cli:main"§ under §[project.scripts]§, then §pip install -e .§.

@ex
From the terminal, run mypy on this function and fix what it reports:
~~~python
def mean_depth(depths: list[int]) -> int:
    return sum(depths) / len(depths)
~~~
@hint
Install with §pip install mypy§ and run §mypy src/§. What type does §/§ return?
@sol
~~~bash
mypy src/
# error: Incompatible return value type (got "float", expected "int")
~~~
In Python 3, §/§ always returns a §float§. Fix the annotation (§-> float§), or use §//§ if you really want integer division. Run §mypy src/§ again until it prints §Success§.

@ex
Measure in the terminal whether the process pool really helps: time the §stats§ command on ten gzipped FASTA files with 1 worker and with 4 workers.
@hint
Add a §--workers§ option to the CLI. The shell keyword §time§ prints wall-clock (real) and CPU (user) time.
@sol
~~~bash
time seqtools stats --workers 1 assemblies/*.fa.gz > /dev/null
time seqtools stats --workers 4 assemblies/*.fa.gz > /dev/null
~~~
Compare the §real§ lines. With 4 cores you should see close to 3–4× less wall time; §user§ time stays about the same because the total work is unchanged. If there is no gain, the job is limited by disk reading or decompression, not by Python.

@project
Publish §seqtools§ as a proper package on GitHub: src layout, §pyproject.toml§ with a console command, dataclasses with type hints (checked by mypy or pyright), streaming parsers for FASTA and FASTQ (gzip aware), a §stats§ subcommand that can process files in parallel, and tests (see the Testing topic). Profile it on a large file and write in the README what you optimised and how much faster it became.

@res docs | Python Packaging User Guide | https://packaging.python.org/en/latest/tutorials/packaging-projects/ | Official guide to pyproject.toml and building packages.
@res book | Fluent Python, 2nd ed. (Luciano Ramalho) | https://www.fluentpython.com/ | The best book for writing idiomatic Python.
@res docs | dataclasses documentation | https://docs.python.org/3/library/dataclasses.html | Fields, defaults, frozen, ordering.
@res docs | mypy: type hints cheat sheet | https://mypy.readthedocs.io/en/stable/cheat_sheet_py3.html | Quick reference for annotations.
@res docs | concurrent.futures | https://docs.python.org/3/library/concurrent.futures.html | Process and thread pools.
@res course | Scientific Python lectures | https://lectures.scientific-python.org/ | NumPy, performance and the scientific stack.
@res video | Beyond PEP 8 (Raymond Hettinger) | https://www.youtube.com/watch?v=wf-BqAjZb8M | Talk on writing clear, idiomatic code rather than just tidy code.
@res blog | Testing & Packaging (Hynek Schlawack) | https://hynek.me/articles/testing-packaging/ | Why the src layout matters, from a long-time maintainer.

@check My code is an installable package with a console command
@check I use dataclasses and type hints, and run a type checker
@check I stream large files with generators instead of loading them whole
@check I profile before optimising and can name the hot spot
@check I choose sets, dicts or NumPy for speed where it matters
@check I use process pools for CPU work and know about the main-guard rule
@check I install my package in editable mode and run its command from any folder
@check I time scripts in the terminal before and after a change
`
}
});
