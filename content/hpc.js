S2S.topic({
id: "hpc",
title: "HPC & SLURM",
blurb: "Use a shared cluster properly: submit batch jobs, request the right resources, run hundreds of samples with job arrays and let Nextflow drive the scheduler.",
tiers: {

beginner: String.raw`
@time 5–7 h
@goal Explain login nodes, compute nodes, partitions and the scheduler
@goal Load software with environment modules
@goal Write and submit a batch script with sbatch
@goal Monitor, cancel and inspect jobs
@goal Choose the right file system for data and temporary files

## How a cluster is organised
You log in (§ssh user@cluster§) to a **login node**, shared by everyone. Real work runs on **compute nodes**, which you get by asking the **scheduler** (on most academic clusters: SLURM). Nodes are grouped into **partitions** (queues) with different limits, e.g. §short§ (≤ 4 h), §long§, §gpu§, §bigmem§.

!> Never run heavy work (alignment, large Python jobs, unzipping hundreds of files) on the login node. It slows down every other user, and admins may kill your process or suspend your account.

## Typical file systems
¦ Location ¦ Typical use ¦ Notes
¦ §$HOME§ ¦ scripts, configs ¦ small quota, backed up
¦ project / group space ¦ raw data, final results ¦ larger, sometimes backed up
¦ §/scratch§ ¦ intermediate files, Nextflow §work/§ ¦ fast and big, **not** backed up, often purged after N days
¦ §$TMPDIR§ on the node ¦ temporary files during one job ¦ deleted when the job ends
Names differ per cluster: read your cluster's documentation page first. Check your quota with the command it gives (often §quota -s§ or §df -h§ on the folder).

## Software with modules
~~~bash
module avail                 # what is installed
module spider samtools       # search (Lmod clusters)
module load samtools/1.21    # pin the version
module list                  # what is loaded
module purge                 # unload everything
~~~
If a tool is missing, use a container (Apptainer) or a conda environment in your project space instead of asking for root access.

## Your first batch script
~~~bash
#!/bin/bash
#SBATCH --job-name=flagstat
#SBATCH --partition=short
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=01:00:00
#SBATCH --output=logs/%x_%j.out
#SBATCH --error=logs/%x_%j.err

set -euo pipefail
module purge
module load samtools/1.21

samtools flagstat -@ "$SLURM_CPUS_PER_TASK" data/sample.bam > results/sample.flagstat.txt
~~~
~~~bash
mkdir -p logs results       # SLURM will not create the log folder for you
sbatch flagstat.sh          # prints: Submitted batch job 123456
~~~
§%x§ is the job name and §%j§ the job ID in log file names. §#SBATCH§ lines must come before the first command.

## Watching jobs
¦ Command ¦ What it shows
¦ §squeue --me§ ¦ your pending (PD) and running (R) jobs
¦ §scancel 123456§ ¦ cancel a job (§scancel -u $USER§ cancels all yours)
¦ §sacct -j 123456 --format=JobID,State,Elapsed,MaxRSS,ExitCode§ ¦ what happened after it finished
¦ §seff 123456§ ¦ CPU and memory efficiency summary (if installed)
¦ §sinfo§ ¦ partitions and their state
¦ §srun --pty --cpus-per-task=2 --mem=4G --time=01:00:00 bash§ ¦ interactive shell on a compute node

@ex
Write the §#SBATCH§ header for a job that needs 8 cores, 32 GB memory and 6 hours, with logs in §logs/§ named after the job.
@hint
§--cpus-per-task§, §--mem§, §--time§ in HH:MM:SS, §%x_%j§.
@sol
~~~bash
#!/bin/bash
#SBATCH --job-name=align
#SBATCH --cpus-per-task=8
#SBATCH --mem=32G
#SBATCH --time=06:00:00
#SBATCH --output=logs/%x_%j.out
#SBATCH --error=logs/%x_%j.err
~~~

@ex
Your job ended in seconds and no output appeared. What do you check, in order?
@hint
Logs, then accounting.
@sol
1. The §.err§ log for an error message (missing module, typo, file not found). 2. Whether the §logs/§ folder exists: if not, SLURM could not write logs and the job may fail silently. 3. §sacct -j <id>§ for the state and exit code (e.g. §FAILED§ with §1:0§, or §OUT_OF_MEMORY§).

@ex
Open an interactive session on a compute node with 2 cores for 30 minutes and check how many cores you got.
@hint
§srun --pty§ ... §bash§, then §nproc§ or §echo $SLURM_CPUS_PER_TASK§.
@sol
~~~bash
srun --pty --cpus-per-task=2 --mem=4G --time=00:30:00 bash
nproc
~~~

@ex
From the terminal, list every partition with its time limit, number of nodes, CPUs and memory per node, then list all of your jobs since this morning with their state and run time.
@hint
§sinfo -o§ takes a format string (§%P§ partition, §%l§ time limit, §%D§ nodes, §%c§ CPUs, §%m§ memory). §sacct -S§ sets the start date.
@sol
~~~bash
sinfo -o "%P %l %D %c %m"
sacct -S "$(date +%F)" --format=JobID,JobName,Partition,State,Elapsed,ExitCode
~~~

@ex
Your results are in §/project/mylab/$USER/results/§ on the cluster. From your laptop's terminal, copy them home, resumably, showing progress, after previewing what will be copied. Then check how much space your cluster home uses.
@hint
§rsync -avP§ with §--dry-run§ first; mind the trailing slash. Run §rsync§ on the laptop, and §ssh cluster 'command'§ to run one command remotely.
@sol
~~~bash
rsync -avP --dry-run user@cluster:/project/mylab/user/results/ ./results/
rsync -avP user@cluster:/project/mylab/user/results/ ./results/
ssh user@cluster 'du -sh ~'
~~~
Replace §user§ and §cluster§ with yours (or a §Host§ alias from §~/.ssh/config§). Write the remote path in full: §$USER§ would be expanded by your laptop's shell, where the user name may differ.

@project
On your cluster (or a free training cluster used in a Carpentries course), write a batch script that runs FastQC on one sample using a module or an Apptainer image, writes logs to §logs/§, results to project space and temporary files to §$TMPDIR§. Record in a §cluster-notes.md§ file: partitions and their time limits, where scratch is and its purge policy, and your quota.

@res course | HPC Carpentry: Introduction to HPC | https://hpc-carpentry.github.io/hpc-intro/ | Hands-on lesson on scheduling, modules and transferring files.
@res docs | SLURM quick start | https://slurm.schedmd.com/quickstart.html | Official overview of commands.
@res docs | sbatch manual | https://slurm.schedmd.com/sbatch.html | Every option and filename pattern.
@res docs | Lmod user guide | https://lmod.readthedocs.io/en/latest/010_user.html | module spider, load, save collections.
@res docs | HPC Wiki: SLURM | https://hpc-wiki.info/hpc/SLURM | Clear, vendor-neutral explanations.
@res video | Slurm Basics (University of Utah CHPC) | https://www.youtube.com/watch?v=49DzPT9HFJM | A cluster team walks through sbatch, squeue and sacct.
@res book | The Art of HPC (Victor Eijkhout) | https://theartofhpc.com/ | Free textbooks on how parallel computers work; read the introductory chapters.
@res docs | SLURM command summary (PDF) | https://slurm.schedmd.com/pdfs/summary.pdf | Two-page cheat sheet: print it.

@check I know which work belongs on login vs compute nodes
@check I know where home, project and scratch are on my cluster, and their limits
@check I load pinned software versions with modules
@check I submit a batch script with correct resource requests
@check I monitor and cancel jobs and read sacct output
@check I start an interactive session for testing
@check I check partitions and my job history with sinfo and sacct format strings
@check I move data between laptop and cluster with rsync from the terminal
`,

intermediate: String.raw`
@time 6–8 h
@goal Run one script over many samples with job arrays
@goal Size resource requests from real usage data
@goal Chain jobs with dependencies
@goal Use node-local temporary storage and containers in jobs

## Job arrays: one script, many samples
~~~bash
#!/bin/bash
#SBATCH --job-name=fastp
#SBATCH --array=1-48%10
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=02:00:00
#SBATCH --output=logs/%x_%A_%a.out

set -euo pipefail
sample=$(sed -n "$\{SLURM_ARRAY_TASK_ID}p" samples.txt)
echo "task $\{SLURM_ARRAY_TASK_ID}: $\{sample}"

apptainer exec /shared/containers/fastp_0.24.0.sif fastp \
  -i "data/$\{sample}_R1.fastq.gz" -I "data/$\{sample}_R2.fastq.gz" \
  -o "trimmed/$\{sample}_R1.fastq.gz" -O "trimmed/$\{sample}_R2.fastq.gz" \
  -w "$SLURM_CPUS_PER_TASK" -j "qc/$\{sample}.json"
~~~
§samples.txt§ has one sample name per line; task N reads line N. §%10§ limits to 10 tasks running at once. In log names, §%A§ is the array job ID and §%a§ the task index.

## Resubmit only what failed
~~~bash
sacct -j 123456 --format=JobID,State --noheader | grep -v COMPLETED
sbatch --array=7,19,33 fastp.sh      # rerun specific indices
~~~

## Right-size your requests
Asking for too much makes your jobs wait longer and blocks others; asking too little gets jobs killed.
~~~bash
seff 123456_7
sacct -j 123456 --format=JobID%20,Elapsed,TotalCPU,MaxRSS,ReqMem,State
~~~
¦ Symptom ¦ State / message ¦ Fix
¦ killed for memory ¦ §OUT_OF_MEMORY§, exit 137 ¦ raise §--mem§ by ~50% over observed MaxRSS
¦ killed at time limit ¦ §TIMEOUT§ ¦ raise §--time§ or split the work
¦ CPU efficiency 25% ¦ seff ¦ the tool did not use all cores: pass §$SLURM_CPUS_PER_TASK§ to it, or request fewer
¦ long wait in queue ¦ §PD (Resources)§ / §(Priority)§ ¦ smaller requests, shorter time, other partition
Rule of thumb: run 2–3 representative samples first, measure, then submit the whole batch.

## Dependencies
~~~bash
jid=$(sbatch --parsable fastp.sh)
sbatch --dependency=afterok:$jid multiqc.sh     # only if all array tasks succeeded
sbatch --dependency=afterany:$jid cleanup.sh    # after they end, success or not
~~~
For more than two or three steps, dependencies become fragile: that is the point where a workflow manager pays off.

## Fast temporary storage
~~~bash
work="$\{TMPDIR:-/tmp}/$SLURM_JOB_ID"
mkdir -p "$work"
trap 'rm -rf "$work"' EXIT
cp "data/$\{sample}.bam" "$work/"
samtools sort -@ "$SLURM_CPUS_PER_TASK" -T "$work/tmp" -o "$work/sorted.bam" "$work/$\{sample}.bam"
cp "$work/sorted.bam" "results/$\{sample}.sorted.bam"
~~~
Tools that write many small temporary files run much faster on node-local disk than on a shared network file system.

!> Copy results back before the job ends. Node-local §$TMPDIR§ is wiped when the job finishes, including when it is killed at the time limit.

@ex
Write an array script header that runs 200 samples, at most 20 at a time, with one log file per task.
@hint
§--array=1-200%20§ and §%A_%a§.
@sol
~~~bash
#SBATCH --array=1-200%20
#SBATCH --output=logs/%x_%A_%a.out
~~~

@ex
§sacct§ shows MaxRSS of about 5 GB for most tasks, 11 GB for two, with §--mem=16G§. CPU efficiency is 24% with §--cpus-per-task=8§. What do you request next time?
@hint
Memory margin above the maximum; cores the tool actually uses.
@sol
About §--mem=14G§ (the largest task plus ~25% margin) or §8G§ for the batch and rerun the two big samples with more. Request 2 cores, or check that the tool is told to use §$SLURM_CPUS_PER_TASK§ threads; 24% of 8 cores suggests it used about 2.

@ex
Submit an alignment array, then a MultiQC job that starts only if every alignment succeeded.
@hint
§--parsable§ returns the job ID.
@sol
~~~bash
jid=$(sbatch --parsable align_array.sh)
sbatch --dependency=afterok:$jid multiqc.sh
~~~

@ex
In the terminal, build §samples.txt§ from every §*_R1.fastq.gz§ in §data/§, then submit the array with exactly as many tasks as there are samples, at most 10 at a time, without editing the script.
@hint
§basename§ with a suffix strips §_R1.fastq.gz§. Options given to §sbatch§ on the command line override §#SBATCH§ lines.
@sol
~~~bash
for f in data/*_R1.fastq.gz; do basename "$f" _R1.fastq.gz; done > samples.txt
n=$(wc -l < samples.txt)
echo "$n samples"
sbatch --array=1-"$n"%10 fastp.sh
~~~

@ex
After the whole array has finished, find every task that did not complete and resubmit exactly those indices with one command line.
@hint
§sacct -X§ shows one line per task (no job steps). Array task IDs look like §123456_7§: split on §_§ with awk, then join with commas using §paste -sd,§.
@sol
~~~bash
jid=123456
failed=$(sacct -j "$jid" -X --noheader --format=JobID%20,State \
  | awk '$2 != "COMPLETED" { split($1, a, "_"); print a[2] }' | paste -sd, -)
echo "rerun: $failed"
[ -n "$failed" ] && sbatch --array="$failed" fastp.sh
~~~
Check the logs of the failed tasks first: if they ran out of memory, raise §--mem§ on the command line as well.

@project
Process a full dataset (20+ samples) with a job array that reads a sample list, uses an Apptainer image, writes temporary files to §$TMPDIR§ and logs per task. Measure resources on 3 samples first, then tune the request. Add a dependent MultiQC job. Write up the requested vs used resources in a short table in the README.

@res docs | SLURM job arrays | https://slurm.schedmd.com/job_array.html | Indexing, throttling and environment variables.
@res docs | sacct manual | https://slurm.schedmd.com/sacct.html | All accounting fields.
@res course | HPC Carpentry: scheduling and resources | https://hpc-carpentry.github.io/hpc-intro/18-resources.html | Using resources effectively; see also the job-array episode.
@res docs | Apptainer user guide | https://apptainer.org/docs/user/latest/ | Running containers inside jobs.
@res docs | SLURM sbatch dependency options | https://slurm.schedmd.com/sbatch.html#OPT_dependency | afterok, afterany, singleton.
@res video | Three ways to use slurm on a high performance computer (Riffomonas) | https://www.youtube.com/watch?v=51SyuTBk72k | Interactive jobs, batch scripts and arrays on a real cluster.
@res docs | Running jobs (Digital Research Alliance of Canada) | https://docs.alliancecan.ca/wiki/Running_jobs | One of the best public cluster guides, with array and memory examples.
@res docs | Scheduler rosetta stone | https://slurm.schedmd.com/rosetta.html | SLURM equivalents of PBS, LSF and SGE commands.

@check I run many samples with a job array and a sample list
@check I resubmit only the failed array indices
@check I size memory and time from sacct or seff data
@check I chain jobs with --dependency
@check I use node-local temporary storage and copy results back
@check I can explain why a job is pending
@check I generate sample lists and array sizes in the terminal instead of by hand
`,

advanced: String.raw`
@time 6–8 h
@goal Run Nextflow pipelines on SLURM with a suitable executor config
@goal Write a reusable institutional config with resource limits
@goal Manage shared container caches, quotas and the work directory
@goal Use GPUs and multi-threading correctly
@goal Make cluster runs reproducible and resumable

## Let Nextflow talk to SLURM
Nextflow submits one SLURM job per task and tracks them. You only describe resources per process:
~~~groovy
// conf/mycluster.config
process {
    executor       = 'slurm'
    queue          = { task.time <= 4.h ? 'short' : 'long' }
    clusterOptions = '--account=mylab'
    resourceLimits = [cpus: 64, memory: 500.GB, time: 72.h]
}
executor {
    queueSize        = 50
    submitRateLimit  = '10/1min'
    pollInterval     = '30 sec'
}
apptainer {
    enabled    = true
    autoMounts = true
    cacheDir   = '/shared/apptainer_cache'
}
workDir = "/scratch/$\{System.getenv('USER')}/nf-work"
~~~
~~~bash
nextflow run nf-core/sarek -r <release> -profile test -c conf/mycluster.config --outdir results -resume
~~~
§queueSize§ caps how many jobs Nextflow keeps in the queue; §submitRateLimit§ stops it hammering the scheduler. Many clusters already have a ready-made config in **nf-core/configs**: check there first and use it with §-profile <cluster>§.

## Where the Nextflow head process runs
The main §nextflow run§ process must stay alive for the whole run. Common options, depending on your site rules:
¦ Option ¦ When
¦ a small batch job (1–2 CPUs, 4–8 GB, long time limit) that runs §nextflow run§ ¦ the most common and polite choice
¦ §tmux§ on the login node ¦ only if the site explicitly allows it
¦ Seqera Platform launching into the cluster ¦ when your institute provides it
~~~bash
#!/bin/bash
#SBATCH --job-name=nf-head
#SBATCH --cpus-per-task=2
#SBATCH --mem=8G
#SBATCH --time=3-00:00:00
#SBATCH --output=logs/nf-head_%j.out
export NXF_OPTS='-Xms1g -Xmx4g'
module load nextflow    # or a pinned binary in your PATH
nextflow run main.nf -profile mycluster -resume
~~~

## Storage hygiene
- Put §workDir§ on scratch. It can hold terabytes of intermediate files.
- Clean finished runs: §nextflow clean -n -before <run_name>§ then §-f§.
- Share one container cache per group (§NXF_APPTAINER_CACHEDIR§) instead of each user pulling the same images.
- Watch inode quotas as well as size: millions of small files fail jobs even when space is left. §du -sh§ and §find <dir> | wc -l§ show both.

!> Scratch is purged by age on many clusters. A §-resume§ months later fails if the cache was deleted, and published results that only lived in §work/§ are lost. Always publish final outputs to project storage.

## GPUs and threads
~~~bash
#SBATCH --partition=gpu
#SBATCH --gres=gpu:1          # or --gpus=1, depending on the site
#SBATCH --cpus-per-task=8
nvidia-smi                    # check what you got
~~~
In Nextflow: §accelerator 1§ in the process plus the site's §clusterOptions§ for GPU partitions; with Apptainer add §apptainer.runOptions = '--nv'§. For threaded tools, always pass §$\{task.cpus}§ (Nextflow) or §$SLURM_CPUS_PER_TASK§ (plain SLURM) to the tool. Libraries that use OpenMP or BLAS may otherwise start one thread per core on the whole node; set §OMP_NUM_THREADS§ to the same value.

## Reproducible cluster runs
- Pin the pipeline release (§-r§), tool containers and the Nextflow version (§NXF_VER=25.10.0 nextflow run ...§).
- Keep the exact command, config files and §nextflow log§ output with the results.
- Keep the execution report and trace: they document runtime and resources.

@ex
Write a config so that processes labelled §process_low§ ask for 2 CPUs and 4 GB, §process_high§ for 16 CPUs and 64 GB, and nothing ever exceeds 32 CPUs / 256 GB on your cluster.
@hint
§withLabel§ selectors and §resourceLimits§ in the §process§ scope.
@sol
~~~groovy
process {
    executor = 'slurm'
    resourceLimits = [cpus: 32, memory: 256.GB, time: 48.h]
    withLabel: 'process_low'  { cpus = 2;  memory = 4.GB }
    withLabel: 'process_high' { cpus = 16; memory = 64.GB }
}
~~~

@ex
Nextflow submitted 3,000 jobs at once and the admins complained. What do you change?
@hint
Two settings in the §executor§ scope.
@sol
Set §executor.queueSize§ (e.g. 50–100) to cap jobs in the queue and §executor.submitRateLimit§ (e.g. §'10/1min'§ or §'50/2min'§) to slow submission. If tasks are tiny, also consider batching work into fewer, larger tasks.

@ex
Your multi-threaded R script asks for 4 CPUs but §top§ on the node shows 64 threads. Why, and how do you fix it?
@hint
BLAS / OpenMP libraries.
@sol
An optimised BLAS/OpenMP library starts one thread per core of the node by default. Set §OMP_NUM_THREADS§ (and e.g. §OPENBLAS_NUM_THREADS§) to §$SLURM_CPUS_PER_TASK§ in the job script or Nextflow §beforeScript§.

@ex
Your scratch quota warns about too many files. From the terminal, measure the size and file count of your Nextflow work directory, then remove the caches of all runs before your latest one, previewing first.
@hint
§du -sh§, §find -type f | wc -l§; §nextflow clean§ supports §-before <run_name>§ together with §-n§ and §-f§.
@sol
~~~bash
wd=/scratch/$USER/nf-work
du -sh "$wd"
find "$wd" -type f | wc -l
nextflow log                                  # note the latest run name
nextflow clean -n -before <latest_run_name>   # preview
nextflow clean -f -before <latest_run_name>
~~~
Run §nextflow clean§ from the folder where you launched the pipeline: that is where its run history (§.nextflow/§) lives.

@ex
A long pipeline run succeeded, but you suspect some tasks only worked after retries. List, from the terminal, every task that needed more than one attempt, with its exit status and memory.
@hint
§nextflow log <run_name>§ prints chosen trace fields with §-f§ and selects tasks with §-filter§ (a Groovy expression).
@sol
~~~bash
nextflow log <run_name> -f name,attempt,exit,status,memory,peak_rss -filter 'attempt > 1'
~~~
Processes that appear here often deserve a higher starting memory request, which saves queue time on the next run.

@project
Write §conf/<yourcluster>.config§ for your cluster: SLURM executor, partition selection by time, account, resource limits, Apptainer with a shared cache, work directory on scratch and sensible queue limits. Run an nf-core pipeline's test profile with it through a head job. If it works well, open a pull request to nf-core/configs (or share it with your lab) with documentation.

@res docs | Nextflow executors: SLURM | https://www.nextflow.io/docs/latest/executor.html | Executor options and cluster settings.
@res docs | nf-core/configs | https://github.com/nf-core/configs | Ready-made institutional configs; read a few as examples.
@res docs | nf-core: running on HPC | https://nf-co.re/docs/usage/getting_started/configuration | Profiles, resource limits and custom configs.
@res docs | SLURM GPU scheduling (gres) | https://slurm.schedmd.com/gres.html | How GPUs are requested and allocated.
@res course | HPC Carpentry lessons | https://www.hpc-carpentry.org/ | Further lessons on parallelism and workflows.
@res video | Using nf-core configs in custom pipelines (bytesize) | https://www.youtube.com/watch?v=zgcrI_0SUgg | Reusing institutional configs for your own pipelines.
@res video | How nf-core configs work (bytesize #2) | https://www.youtube.com/watch?v=cXBYusdjrc0 | Where cluster settings live and how they are combined.
@res blog | Seqera blog | https://seqera.io/blog/ | Posts on running Nextflow on HPC and cloud at scale.

@check I run Nextflow on SLURM with an executor config
@check I keep the head job alive in a way my site allows
@check I set queueSize and submitRateLimit
@check workDir is on scratch and final outputs on project storage
@check I request GPUs and control thread counts correctly
@check I record versions, configs and reports with every cluster run
@check I monitor scratch size and file counts and clean old runs safely
@check I find retried tasks with §nextflow log -filter§
`
}
});
