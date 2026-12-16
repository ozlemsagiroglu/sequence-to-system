S2S.topic({
id: "terminal",
title: "Terminal & shell",
blurb: "Move around the file system, inspect large text files, chain small tools into pipelines and write Bash scripts that fail safely.",
tiers: {

beginner: String.raw`
@time 6–8 h
@goal Move around the file system with absolute and relative paths
@goal Create, copy, move and delete files and folders without a file manager
@goal Look inside large text and gzipped files without opening an editor
@goal Combine commands with pipes and redirection
@goal Find help for any command on your own

## The shell in one paragraph
A terminal is a window; the **shell** (usually Bash or zsh) is the program inside it that reads what you type, runs it and prints the result. Every command has the same shape: §command -options arguments§. For example, in §ls -lh data/§ the command is §ls§, §-lh§ are two short options (long format, human-readable sizes) and §data/§ is the argument. On Windows, install WSL (Windows Subsystem for Linux) so you have the same Bash that runs on servers.

## Where am I, and what is here?
~~~bash
pwd                 # print working directory
ls                  # list files
ls -lah             # long list, all files (incl. hidden), human sizes
cd data/raw         # go into a folder (relative path)
cd /home/me/proj    # absolute path: starts with /
cd ..               # one level up
cd ~                # your home folder (also just: cd)
cd -                # back to the previous folder
~~~
Paths starting with §/§ are **absolute**; everything else is **relative** to where you are. Press **Tab** to auto-complete names: it is faster and prevents typos. Press the up arrow to recall earlier commands, and **Ctrl+R** to search your history.

## Creating, copying, moving, deleting
~~~bash
mkdir -p results/qc/fastqc     # -p creates parent folders, no error if they exist
touch notes.md                 # create an empty file
cp sample.fastq.gz backup/     # copy a file
cp -r refs/ refs_backup/       # copy a folder recursively
mv old_name.txt new_name.txt   # rename (or move)
rm unwanted.txt                # delete: there is no recycle bin
rm -r tmp/                     # delete a folder and its contents
~~~
!> §rm§ is permanent. Before running §rm -r something*§, run §ls something*§ first and read what it matches.

## Looking inside files
¦ Command ¦ What it does ¦ Typical use
¦ §head -n 8 file§ ¦ first 8 lines ¦ check a header or first FASTQ reads
¦ §tail -n 20 file§ ¦ last 20 lines ¦ end of a log
¦ §tail -f log.txt§ ¦ follow a growing file ¦ watch a running job
¦ §less file§ ¦ scroll; §/word§ searches, §q§ quits ¦ any big file
¦ §wc -l file§ ¦ count lines ¦ number of records
¦ §zcat file.gz | head§ ¦ read gzip without unpacking ¦ FASTQ, VCF
¦ §cut -f 1,3 file.tsv§ ¦ keep tab-separated columns 1 and 3 ¦ tables
¦ §sort§, §uniq -c§ ¦ sort lines; count repeated adjacent lines ¦ tallies

A FASTQ record is exactly 4 lines, so the number of reads is lines ÷ 4:
~~~bash
echo $(( $(zcat sample_R1.fastq.gz | wc -l) / 4 ))
~~~
(On macOS use §gzcat§ or §gzip -cd§ instead of §zcat§.)

## Pipes and redirection
The pipe §|§ sends the output of one command into the next. Small tools combined this way can answer real questions:
~~~bash
# Which chromosomes have the most variants?
grep -v '^#' calls.vcf | cut -f 1 | sort | uniq -c | sort -k1,1nr | head
~~~
Read it left to right: drop header lines, keep column 1, sort, count runs of identical lines, sort by count (numeric, reverse), show the top 10.

¦ Symbol ¦ Meaning
¦ §> out.txt§ ¦ write output to a file (overwrites!)
¦ §>> out.txt§ ¦ append to a file
¦ §2> err.txt§ ¦ write error messages to a file
¦ §&> all.txt§ ¦ output and errors to one file (Bash)
¦ §< in.txt§ ¦ use a file as input

## Wildcards
§*§ matches any characters, §?§ exactly one, §[12]§ one of the listed. §ls *_R1.fastq.gz§ lists all read-1 files. The **shell** expands the pattern before the command runs, so §echo *.txt§ shows what a pattern will match.

## Getting help without AI
- §man ls§: the full manual (§q§ to quit, §/pattern§ to search).
- §ls --help§: a short summary for most GNU tools.
- §type cmd§ or §which cmd§: what will actually run.
- [explainshell.com](https://explainshell.com/) breaks any command line into its parts.

@ex
How many reads are in §sample_R1.fastq.gz§? Write a single command.
@hint
Each read takes four lines. Count lines of the decompressed stream with §wc -l§ and divide.
@sol
~~~bash
echo $(( $(zcat sample_R1.fastq.gz | wc -l) / 4 ))
~~~

@ex
From a tab-separated §samples.tsv§ (header in line 1, condition in column 2), print how many samples each condition has.
@hint
Skip the header with §tail -n +2§, then §cut§, §sort§ and §uniq -c§.
@sol
~~~bash
tail -n +2 samples.tsv | cut -f 2 | sort | uniq -c
~~~

@ex
Create the folders §project/data/raw§, §project/results§ and §project/scripts§ with one command, then show the tree.
@hint
§mkdir -p§ accepts several paths. Brace expansion §{a,b}§ also helps. §find project -type d§ prints the folders.
@sol
~~~bash
mkdir -p project/{data/raw,results,scripts}
find project -type d
~~~

@project
Download a small public FASTQ (for example from the [nf-core test datasets](https://github.com/nf-core/test-datasets)) and write §notes.md§ by hand with: the number of reads, the length of the first read (§head -n 2 | tail -n 1 | wc -c§, minus 1 for the newline), and the five most common first 10 bases (§awk 'NR % 4 == 2' | cut -c 1-10 | sort | uniq -c | sort -nr | head -5§). Include each command you used.

@res course | The Unix Shell (Software Carpentry) | https://swcarpentry.github.io/shell-novice/ | The standard hands-on lesson; do episodes 1–5.
@res practice | Command Line Bootcamp (Sandbox) | https://sandbox.bio/tutorials/terminal-basics | Interactive terminal in the browser with bioinformatics data.
@res book | The Linux Command Line (William Shotts) | https://linuxcommand.org/tlcl.php | Free book; Part 1 covers everything above in depth.
@res docs | GNU Coreutils manual | https://www.gnu.org/software/coreutils/manual/coreutils.html | Authoritative reference for ls, cut, sort, uniq, wc and friends.
@res video | The Missing Semester: Shell | https://missing.csail.mit.edu/2020/course-shell/ | MIT lecture and notes; good second explanation.

@check I can explain the difference between an absolute and a relative path
@check I create, rename and delete folders from the terminal without hesitation
@check I count reads in a gzipped FASTQ with one command
@check I can build a pipe with cut, sort and uniq to tally a column
@check I know when §>§ overwrites and use §>>§ to append
@check I look up options with §man§ or §--help§ before searching online
`,

intermediate: String.raw`
@time 8–10 h
@goal Search text with grep and regular expressions
@goal Filter and summarise columns with awk
@goal Edit streams with sed
@goal Find files and run a command on each of them
@goal Write a small, reusable Bash script with arguments and a loop

## grep: find lines
~~~bash
grep -c '^>' proteins.fasta            # count FASTA headers
grep -v '^#' calls.vcf | head          # drop comment lines
grep -i 'error' run.log                # case-insensitive
grep -n 'BRCA1' genes.gtf | head       # show line numbers
grep -E 'chr(1|2|X)\b' regions.bed     # extended regex: alternatives
grep -w 'TP53' genes.txt               # whole word only
grep -r 'TODO' scripts/                # search a folder recursively
~~~
Quote patterns with single quotes so the shell does not touch §*§, §$§ or §!§.

### Regular expression essentials
¦ Pattern ¦ Matches
¦ §^§ / §$§ ¦ start / end of line
¦ §.§ ¦ any one character
¦ §*§ §+§ §?§ ¦ 0+, 1+, 0 or 1 of the previous item (§+§ and §?§ need §-E§)
¦ §[ACGT]§ ¦ one of these characters; §[^ACGT]§ anything else
¦ §\b§ ¦ word boundary (GNU grep)
¦ §(a|b)§ ¦ a or b (with §-E§)

## awk: columns and conditions
awk reads a file line by line, splits each line into fields §$1§, §$2§ … and runs §condition { action }§.
~~~bash
# keep variants with QUAL > 30 (column 6), skipping headers
awk -F'\t' '!/^#/ && $6 > 30' calls.vcf > filtered.vcf

# total and mean length of BED intervals
awk -F'\t' '{ len = $3 - $2; sum += len } END { print NR, sum, sum/NR }' peaks.bed

# per-chromosome counts with an associative array
awk -F'\t' '!/^#/ { n[$1]++ } END { for (c in n) print c, n[c] }' calls.vcf

# print header plus rows where column 3 equals "treated"
awk -F'\t' 'NR == 1 || $3 == "treated"' samples.tsv
~~~
§-F'\t'§ sets the separator; §NR§ is the line number; §NF§ the number of fields; §END§ runs once after the last line. Use §-v OFS='\t'§ to make output tab-separated.

## sed: replace in a stream
~~~bash
sed 's/chr//' calls.bed                  # first "chr" on each line
sed 's/\.fastq\.gz$//' names.txt         # strip a suffix
sed -n '1,5p' file                       # print lines 1–5 only
sed '/^$/d' file                         # delete empty lines
sed -i.bak 's/old/new/g' config.txt      # edit in place, keep a .bak copy
~~~
!> §sed -i§ without a backup suffix rewrites the file with no undo. Test without §-i§ first.

## find and xargs
~~~bash
find data/ -name '*.fastq.gz' -size +100M      # big FASTQ files
find . -name '*.tmp' -mtime +7 -delete         # tmp files older than 7 days
find data/ -name '*.fastq.gz' | xargs -n 1 -P 4 md5sum > checksums.md5
md5sum -c checksums.md5                        # verify later
~~~
§xargs -P 4§ runs four processes at once, a cheap way to use more CPU cores.

## Variables, loops and conditionals
~~~bash
sample="S01"
echo "Processing $\{sample}"              # braces separate the name from text
for f in data/*_R1.fastq.gz; do
  base=$(basename "$f" _R1.fastq.gz)       # strip folder and suffix
  echo "$base"
done
if [[ -s "results/$\{sample}.bam" ]]; then   # -s: exists and not empty
  echo "done already"
fi
~~~
Always put variables in double quotes (§"$f"§): file names with spaces otherwise split into several arguments.

## Your first proper script
~~~bash
#!/usr/bin/env bash
# count_reads.sh: print read counts for every FASTQ in a folder
set -euo pipefail

dir="$\{1:?usage: count_reads.sh <folder>}"   # first argument, required

printf "sample\treads\n"
for f in "$dir"/*.fastq.gz; do
  n=$(( $(zcat "$f" | wc -l) / 4 ))
  printf "%s\t%d\n" "$(basename "$f" .fastq.gz)" "$n"
done
~~~
Run it with §chmod +x count_reads.sh§ then §./count_reads.sh data/raw > counts.tsv§. §set -euo pipefail§ stops the script on the first error, on unset variables and on failures inside pipes.

@ex
Count how many variants in §calls.vcf§ are SNPs (REF and ALT, columns 4 and 5, both exactly one base long).
@hint
In awk, §length($4) == 1§. Skip lines starting with §#§.
@sol
~~~bash
awk -F'\t' '!/^#/ && length($4) == 1 && length($5) == 1' calls.vcf | wc -l
~~~
Multi-allelic sites like §A,T§ in column 5 are excluded by this rule, which is usually what you want for a quick count.

@ex
Rename every file like §S01.R1.fq.gz§ to §S01_R1.fastq.gz§ in the current folder. Print the planned commands first, then run them.
@hint
Loop over §*.R1.fq.gz *.R2.fq.gz§; build the new name with §sed§ or parameter expansion; prefix §mv§ with §echo§ for a dry run.
@sol
~~~bash
for f in *.R[12].fq.gz; do
  new=$(echo "$f" | sed -E 's/\.(R[12])\.fq\.gz$/_\1.fastq.gz/')
  echo mv "$f" "$new"      # remove "echo" once the output looks right
done
~~~

@ex
Make a sample sheet §samples.csv§ with columns §sample,fastq_1,fastq_2§ from all §*_R1.fastq.gz§ files in §data/§, using absolute paths.
@hint
§realpath§ gives absolute paths. Derive the R2 name by replacing §_R1§ with §_R2§.
@sol
~~~bash
echo "sample,fastq_1,fastq_2" > samples.csv
for r1 in data/*_R1.fastq.gz; do
  r2="$\{r1/_R1/_R2}"
  s=$(basename "$r1" _R1.fastq.gz)
  echo "$s,$(realpath "$r1"),$(realpath "$r2")" >> samples.csv
done
~~~
This is exactly the input format many nf-core pipelines expect.

@project
Write §qc_summary.sh§ that takes a folder of FASTQ files and writes a TSV with sample, read count, mean read length and percentage of reads containing §N§. Use §set -euo pipefail§, check that the folder exists, print usage on wrong arguments, and keep it under 40 lines. Commit it to a GitHub repository with a short README showing an example run.

@res course | The Unix Shell: loops and scripts | https://swcarpentry.github.io/shell-novice/05-loop.html | Carpentries episodes 5–7 (loops, scripts, finding things).
@res book | The AWK Programming Language (2nd ed., 2023) | https://awk.dev/ | By the original authors; chapter 1 alone is enough for daily work.
@res docs | GNU grep manual | https://www.gnu.org/software/grep/manual/grep.html | Regular expression details and every option.
@res docs | GNU sed manual | https://www.gnu.org/software/sed/manual/sed.html | Reference with many examples.
@res practice | Bioinformatics one-liners (Stephen Turner) | https://github.com/stephenturner/oneliners | Real one-liners to read and re-type.
@res tool | ShellCheck | https://www.shellcheck.net/ | Paste a script and it explains likely bugs.

@check I search files with grep using anchors, character classes and §-E§
@check I filter rows and compute sums or counts with awk
@check I rename many files safely with a dry run first
@check I use §find§ with §-name§, §-size§ or §-mtime§ and act on the results
@check I quote variables and know why it matters
@check I wrote a script with arguments, a loop and §set -euo pipefail§
@check My scripts pass ShellCheck without warnings
`,

advanced: String.raw`
@time 10–12 h
@goal Write robust Bash with functions, argument parsing, traps and error messages
@goal Run work in parallel and keep it running after you log out
@goal Work on remote servers with ssh, rsync and tmux
@goal Use process substitution and know when to switch from Bash to Python

## Robust scripts
~~~bash
#!/usr/bin/env bash
set -euo pipefail
IFS=$'\n\t'

log() { printf '[%(%F %T)T] %s\n' -1 "$*" >&2; }   # timestamped, to stderr
die() { log "ERROR: $*"; exit 1; }

usage() {
  cat <<EOF
Usage: $(basename "$0") -i <input_dir> -o <out_dir> [-t threads]
EOF
  exit 1
}

threads=4
while getopts ":i:o:t:h" opt; do
  case $opt in
    i) in_dir=$OPTARG ;;
    o) out_dir=$OPTARG ;;
    t) threads=$OPTARG ;;
    h|*) usage ;;
  esac
done
[[ -n "$\{in_dir:-}" && -n "$\{out_dir:-}" ]] || usage
[[ -d "$in_dir" ]] || die "input folder not found: $in_dir"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT      # cleaned up even if the script fails

mkdir -p "$out_dir"
log "using $threads threads, tmp=$tmp"
~~~
Key ideas: errors go to stderr (§>&2§) so they do not pollute output files; §trap ... EXIT§ always runs cleanup; §$\{var:-}§ avoids an "unbound variable" error under §set -u§ when checking whether something is set.

!> §set -e§ has surprising exceptions: it does not trigger inside §if§ conditions, in commands before §&&§ or §||§, or in functions called from those places. Check important commands explicitly.

## Process substitution and here-docs
~~~bash
# compare two sorted ID lists without temp files
comm -12 <(cut -f1 a.tsv | sort -u) <(cut -f1 b.tsv | sort -u)

# diff the headers of two VCFs
diff <(bcftools view -h a.vcf.gz) <(bcftools view -h b.vcf.gz)
~~~
§<(cmd)§ makes the output of a command look like a file name.

## Parallel work
~~~bash
# xargs: 8 jobs at a time
ls data/*_R1.fastq.gz | xargs -P 8 -I{} sh -c 'fastqc -q {} -o qc/'

# GNU parallel: clearer syntax, logs and resumable runs
parallel -j 8 --joblog jobs.log --resume \
  'fastqc -q {} -o qc/' ::: data/*.fastq.gz
~~~
GNU parallel's §--joblog§ plus §--resume§ lets you restart only failed or missing jobs. For more than a handful of steps, a workflow manager (Nextflow) is the better tool.

## Remote work
~~~bash
ssh user@server                      # log in
ssh-keygen -t ed25519                # make a key once
ssh-copy-id user@server              # install it: no more passwords
rsync -avP data/ user@server:proj/data/     # copy, resumable, shows progress
rsync -avP --dry-run results/ backup/       # always preview big syncs
~~~
Add hosts to §~/.ssh/config§ so §ssh hpc§ is enough:
~~~text
Host hpc
    HostName login.cluster.example.org
    User myname
    IdentityFile ~/.ssh/id_ed25519
~~~
§rsync§ trailing slash rule: §src/§ copies the contents, §src§ copies the folder itself.

### Keep jobs alive with tmux
¦ Action ¦ Keys / command
¦ new named session ¦ §tmux new -s qc§
¦ detach (leave it running) ¦ Ctrl+b then d
¦ list sessions ¦ §tmux ls§
¦ re-attach ¦ §tmux attach -t qc§
¦ split pane ¦ Ctrl+b then % (vertical) or " (horizontal)

## Know when to stop using Bash
Switch to Python when you need data structures beyond lists of strings, real error handling, floating-point maths, or anything longer than about 100 lines. Bash is glue; it is excellent at running other programs and poor at being a programming language.

@ex
Write a function §check_tools§ that takes command names and exits with a clear message listing all that are missing, e.g. §check_tools samtools fastqc bwa§.
@hint
§command -v name >/dev/null 2>&1§ succeeds if a command exists. Collect the missing ones in an array.
@sol
~~~bash
check_tools() {
  local missing=()
  for t in "$@"; do
    command -v "$t" >/dev/null 2>&1 || missing+=("$t")
  done
  if (( $\{#missing[@]} )); then
    echo "Missing tools: $\{missing[*]}" >&2
    exit 1
  fi
}
~~~

@ex
List sample IDs present in §metadata.tsv§ (column 1, with header) but with no FASTQ file in §data/§ (§<id>_R1.fastq.gz§). No temporary files.
@hint
Two sorted lists and §comm -23§ (lines only in the first list), with process substitution.
@sol
~~~bash
comm -23 \
  <(tail -n +2 metadata.tsv | cut -f1 | sort -u) \
  <(ls data/ | sed -n 's/_R1\.fastq\.gz$//p' | sort -u)
~~~

@ex
A script must download a list of URLs, retrying each up to 3 times, and stop the whole run if any still fails. Sketch it.
@hint
§curl -fsSL --retry 3§ handles retries; §-f§ turns HTTP errors into a non-zero exit code. Read URLs with §while read -r url§.
@sol
~~~bash
set -euo pipefail
while read -r url; do
  [[ -z "$url" || "$url" == \#* ]] && continue
  curl -fsSL --retry 3 -o "downloads/$(basename "$url")" "$url" \
    || { echo "failed: $url" >&2; exit 1; }
done < urls.txt
~~~

@project
Turn your §qc_summary.sh§ into a proper command-line tool: §getopts§ options for input, output and threads, a §--help§ text, dependency check, a temporary folder cleaned with §trap§, parallel processing per file, and a log written to stderr. Add a §tests/§ folder with two tiny FASTQ files and a §make test§ (or §bash tests/run.sh§) that checks the output. Then decide, in the README, which parts you would rewrite in Python and why.

@res book | Bash Guide (Greg's Wiki) | https://mywiki.wooledge.org/BashGuide | Precise and opinionated; read the "BashPitfalls" page too.
@res docs | Bash Pitfalls | https://mywiki.wooledge.org/BashPitfalls | Fifty-plus common bugs and their fixes.
@res docs | GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/bash.html | The official reference for expansions, traps and getopts.
@res docs | GNU Parallel tutorial | https://www.gnu.org/software/parallel/parallel_tutorial.html | Joblogs, resume and remote execution.
@res video | Missing Semester: Shell tools and scripting | https://missing.csail.mit.edu/2020/shell-tools/ | Also see the lecture on command-line environment (tmux, ssh).
@res book | Bioinformatics Data Skills (Vince Buffalo) | https://www.oreilly.com/library/view/bioinformatics-data-skills/9781449367480/ | Chapters 3, 7 and 12 are shell-for-genomics classics.

@check I write scripts with getopts, usage text and errors to stderr
@check I use §trap§ to clean temporary files
@check I know the main exceptions to §set -e§
@check I run jobs in parallel with xargs or GNU parallel
@check I use ssh keys, an ssh config file and rsync with dry runs
@check I keep long jobs alive with tmux
@check I can explain when a task should move from Bash to Python
`
}
});
