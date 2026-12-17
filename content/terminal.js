S2S.topic({
id: "terminal",
title: "Terminal & shell",
blurb: "Set up a terminal, stop reaching for the file explorer, inspect large biological files, chain small tools into pipelines and write Bash scripts that fail safely.",
tiers: {

beginner: String.raw`
@time 8–10 h
@goal Set up a Bash terminal on Windows (WSL) or macOS and edit files with nano
@goal Move around the file system with absolute and relative paths
@goal Create, copy, move and delete files and folders without a file manager
@goal Look inside large text and gzipped files without opening an editor
@goal Combine commands with pipes and redirection, and read file permissions
@goal Find help for any command on your own

## Why bother with the terminal?
Almost every bioinformatics tool, every cluster and every cloud machine is driven from a shell. Clicking works for ten files; typing works for ten thousand, can be saved as a script, and can be repeated exactly next year. The goal of this level is not to memorise commands but to make the terminal your **default** way of working with files. It feels slow for about two weeks, then it becomes faster than any file explorer.

## Set up your terminal
### Windows: WSL2 + Ubuntu
Open PowerShell **as administrator** and run:
~~~powershell
wsl --install
~~~
Restart when asked. This installs WSL2 with Ubuntu by default; on first start you choose a Linux user name and password (the password is for §sudo§, nothing is shown while you type it). Install **Windows Terminal** from the Microsoft Store and pick "Ubuntu" from its drop-down menu. Then update the system once:
~~~bash
sudo apt update && sudo apt upgrade -y
~~~
¦ You want to… ¦ Do this
¦ reach Windows files from Linux ¦ §cd /mnt/c/Users/<your-name>/Desktop§
¦ reach Linux files from Windows Explorer ¦ type §\\wsl$\Ubuntu§ (or §\\wsl.localhost\Ubuntu§) in the address bar
¦ open the current Linux folder in Explorer ¦ §explorer.exe .§
¦ open the folder in VS Code ¦ §code .§ (install the "WSL" extension in VS Code first)
> Keep projects inside the Linux home folder (§~/projects/...§), not under §/mnt/c§. File access across the Windows/Linux boundary is much slower, which matters for FASTQ-sized data.

### macOS
Open **Terminal** (or iTerm2). The default shell is zsh, which is almost identical to Bash for everything on this page; run §bash§ to switch if a tutorial insists. Install the command-line developer tools with §xcode-select --install§ and use Homebrew (§brew install ...§) for extra tools.

### Edit files without leaving the terminal: nano
§nano notes.md§ opens (or creates) a file. The shortcuts are listed at the bottom of the screen; §^§ means Ctrl.
¦ Keys ¦ Action
¦ Ctrl+O, then Enter ¦ save ("write out")
¦ Ctrl+X ¦ exit (asks to save if needed)
¦ Ctrl+W ¦ search
¦ Ctrl+K / Ctrl+U ¦ cut the current line / paste it
¦ Alt+U ¦ undo

## The shell in one paragraph
A terminal is a window; the **shell** (usually Bash or zsh) is the program inside it that reads what you type, runs it and prints the result. Every command has the same shape: §command -options arguments§. In §ls -lh data/§ the command is §ls§, §-lh§ are two short options (long format, human-readable sizes) and §data/§ is the argument. The text before your cursor, such as §me@laptop:~/proj$§, is the **prompt**: user, machine, current folder. In tutorials a leading §$§ means "type this", so do not type the §$§ itself.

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
Paths starting with §/§ are **absolute**; everything else is **relative** to where you are. §.§ is the current folder, §..§ the parent, §~§ your home.

## Keyboard shortcuts that save hours
¦ Keys ¦ What it does
¦ Tab ¦ complete a file or command name; press twice to list options
¦ Up / Down ¦ walk through previous commands
¦ Ctrl+R ¦ search your history: type part of an old command, press Ctrl+R again for older matches
¦ Ctrl+A / Ctrl+E ¦ jump to start / end of the line
¦ Ctrl+W / Ctrl+U ¦ delete the previous word / everything before the cursor
¦ Ctrl+C ¦ cancel the running command (or the half-typed line)
¦ Ctrl+D ¦ end of input; on an empty prompt it closes the shell
¦ Ctrl+L ¦ clear the screen (same as §clear§)
¦ §!!§ ¦ repeat the last command, e.g. §sudo !!§
¦ §!$§ ¦ the last argument of the previous command, e.g. §mkdir results§ then §cd !$§

## Replace clicks with commands
¦ In a file explorer you would… ¦ In the terminal
¦ open a folder ¦ §cd folder§
¦ look at what is inside, with sizes ¦ §ls -lh§ (sorted by size: §ls -lhS§)
¦ make a new folder ¦ §mkdir -p results/qc§
¦ rename a file ¦ §mv old.txt new.txt§
¦ copy a file / a folder ¦ §cp a.txt b.txt§ / §cp -r refs/ refs_backup/§
¦ move into another folder ¦ §mv *.bam alignments/§
¦ delete ¦ §rm file§ / §rm -r folder§ (no recycle bin)
¦ search for a file by name ¦ §find . -name '*.vcf.gz'§
¦ search inside files ¦ §grep -rn 'BRCA1' notes/§
¦ check how big a folder is ¦ §du -sh data/§
¦ check free disk space ¦ §df -h .§
¦ unzip an archive ¦ §unzip x.zip§ or §tar -xzf x.tar.gz§
¦ download a file ¦ §curl -LO https://...§ or §wget https://...§
¦ open with the default program ¦ §explorer.exe file§ (WSL) or §open file§ (macOS)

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
!> §rm§ is permanent. Before running §rm -r something*§, run §ls something*§ first and read what it matches. Add §-i§ (§rm -ri§) to be asked before each deletion while you are learning.

## Make small test files yourself
You do not need real data to practise. A **here-document** writes several lines into a file:
~~~bash
cat > tiny.fastq <<'EOF'
@read1
ACGTNACGTA
+
IIIIIIIIII
@read2
GGGCCCAAAT
+
IIIIIIIIII
EOF
gzip -k tiny.fastq        # makes tiny.fastq.gz and keeps the original
~~~
Everything between the two §EOF§ lines goes into the file. Quoting the first §'EOF'§ stops the shell from changing §$§ signs inside.

## Looking inside files
¦ Command ¦ What it does ¦ Typical use
¦ §head -n 8 file§ ¦ first 8 lines ¦ check a header or first FASTQ reads
¦ §tail -n 20 file§ ¦ last 20 lines ¦ end of a log
¦ §tail -f log.txt§ ¦ follow a growing file ¦ watch a running job
¦ §less file§ ¦ scroll; §/word§ searches, §q§ quits ¦ any big file
¦ §less -S file§ ¦ do not wrap long lines ¦ wide tables, VCF
¦ §wc -l file§ ¦ count lines ¦ number of records
¦ §zcat file.gz | head§ ¦ read gzip without unpacking ¦ FASTQ, VCF
¦ §cut -f 1,3 file.tsv§ ¦ keep tab-separated columns 1 and 3 ¦ tables
¦ §cut -d, -f 2 file.csv§ ¦ columns of a comma-separated file ¦ CSV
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
Read it left to right: drop header lines, keep column 1, sort, count runs of identical lines, sort by count (numeric, reverse), show the top 10. Build pipes **one step at a time**: run the first command with §| head§, look at the output, then add the next step.

¦ Symbol ¦ Meaning
¦ §> out.txt§ ¦ write output to a file (overwrites!)
¦ §>> out.txt§ ¦ append to a file
¦ §2> err.txt§ ¦ write error messages to a file
¦ §&> all.txt§ ¦ output and errors to one file (Bash)
¦ §< in.txt§ ¦ use a file as input

## Wildcards
§*§ matches any characters, §?§ exactly one, §[12]§ one of the listed. §ls *_R1.fastq.gz§ lists all read-1 files. The **shell** expands the pattern before the command runs, so §echo *.txt§ shows what a pattern will match. Braces build lists: §mkdir -p proj/{data,results,scripts}§.

## Permissions: reading ls -l
~~~text
-rwxr-xr--  1 me  lab  1.2K Mar 3 10:15 run_qc.sh
drwxr-x---  4 me  lab  4.0K Mar 3 10:10 data
~~~
The first character is the type (§-§ file, §d§ directory, §l§ link). Then three groups of §rwx§ for the **user** (owner), the **group** and **others**: read, write, execute. For a folder, "execute" means "may enter it".
~~~bash
chmod +x run_qc.sh        # make a script executable
./run_qc.sh               # run it from the current folder
chmod 600 ~/.ssh/id_ed25519   # private key: only you can read/write
chmod -R g+r shared/      # give the group read access, recursively
~~~
"Permission denied" when running a script nearly always means the execute bit is missing, or you are trying to write somewhere you do not own.

## Environment variables and PATH
~~~bash
echo $HOME              # your home folder
echo $PATH              # folders searched for commands, separated by :
which python            # which file runs when you type "python"
export GENOME=~/refs/GRCh38.fa    # a variable for this session
~~~
When you type §fastqc§, the shell looks in each folder of §$PATH§ from left to right. To run your own scripts from anywhere, put them in §~/bin§ and add that folder to PATH in your startup file (§~/.bashrc§ for Bash, §~/.zshrc§ for zsh):
~~~bash
mkdir -p ~/bin
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc        # reload without opening a new terminal
~~~

## Getting help without AI
- §man ls§: the full manual (§q§ to quit, §/pattern§ to search).
- §ls --help§: a short summary for most GNU tools.
- §type cmd§ or §which cmd§: what will actually run.
- §tldr tar§: community examples for common commands (install the §tldr§ client, or use the website).
- [explainshell.com](https://explainshell.com/) breaks any command line into its parts.

## A 15-minute daily drill
Do this every working day for three weeks. Habits, not knowledge, are what make the terminal feel natural.
1. **3 min, navigate:** open the terminal in your project, list it, move into two sub-folders and back with §cd -§, check sizes with §du -sh *§.
2. **5 min, one question:** answer one real question about a file with a pipe (how many reads, which sample has most rows, which genes appear twice).
3. **4 min, one option:** open §man§ for a command you used today and try one option you did not know.
4. **3 min, write it down:** append the command and a one-line explanation to §~/cheatsheet.md§ (§nano ~/cheatsheet.md§ or §echo "..." >> ~/cheatsheet.md§).
> House rule for the first two weeks: every file operation (create, rename, move, copy, delete, unzip, download) happens in the terminal. If you catch yourself opening the file explorer, close it and look up the command in the table above.

@ex
**Warm-up.** Without a file explorer: go to your home folder, create §practice/day1§, move into it, then print the full path of where you are.
@hint
§cd§, §mkdir -p§, §cd§, §pwd§. You can use §cd !$§ to enter the folder you just created.
@sol
~~~bash
cd ~
mkdir -p practice/day1
cd practice/day1
pwd
~~~

@ex
Create the folders §project/data/raw§, §project/results§ and §project/scripts§ with **one** command, then show all folders.
@hint
§mkdir -p§ accepts several paths, and brace expansion §{a,b}§ builds them. §find project -type d§ prints folders.
@sol
~~~bash
mkdir -p project/{data/raw,results,scripts}
find project -type d
~~~

@ex
Create the two-read §tiny.fastq§ from the lesson with a here-document, compress it with §gzip -k§, and count the reads in the §.gz§ file with a single command.
@hint
Each read takes four lines. Count lines of the decompressed stream with §wc -l§ and divide by 4 using §$(( ))§.
@sol
~~~bash
echo $(( $(zcat tiny.fastq.gz | wc -l) / 4 ))    # prints 2
~~~

@ex
Make §samples.tsv§ with a header line §sample<TAB>condition§ and five samples (three "control", two "treated"). Then print how many samples each condition has.
@hint
In a here-document you can type a real tab (or use §printf§ with §\t§). Skip the header with §tail -n +2§, then §cut -f 2 | sort | uniq -c§.
@sol
~~~bash
printf "sample\tcondition\nS1\tcontrol\nS2\tcontrol\nS3\ttreated\nS4\tcontrol\nS5\ttreated\n" > samples.tsv
tail -n +2 samples.tsv | cut -f 2 | sort | uniq -c
#       3 control
#       2 treated
~~~

@ex
List the files in your home folder sorted by size (largest first) with human-readable sizes, then find the three biggest folders inside it.
@hint
§ls -lhS§ sorts files by size. For folders, §du -sh *§ gives sizes; pipe it into §sort -h§ (human-numeric sort) and §tail -n 3§.
@sol
~~~bash
cd ~
ls -lhS
du -sh */ | sort -h | tail -n 3
~~~

@ex
Write §hello.sh§ in nano that prints "Hello from the terminal" and today's date. Run it as §./hello.sh§. What error do you see before you fix the permissions, and how do you fix it?
@hint
First line §#!/usr/bin/env bash§, then two §echo§ lines; §date§ prints the date. You will see "Permission denied" until you add the execute bit.
@sol
~~~bash
nano hello.sh
# inside nano type:
#   #!/usr/bin/env bash
#   echo "Hello from the terminal"
#   date
# save with Ctrl+O, Enter; exit with Ctrl+X
./hello.sh            # bash: ./hello.sh: Permission denied
chmod +x hello.sh
./hello.sh
~~~

@ex
Make §hello.sh§ runnable from **any** folder by typing just §hello.sh§. Check which file the shell finds.
@hint
Create §~/bin§, move the script there, add §~/bin§ to PATH in §~/.bashrc§ (or §~/.zshrc§), reload it, then use §which§.
@sol
~~~bash
mkdir -p ~/bin
mv hello.sh ~/bin/
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
cd /tmp && hello.sh
which hello.sh        # /home/<you>/bin/hello.sh
~~~

@ex
Run §ls tiny.fastq missing.txt§. Save the normal output in §out.txt§ and the error in §err.txt§ with one command, then show both files. Then repeat, appending both to §all.log§.
@hint
§>§ redirects standard output, §2>§ standard error, §&>>§ appends both (Bash).
@sol
~~~bash
ls tiny.fastq missing.txt > out.txt 2> err.txt
cat out.txt     # tiny.fastq
cat err.txt     # ls: cannot access 'missing.txt': No such file or directory
ls tiny.fastq missing.txt &>> all.log
~~~

@project
Download a small public FASTQ (for example from the [nf-core test datasets](https://github.com/nf-core/test-datasets)) using only the terminal (§curl -LO§). Inside a new project folder, write §notes.md§ in nano with: the number of reads, the length of the first read (§head -n 2 | tail -n 1 | tr -d '\n' | wc -c§), and the five most common first 10 bases (§awk 'NR % 4 == 2' | cut -c 1-10 | sort | uniq -c | sort -nr | head -5§). Paste each command you used under its answer. Do the whole project without opening a file explorer once.

@res course | The Unix Shell (Software Carpentry) | https://swcarpentry.github.io/shell-novice/ | The standard hands-on lesson; do episodes 1–5 with its example data.
@res practice | Command line basics (sandbox.bio) | https://sandbox.bio/tutorials/terminal-basics | A real terminal in the browser with bioinformatics files: nothing to install.
@res book | The Linux Command Line (William Shotts) | https://linuxcommand.org/tlcl.php | Free book; Part 1 covers this whole level in depth.
@res video | The Missing Semester: Course overview + the shell | https://missing.csail.mit.edu/2020/course-shell/ | MIT lecture (video and notes); a good second explanation.
@res course | Ryan's Linux Tutorial | https://ryanstutorials.net/linuxtutorial/ | Short, friendly pages with small exercises; good for revision.
@res book | Bite Size Command Line! (Julia Evans) | https://wizardzines.com/zines/bite-size-command-line/ | Illustrated zine; one command per page. Paid, but a great reference.
@res docs | Install WSL (Microsoft) | https://learn.microsoft.com/en-us/windows/wsl/install | Official setup guide, including troubleshooting.
@res tool | tldr pages | https://tldr.sh/ | Practical examples for common commands, shorter than man pages.

@check My terminal is set up (WSL Ubuntu or macOS) and I know where my project files live
@check I can explain the difference between an absolute and a relative path
@check I create, rename, move and delete folders from the terminal without hesitation
@check I use Tab completion and Ctrl+R every day
@check I edit and save a file in nano
@check I count reads in a gzipped FASTQ with one command
@check I can build a pipe with cut, sort and uniq to tally a column
@check I know when §>§ overwrites and use §>>§ to append
@check I read §ls -l§ permissions and fix "Permission denied" with §chmod +x§
@check I look up options with §man§ or §--help§ before searching online
`,

intermediate: String.raw`
@time 10–12 h
@goal Search text with grep and regular expressions
@goal Filter, reshape and summarise columns with awk
@goal Edit streams with sed
@goal Answer real questions about FASTA, FASTQ, GTF, BED and VCF files from the command line
@goal Find files and run a command on each of them
@goal Write a small, reusable Bash script with arguments and a loop

## Make practice files
Create these once; every example and exercise on this level uses them.
~~~bash
mkdir -p ~/practice/int && cd ~/practice/int

cat > seqs.fa <<'EOF'
>geneA some description
ATGGCGTACG
TTAGC
>geneB
ATGAAATTTGGGCCC
>geneC another one
ATGNNNACGT
EOF

printf "chr1\t100\t600\tpeak1\nchr1\t1000\t3500\tpeak2\nchr2\t50\t250\tpeak3\nchrX\t700\t2700\tpeak4\n" > peaks.bed

printf "##fileformat=VCFv4.2\n#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\nchr1\t120\t.\tA\tG\t50\tPASS\tDP=30\nchr1\t900\t.\tAT\tA\t20\tPASS\tDP=12\nchr2\t75\t.\tC\tT\t99\tPASS\tDP=45\nchrX\t1500\t.\tG\tC,T\t35\tPASS\tDP=20\n" > calls.vcf

printf 'chr1\tensembl\tgene\t100\t900\t.\t+\t.\tgene_id "G1"; gene_name "TP53";\nchr1\tensembl\texon\t100\t300\t.\t+\t.\tgene_id "G1"; gene_name "TP53";\nchr2\tensembl\tgene\t50\t400\t.\t-\t.\tgene_id "G2"; gene_name "BRCA1";\nchrX\tensembl\tgene\t600\t3000\t.\t+\t.\tgene_id "G3"; gene_name "XIST";\n' > genes.gtf
~~~

## grep: find lines
~~~bash
grep -c '^>' seqs.fa                   # count FASTA headers
grep -v '^#' calls.vcf | head          # drop comment lines
grep -i 'error' run.log                # case-insensitive
grep -n 'TP53' genes.gtf               # show line numbers
grep -E 'chr(1|2)\b' peaks.bed         # extended regex: alternatives
grep -w 'TP53' genes.txt               # whole word only
grep -r 'TODO' scripts/                # search a folder recursively
grep -o 'gene_name "[^"]*"' genes.gtf  # print only the matching part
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
¦ §{3}§ ¦ exactly three of the previous item (with §-E§)

## awk: columns and conditions
awk reads a file line by line, splits each line into fields §$1§, §$2§ … and runs §condition { action }§.
~~~bash
# keep variants with QUAL > 30 (column 6), skipping headers
awk -F'\t' '!/^#/ && $6 > 30' calls.vcf

# total and mean length of BED intervals
awk -F'\t' '{ len = $3 - $2; sum += len } END { print NR, sum, sum/NR }' peaks.bed

# per-chromosome counts with an associative array
awk -F'\t' '!/^#/ { n[$1]++ } END { for (c in n) print c, n[c] }' calls.vcf

# print header plus rows where column 2 equals "treated"
awk -F'\t' 'NR == 1 || $2 == "treated"' samples.tsv

# reorder columns and keep tabs in the output
awk -F'\t' -v OFS='\t' '{ print $4, $1, $2, $3 }' peaks.bed
~~~
§-F'\t'§ sets the input separator, §OFS§ the output separator; §NR§ is the line number; §NF§ the number of fields; §END§ runs once after the last line.

## sed: replace in a stream
~~~bash
sed 's/chr//' peaks.bed                  # first "chr" on each line
sed 's/\.fastq\.gz$//' names.txt         # strip a suffix
sed -n '1,5p' file                       # print lines 1–5 only
sed '/^$/d' file                         # delete empty lines
sed -i.bak 's/old/new/g' config.txt      # edit in place, keep a .bak copy
~~~
!> §sed -i§ without a backup suffix rewrites the file with no undo. Test without §-i§ first. On macOS, §sed -i§ needs an argument: §sed -i '' 's/a/b/' file§.

## Biological file formats at a glance
¦ Format ¦ Layout ¦ Coordinates ¦ Quick look
¦ FASTA ¦ §>id description§ then sequence lines (may wrap) ¦ none ¦ §grep -c '^>'§
¦ FASTQ ¦ 4 lines: §@id§, sequence, §+§, qualities ¦ none ¦ lines ÷ 4
¦ BED ¦ tab-separated: chrom, start, end, … ¦ 0-based start, end exclusive ¦ §awk '{s+=$3-$2} END{print s}'§
¦ GTF/GFF ¦ 9 tab columns; attributes in column 9 ¦ 1-based, end inclusive ¦ §cut -f3 | sort | uniq -c§
¦ VCF ¦ §##§ meta lines, §#CHROM§ header, one row per site ¦ 1-based ¦ §grep -vc '^#'§
!> BED and GTF/VCF count positions differently. A BED interval §chr1 99 200§ is the same bases as §chr1:100-200§ in 1-based tools. Off-by-one errors here are among the most common bugs in genomics.

## find and xargs
~~~bash
find data/ -name '*.fastq.gz' -size +100M      # big FASTQ files
find . -name '*.tmp' -mtime +7 -delete         # tmp files older than 7 days
find data/ -name '*.fastq.gz' | xargs -n 1 -P 4 md5sum > checksums.md5
md5sum -c checksums.md5                        # verify later
~~~
§xargs -P 4§ runs four processes at once, a cheap way to use more CPU cores. If file names might contain spaces, use §find ... -print0 | xargs -0 ...§.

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
while read -r id; do                      # loop over lines of a file
  echo "sample: $id"
done < ids.txt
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
List the sequence IDs in §seqs.fa§ without the §>§ and without the description.
@hint
§grep '^>'§ keeps headers; §cut -d' ' -f1§ keeps the first word; §sed 's/^>//'§ removes the §>§.
@sol
~~~bash
grep '^>' seqs.fa | cut -d' ' -f1 | sed 's/^>//'
# geneA
# geneB
# geneC
~~~

@ex
Print the length of every sequence in §seqs.fa§. Careful: §geneA§ is split over two lines.
@hint
In awk, on a header line print the previous ID and length, then reset; on other lines add §length($0)§. Print the last one in §END§.
@sol
~~~bash
awk '/^>/ { if (id) print id "\t" len; id = substr($1, 2); len = 0; next }
     { len += length($0) }
     END { if (id) print id "\t" len }' seqs.fa
# geneA 15, geneB 15, geneC 10
~~~

@ex
Count the variants in §calls.vcf§ that are SNPs (REF and ALT both exactly one base). Then count the indels.
@hint
§length($4) == 1 && length($5) == 1§; skip lines starting with §#§. An indel has REF and ALT of different lengths (for simple, single-ALT sites).
@sol
~~~bash
awk -F'\t' '!/^#/ && length($4) == 1 && length($5) == 1' calls.vcf | wc -l   # 2
awk -F'\t' '!/^#/ && $5 !~ /,/ && length($4) != length($5)' calls.vcf | wc -l  # 1
~~~
The multi-allelic site (§C,T§) is excluded from both counts, which is usually what you want for a quick look.

@ex
From §peaks.bed§ keep only intervals longer than 1000 bp and write them as 1-based region strings like §chr1:1001-3500§.
@hint
Length is §$3 - $2§. BED start is 0-based, so add 1 to the start; the end stays the same.
@sol
~~~bash
awk -F'\t' '$3 - $2 > 1000 { print $1 ":" $2 + 1 "-" $3 }' peaks.bed
# chr1:1001-3500
# chrX:701-2700
~~~

@ex
From §genes.gtf§ count the **genes** (column 3 is "gene") per chromosome, and list all gene names sorted alphabetically.
@hint
awk with §$3 == "gene"§ and an array. For names, §grep -o 'gene_name "[^"]*"'§ then §cut -d'"' -f2§ and §sort -u§.
@sol
~~~bash
awk -F'\t' '$3 == "gene" { n[$1]++ } END { for (c in n) print c, n[c] }' genes.gtf
awk -F'\t' '$3 == "gene"' genes.gtf | grep -o 'gene_name "[^"]*"' | cut -d'"' -f2 | sort -u
# BRCA1  TP53  XIST
~~~

@ex
Rename every file like §S01.R1.fq.gz§ to §S01_R1.fastq.gz§ in the current folder. Print the planned commands first, then run them. (Make test files with §touch S01.R1.fq.gz S01.R2.fq.gz S02.R1.fq.gz S02.R2.fq.gz§.)
@hint
Loop over §*.R[12].fq.gz§; build the new name with §sed -E§; prefix §mv§ with §echo§ for a dry run.
@sol
~~~bash
for f in *.R[12].fq.gz; do
  new=$(echo "$f" | sed -E 's/\.(R[12])\.fq\.gz$/_\1.fastq.gz/')
  echo mv "$f" "$new"      # remove "echo" once the output looks right
done
~~~

@ex
Make a sample sheet §samples.csv§ with columns §sample,fastq_1,fastq_2§ from all §*_R1.fastq.gz§ files in §data/§, using absolute paths. (Make test files with §mkdir -p data && touch data/A_R1.fastq.gz data/A_R2.fastq.gz data/B_R1.fastq.gz data/B_R2.fastq.gz§.)
@hint
§realpath§ gives absolute paths. Derive the R2 name with §$\{r1/_R1/_R2}§.
@sol
~~~bash
echo "sample,fastq_1,fastq_2" > samples.csv
for r1 in data/*_R1.fastq.gz; do
  r2="$\{r1/_R1/_R2}"
  s=$(basename "$r1" _R1.fastq.gz)
  echo "$s,$(realpath "$r1"),$(realpath "$r2")" >> samples.csv
done
cat samples.csv
~~~
This is exactly the input format many nf-core pipelines expect.

@ex
Write §fasta_stats.sh§: it takes a FASTA file as its only argument and prints the number of sequences, the total length and the mean length. It must print a usage message if the argument is missing and fail if the file does not exist.
@hint
§$\{1:?usage...}§ handles the missing argument; §[[ -f "$fa" ]] || { echo ... >&2; exit 1; }§ checks the file. Reuse the awk length logic and compute totals in §END§.
@sol
~~~bash
#!/usr/bin/env bash
set -euo pipefail
fa="$\{1:?usage: fasta_stats.sh <file.fa>}"
[[ -f "$fa" ]] || { echo "not found: $fa" >&2; exit 1; }
awk '/^>/ { n++; next } { total += length($0) }
     END { printf "sequences\t%d\ntotal_bp\t%d\nmean_bp\t%.1f\n", n, total, (n ? total/n : 0) }' "$fa"
~~~

@project
Write §qc_summary.sh§ that takes a folder of FASTQ files and writes a TSV with sample, read count, mean read length and percentage of reads containing §N§. Use §set -euo pipefail§, check that the folder exists, print usage on wrong arguments, and keep it under 40 lines. Test it on tiny files you made with here-documents. Put it in a GitHub repository with a short README showing an example run.

@res course | The Unix Shell: loops, scripts and finding things | https://swcarpentry.github.io/shell-novice/05-loop.html | Carpentries episodes 5–7.
@res book | The AWK Programming Language (2nd ed., 2023) | https://awk.dev/ | By the original authors; chapter 1 alone is enough for daily work.
@res book | Data Science at the Command Line (2nd ed.) | https://jeroenjanssens.com/dsatcl/ | Free online book: CSV tools, pipelines and turning one-liners into tools.
@res video | Missing Semester: Data wrangling | https://missing.csail.mit.edu/2020/data-wrangling/ | Lecture on grep, sed, awk and regular expressions on real logs.
@res docs | GNU grep manual | https://www.gnu.org/software/grep/manual/grep.html | Regular expression details and every option.
@res docs | GNU sed manual | https://www.gnu.org/software/sed/manual/sed.html | Reference with many examples.
@res practice | Bioinformatics one-liners (Stephen Turner) | https://github.com/stephenturner/oneliners | Real one-liners to read, run and re-type.
@res tool | ShellCheck | https://www.shellcheck.net/ | Paste a script and it explains likely bugs.

@check I search files with grep using anchors, character classes and §-E§
@check I filter rows and compute sums or counts with awk
@check I compute FASTA sequence lengths, including wrapped sequences
@check I convert between BED (0-based) and 1-based coordinates without thinking twice
@check I pull attributes out of a GTF column with grep -o or awk
@check I rename many files safely with a dry run first
@check I use §find§ with §-name§, §-size§ or §-mtime§ and act on the results
@check I quote variables and know why it matters
@check I wrote a script with arguments, a loop and §set -euo pipefail§, and it passes ShellCheck
`,

advanced: String.raw`
@time 12–14 h
@goal Write robust Bash with functions, argument parsing, traps and error messages
@goal Use specialised command-line tools (seqkit, samtools, bcftools, bedtools) in pipes
@goal Run work in parallel and keep it running after you log out
@goal Work on remote servers with ssh keys, an ssh config, rsync and tmux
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
Usage: $(basename "$0") -i <input_dir> -o <out_dir> [-t threads] [-n]
  -n  dry run: print what would be done
EOF
  exit 1
}

threads=4
dry=0
while getopts ":i:o:t:nh" opt; do
  case $opt in
    i) in_dir=$OPTARG ;;
    o) out_dir=$OPTARG ;;
    t) threads=$OPTARG ;;
    n) dry=1 ;;
    h|*) usage ;;
  esac
done
[[ -n "$\{in_dir:-}" && -n "$\{out_dir:-}" ]] || usage
[[ -d "$in_dir" ]] || die "input folder not found: $in_dir"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT      # cleaned up even if the script fails

mkdir -p "$out_dir"
log "using $threads threads, tmp=$tmp, dry=$dry"
~~~
Key ideas: errors go to stderr (§>&2§) so they do not pollute output files; §trap ... EXIT§ always runs cleanup; §$\{var:-}§ avoids an "unbound variable" error under §set -u§ when checking whether something is set.

!> §set -e§ has surprising exceptions: it does not trigger inside §if§ conditions, in commands before §&&§ or §||§, or in functions called from those places. Check important commands explicitly.

## Specialised tools beat hand-written awk
For real data, use tools that understand the formats (install them with conda/mamba from bioconda):
¦ Task ¦ Command
¦ FASTA/FASTQ summary (count, lengths, N50) ¦ §seqkit stats -a *.fastq.gz§
¦ Pull sequences by ID ¦ §seqkit grep -f ids.txt seqs.fa > subset.fa§
¦ Count primary mapped reads in a BAM ¦ §samtools view -c -F 0x904 sample.bam§
¦ Reads in a region (indexed BAM) ¦ §samtools view -c sample.bam chr1:1000000-2000000§
¦ Count SNPs in a VCF ¦ §bcftools view -H -v snps calls.vcf.gz | wc -l§
¦ Filter by quality ¦ §bcftools view -i 'QUAL>30' -Oz -o pass.vcf.gz calls.vcf.gz§
¦ Peaks overlapping genes ¦ §bedtools intersect -a peaks.bed -b genes.bed -u§
¦ Sort a BED file ¦ §sort -k1,1 -k2,2n peaks.bed§
§-F 0x904§ removes unmapped (0x4), secondary (0x100) and supplementary (0x800) alignments so each read is counted once. All of these read from stdin and write to stdout, so they combine with pipes.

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
¦ split pane ¦ Ctrl+b then % (side by side) or " (top and bottom)
¦ move between panes ¦ Ctrl+b then an arrow key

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
Show that §trap§ cleanup really runs: write a script that creates a temporary folder, prints its path, then fails on purpose with §false§. After it exits, check that the folder is gone.
@hint
§tmp=$(mktemp -d)§, §trap 'rm -rf "$tmp"' EXIT§, §set -e§, then §false§. Print the path before failing and test it afterwards with §ls§.
@sol
~~~bash
cat > trap_demo.sh <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
echo "$tmp" > last_tmp.txt   # remember the path for checking later
touch "$tmp/partial_result"
false                      # simulated failure
EOF
bash trap_demo.sh; echo "exit code: $?"      # exit code: 1
[[ -d "$(cat last_tmp.txt)" ]] && echo "still there" || echo "temp folder was removed"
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
Before a variant-calling run, check that the chromosome names in a VCF match the reference index (§ref.fa.fai§, names in column 1). Print names that appear in only one of them.
@hint
§comm -3§ prints lines unique to either input. Use §cut -f1§ on the §.fai§ and on the VCF body.
@sol
~~~bash
comm -3 \
  <(cut -f1 ref.fa.fai | sort -u) \
  <(grep -v '^#' calls.vcf | cut -f1 | sort -u)
~~~
A typical finding is §1§ vs §chr1§ naming: a classic cause of empty results.

@ex
A script must download a list of URLs, retrying each up to 3 times, and stop the whole run if any still fails. Sketch it.
@hint
§curl -fsSL --retry 3§ handles retries; §-f§ turns HTTP errors into a non-zero exit code. Read URLs with §while read -r url§.
@sol
~~~bash
set -euo pipefail
mkdir -p downloads
while read -r url; do
  [[ -z "$url" || "$url" == \#* ]] && continue
  curl -fsSL --retry 3 -o "downloads/$(basename "$url")" "$url" \
    || { echo "failed: $url" >&2; exit 1; }
done < urls.txt
~~~

@ex
Compute MD5 checksums of every §.fastq.gz§ under §data/§ using 4 parallel processes, save them, and later verify them. File names may contain spaces.
@hint
§find -print0§ with §xargs -0 -P 4 md5sum§; verify with §md5sum -c§.
@sol
~~~bash
find data/ -name '*.fastq.gz' -print0 | xargs -0 -n 1 -P 4 md5sum > checksums.md5
md5sum -c checksums.md5 | grep -v ': OK$' || echo "all files OK"
~~~
On macOS the equivalent tool is §md5 -r§ (or install GNU coreutils).

@ex
Add an §-n§ dry-run option to the robust script skeleton above: when it is set, every command that would change files is printed instead of executed.
@hint
Write a helper §run() { if (( dry )); then echo "+ $*"; else "$@"; fi; }§ and call every side-effecting command through it.
@sol
~~~bash
run() {
  if (( dry )); then
    printf '+ %q ' "$@"; echo
  else
    "$@"
  fi
}
run mkdir -p "$out_dir"
for f in "$in_dir"/*.fastq.gz; do
  run cp "$f" "$out_dir/"
done
~~~
§printf %q§ prints each argument quoted, so the dry-run output can be copied and run as is.

@ex
Write an §~/.ssh/config§ entry for a cluster, then copy your project to it with rsync, excluding Nextflow's §work/§ folder and §.git/§. Preview first.
@hint
§Host§, §HostName§, §User§, §IdentityFile§. rsync takes §--exclude§ several times; §--dry-run§ previews.
@sol
~~~bash
cat >> ~/.ssh/config <<'EOF'
Host hpc
    HostName login.cluster.example.org
    User myname
    IdentityFile ~/.ssh/id_ed25519
EOF
chmod 600 ~/.ssh/config
rsync -avP --exclude 'work/' --exclude '.git/' --dry-run ./ hpc:projects/rnaseq/
rsync -avP --exclude 'work/' --exclude '.git/' ./ hpc:projects/rnaseq/
~~~

@project
Turn your §qc_summary.sh§ into a proper command-line tool: §getopts§ options for input, output, threads and dry run, a help text, a dependency check, a temporary folder cleaned with §trap§, parallel processing per file, and a log written to stderr. Use §seqkit stats§ where it is faster than your awk. Add a §tests/§ folder with two tiny FASTQ files and a §bash tests/run.sh§ that checks the output. Then run it on a remote machine (or WSL as a stand-in) over ssh inside tmux, and write in the README which parts you would rewrite in Python and why.

@res book | Bash Guide (Greg's Wiki) | https://mywiki.wooledge.org/BashGuide | Precise and opinionated; the best free Bash text.
@res docs | Bash Pitfalls | https://mywiki.wooledge.org/BashPitfalls | Fifty-plus common bugs and their fixes.
@res docs | GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/bash.html | The official reference for expansions, traps and getopts.
@res docs | GNU Parallel tutorial | https://www.gnu.org/software/parallel/parallel_tutorial.html | Joblogs, resume and remote execution.
@res video | Missing Semester: Command-line environment | https://missing.csail.mit.edu/2020/command-line/ | Job control, tmux, dotfiles and ssh.
@res book | Bioinformatics Data Skills (Vince Buffalo) | https://www.oreilly.com/library/view/bioinformatics-data-skills/9781449367480/ | Chapters 3, 7 and 12 are shell-for-genomics classics.
@res docs | SeqKit documentation | https://bioinf.shenwei.me/seqkit/ | Every subcommand with examples; fast FASTA/FASTQ processing.
@res practice | OverTheWire: Bandit | https://overthewire.org/wargames/bandit/ | A game played entirely over ssh; each level teaches a command-line skill.

@check I write scripts with getopts, usage text, a dry-run option and errors to stderr
@check I use §trap§ to clean temporary files
@check I know the main exceptions to §set -e§
@check I use seqkit, samtools, bcftools or bedtools in pipes instead of hand-written parsing
@check I check chromosome naming consistency between files before running tools
@check I run jobs in parallel with xargs or GNU parallel
@check I use ssh keys, an ssh config file and rsync with dry runs and excludes
@check I keep long jobs alive with tmux
@check I can explain when a task should move from Bash to Python
`
}
});
