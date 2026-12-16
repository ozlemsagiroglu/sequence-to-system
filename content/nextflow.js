S2S.topic({
id: "nextflow",
title: "Nextflow pipelines",
blurb: "Run community pipelines with confidence, write your own DSL2 processes and workflows, and grow them into tested, configurable, nf-core-style pipelines.",
tiers: {

beginner: String.raw`
@time 8–10 h
@goal Run an nf-core pipeline with a test profile and a container engine
@goal Explain processes, channels and the work directory
@goal Write a small DSL2 pipeline with two processes connected by channels
@goal Use params, publishDir and -resume
@goal Debug a failed task by reading its files in the work directory

## Why a workflow manager?
A Bash loop runs steps one after another, forgets what already finished, and breaks when you move to a cluster. Nextflow describes **what** each step needs and produces; it then works out the order, runs independent tasks in parallel, caches finished work, and runs the same code on a laptop, SLURM or the cloud. You install it once (it needs Java 17 or newer):
~~~bash
curl -s https://get.nextflow.io | bash   # creates ./nextflow
mv nextflow ~/bin/                        # any folder on your PATH
nextflow info                             # check version and Java
~~~

## Run before you write
Start by running a real, well-tested pipeline. Every nf-core pipeline ships a tiny §test§ profile:
~~~bash
nextflow run nf-core/rnaseq -r 3.19.0 -profile test,docker --outdir results
~~~
¦ Part ¦ Meaning
¦ §nf-core/rnaseq§ ¦ pipeline pulled from GitHub
¦ §-r 3.19.0§ ¦ exact release: always pin it for reproducibility
¦ §-profile test,docker§ ¦ built-in test data + run every tool in Docker (use §apptainer§ on clusters)
¦ §--outdir results§ ¦ a pipeline parameter (two dashes)
¦ §-resume§ ¦ a Nextflow option (one dash): reuse cached results

> One dash = option for Nextflow itself; two dashes = parameter for the pipeline. Mixing them up is the most common beginner error.

Check the latest release number on the pipeline's nf-core page before running; the one above is just an example.

## The three ideas
- A **process** wraps one command (FastQC, an alignment, a Python script). Each run of it on one input is a **task**, executed in its own folder under §work/§.
- A **channel** is a queue of values (files, sample names, tuples) flowing between processes.
- A **workflow** block connects processes by passing channels.

## Your first pipeline
~~~groovy
// main.nf
params.reads  = "data/*_R{1,2}.fastq.gz"
params.outdir = "results"

process FASTQC {
    tag "$\{sample}"
    publishDir "$\{params.outdir}/fastqc", mode: 'copy'
    container 'quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0'

    input:
    tuple val(sample), path(reads)

    output:
    path "*_fastqc.{zip,html}"

    script:
    """
    fastqc -q -t $\{task.cpus} $\{reads}
    """
}

process COUNT_READS {
    tag "$\{sample}"

    input:
    tuple val(sample), path(reads)

    output:
    tuple val(sample), stdout

    script:
    """
    echo \$(( \$(zcat $\{reads[0]} | wc -l) / 4 ))
    """
}

workflow {
    reads_ch = channel.fromFilePairs(params.reads, checkIfExists: true)
    FASTQC(reads_ch)
    COUNT_READS(reads_ch)
    COUNT_READS.out.view { sample, n -> "$\{sample}: $\{n.trim()} reads" }
}
~~~
Run it with §nextflow run main.nf -with-docker§. Points to notice:
- §channel.fromFilePairs§ emits tuples like §[S01, [S01_R1.fastq.gz, S01_R2.fastq.gz]]§.
- Inside the triple-quoted script, §$\{reads}§ is a Nextflow variable, while §\$§ escapes a dollar sign meant for Bash.
- The same channel can feed several processes.
- §publishDir§ copies outputs out of §work/§; never point other tools at §work/§ directly.

## When a task fails
Nextflow prints the failing task's work folder, e.g. §work/3f/a1b2c3…§. Go there:
¦ File ¦ Contains
¦ §.command.sh§ ¦ the exact script that ran (variables already filled in)
¦ §.command.err§ / §.command.out§ ¦ the tool's stderr / stdout
¦ §.command.log§ ¦ both streams combined
¦ §.exitcode§ ¦ the exit status
¦ §.command.run§ ¦ wrapper that staged files and started the container
Re-run §bash .command.run§ inside that folder to reproduce the error by hand. After fixing, run again with §-resume§: finished tasks are taken from the cache.

!> Deleting §work/§ deletes the cache, so §-resume§ starts from scratch. Clean old runs with §nextflow clean -n§ (dry run) and then §nextflow clean -f§ instead.

@ex
Run §nextflow run nextflow-io/hello§. Then run it again with §-resume§. What changes in the output and why?
@hint
Look at the lines that say §cached§ in the second run.
@sol
The second run shows the tasks as cached: Nextflow hashed each task's script and inputs, found identical finished tasks in §work/§, and reused their results instead of running them again.

@ex
Change §COUNT_READS§ so it emits a file §<sample>.count.txt§ instead of stdout, and publish those files into §results/counts§.
@hint
Redirect the echo into a file named with §$\{sample}§, declare §path "$\{sample}.count.txt"§ as output and add a §publishDir§ line.
@sol
~~~groovy
process COUNT_READS {
    tag "$\{sample}"
    publishDir "$\{params.outdir}/counts", mode: 'copy'

    input:
    tuple val(sample), path(reads)

    output:
    tuple val(sample), path("$\{sample}.count.txt")

    script:
    """
    echo \$(( \$(zcat $\{reads[0]} | wc -l) / 4 )) > $\{sample}.count.txt
    """
}
~~~

@ex
A run fails in FASTQC with "command not found". Where do you look first, and what is the likely cause?
@hint
Think about where the tool is supposed to come from.
@sol
Open §.command.err§ in the task folder. "command not found" almost always means no container or environment was active: the run was started without §-with-docker§ / §-profile docker§, or the container directive is missing, so the tool was looked up on your own machine.

@project
Create a repository §mini-qc-nf§ with §main.nf§ that takes paired FASTQ files, runs FastQC on each sample and then MultiQC once over all FastQC zips (use §.collect()§ on the FastQC output). Add a §nextflow.config§ that sets §params.outdir§ and enables Docker, a §README.md§ with the run command, and two tiny test FASTQ pairs in §tests/data§.

@res course | Hello Nextflow (Nextflow training) | https://training.nextflow.io/latest/hello_nextflow/ | Official hands-on course; do it in the free GitHub Codespaces environment.
@res docs | Nextflow documentation | https://www.nextflow.io/docs/latest/ | Processes, channels, config and CLI reference.
@res docs | nf-core: running pipelines | https://nf-co.re/docs/usage/getting_started/introduction | How to choose a release, profiles and parameters.
@res practice | nf-core pipelines list | https://nf-co.re/pipelines/ | Pick one close to your work and run its test profile.
@res video | Nextflow & nf-core YouTube channel | https://www.youtube.com/@nf-core | Bytesize talks: 15-minute focused videos.

@check I run an nf-core pipeline with a pinned release and a test profile
@check I know the difference between §-resume§ and §--outdir§
@check I can explain process, task, channel and workflow in my own words
@check I wrote a two-process pipeline that reads file pairs
@check I debug a failed task with §.command.sh§ and §.command.err§
@check I use publishDir instead of reading results from §work/§
`,

intermediate: String.raw`
@time 10–12 h
@goal Pass sample metadata through a pipeline with the meta-map pattern
@goal Use the core channel operators to reshape, join and group data
@goal Split a pipeline into modules and named subworkflows
@goal Configure resources, profiles and containers in nextflow.config
@goal Make tasks retry with more memory instead of failing

## Read a samplesheet, carry a meta map
Real pipelines start from a CSV, not a glob. Each element becomes §[meta, files]§ where §meta§ is a map of everything you know about the sample:
~~~groovy
workflow {
    samples = channel.fromPath(params.input, checkIfExists: true)
        .splitCsv(header: true)
        .map { row ->
            def meta = [id: row.sample, condition: row.condition]
            [meta, [file(row.fastq_1, checkIfExists: true), file(row.fastq_2, checkIfExists: true)]]
        }
    samples.view()
}
~~~
Processes then declare §tuple val(meta), path(reads)§ and use §$\{meta.id}§ for names. Metadata travels with the files, so you never need to parse sample names back out of file names.

## Operators you will use every week
¦ Operator ¦ What it does ¦ Example use
¦ §map§ ¦ transform each item ¦ build §[meta, file]§ tuples
¦ §filter§ ¦ keep items matching a condition ¦ only §meta.condition == 'treated'§
¦ §collect§ ¦ gather all items into one list ¦ MultiQC over all reports
¦ §join§ ¦ match two channels by key (first element) ¦ BAM with its index
¦ §groupTuple§ ¦ group items sharing a key ¦ lanes of one sample
¦ §combine§ ¦ every pairing of two channels ¦ each sample × each reference
¦ §mix§ ¦ merge channels into one ¦ versions from all tools
¦ §branch§ ¦ route items to named sub-channels ¦ single- vs paired-end
¦ §view§ ¦ print items (debugging) ¦ check shape before wiring

~~~groovy
bams    = ALIGN.out.bam        // [meta, bam]
indices = SAMTOOLS_INDEX.out.bai // [meta, bai]
bam_bai = bams.join(indices)   // [meta, bam, bai]

reads.branch { meta, files ->
    single: files.size() == 1
    paired: true
}.set { by_type }
by_type.paired.view()
~~~

!> Queue channels can be consumed only in the order items arrive, and items are not sorted. Never rely on two channels lining up by position: use §join§ on a key.

## Value channels
A channel created from a single value (§channel.value(file(params.genome))§, or a plain §file(...)§ passed to a process) can be read any number of times. Use it for references and indices that every task needs; otherwise a process with one queue input and one single-item queue input runs only once.

## Modules and subworkflows
~~~text
main.nf
modules/local/fastqc/main.nf
modules/local/count_reads/main.nf
subworkflows/local/qc.nf
nextflow.config
~~~
~~~groovy
// subworkflows/local/qc.nf
include { FASTQC }  from '../../modules/local/fastqc/main'
include { MULTIQC } from '../../modules/local/multiqc/main'

workflow QC {
    take:
    reads            // channel: [meta, [reads]]

    main:
    FASTQC(reads)
    MULTIQC(FASTQC.out.zip.map { meta, zip -> zip }.collect())

    emit:
    report = MULTIQC.out.report
}
~~~
In §main.nf§: §include { QC } from './subworkflows/local/qc'§ and call §QC(samples)§. Name outputs with §emit:§ in processes (§path "*.zip", emit: zip§) so callers write §FASTQC.out.zip§ instead of §out[1]§.

## Configuration
~~~groovy
// nextflow.config
params {
    input  = null
    outdir = "results"
}

process {
    cpus   = 2
    memory = 4.GB
    time   = 1.h
    resourceLimits = [cpus: 16, memory: 64.GB, time: 24.h]

    withName: 'ALIGN' {
        cpus   = 8
        memory = { 16.GB * task.attempt }
        errorStrategy = { task.exitStatus in 137..140 ? 'retry' : 'terminate' }
        maxRetries = 2
    }
}

profiles {
    docker    { docker.enabled = true }
    apptainer { apptainer.enabled = true; apptainer.autoMounts = true }
    test      { params.input = "$\{projectDir}/tests/samplesheet.csv" }
}
~~~
Exit codes 137–140 typically mean the task was killed for memory or time; the closure doubles memory on the retry. §resourceLimits§ caps every request so a retry never asks for more than the machine or queue offers. Settings from §-c my.config§ and the command line override the pipeline's own config.

@ex
You have §[meta, bam]§ in §bams§ and §[meta, bai]§ in §bais§. Produce §[meta, bam, bai]§ correctly whatever order tasks finish in.
@hint
The first element is the join key.
@sol
~~~groovy
bam_bai = bams.join(bais, failOnMismatch: true)
~~~
§failOnMismatch§ makes a missing partner an error instead of a silent drop.

@ex
Samples were sequenced on several lanes. The channel holds §[meta, fastq]§ where §meta.id§ is like §S01_L001§. Group all lanes of a sample into §[sample_meta, [fastqs]]§.
@hint
Build a new key from the part before §_L§ with §map§, then §groupTuple§.
@sol
~~~groovy
lanes
    .map { meta, fq -> [[id: meta.id.replaceAll(/_L\d+$/, '')], fq] }
    .groupTuple()
    .view()
~~~
If you know the number of lanes, pass §size: n§ to §groupTuple§ so groups are emitted as soon as they are complete.

@ex
Your ALIGN task is killed on large samples. Configure it to start with 8 GB and grow on retry, without ever exceeding 32 GB.
@hint
Dynamic directive with §task.attempt§, plus §errorStrategy§, §maxRetries§ and §resourceLimits§.
@sol
~~~groovy
process {
    resourceLimits = [memory: 32.GB]
    withName: 'ALIGN' {
        memory = { 8.GB * task.attempt }
        errorStrategy = 'retry'
        maxRetries = 3
    }
}
~~~
Attempts ask for 8, 16, 24 and 32 GB.

@project
Refactor §mini-qc-nf§: read a CSV samplesheet into meta maps, move each process into §modules/local/<tool>/main.nf§ with named §emit§ outputs, wrap QC in a subworkflow, add a trimming step (fastp) whose reads feed FastQC, and collect all reports into MultiQC. Add profiles §docker§, §apptainer§ and §test§, a dynamic memory rule for fastp, and document the samplesheet columns in the README.

@res docs | Channel operators reference | https://www.nextflow.io/docs/latest/reference/operator.html | Every operator with small examples.
@res docs | Nextflow configuration | https://www.nextflow.io/docs/latest/config.html | Precedence rules, process selectors and profiles.
@res course | Nextflow for Science / side quests | https://training.nextflow.io/latest/ | Training portal: metadata, splitting and grouping, workflows of workflows.
@res docs | nf-core pipeline structure | https://nf-co.re/docs/guidelines/pipelines/overview | How real pipelines lay out modules and subworkflows.
@res practice | Seqera community forum | https://community.seqera.io/ | Search here before asking anyone for help.

@check I load a samplesheet into §[meta, files]§ tuples
@check I use join, groupTuple, collect and branch without guessing
@check I know when a value channel is needed
@check I split a pipeline into modules and a subworkflow with take/main/emit
@check I write profiles and §withName§ resource rules
@check I configure retry with growing memory capped by resourceLimits
@check I can override a pipeline's config with §-c§ without editing its code
`,

advanced: String.raw`
@time 12–15 h
@goal Build a pipeline from the nf-core template and install shared modules
@goal Validate parameters and samplesheets with nf-schema
@goal Write nf-test tests with snapshots for modules and the whole pipeline
@goal Keep code clean with the strict syntax and nextflow lint
@goal Profile resource use and tune a pipeline for a cluster or cloud

## Start from the nf-core template
~~~bash
pip install nf-core              # or: conda install -c bioconda nf-core
nf-core pipelines create         # interactive: name, description, features
cd nf-myqc
nf-core modules list remote | grep fastp
nf-core modules install fastp    # adds modules/nf-core/fastp + meta.yml + tests
nf-core pipelines lint           # checks against nf-core guidelines
~~~
The template gives you CI, a §nextflow_schema.json§, MultiQC, version reporting, institutional configs and a test profile. You may build a private pipeline on the template without publishing it to nf-core; you can switch off features you do not need when creating it.

¦ Command ¦ Purpose
¦ §nf-core modules install <tool>§ ¦ copy a community module into your pipeline
¦ §nf-core modules update§ ¦ pull newer versions of installed modules
¦ §nf-core subworkflows install <name>§ ¦ install a shared subworkflow
¦ §nf-core pipelines schema build§ ¦ create or update the parameter schema
¦ §nf-core pipelines lint§ ¦ run nf-core quality checks
¦ §nf-core pipelines sync§ ¦ merge template updates into your pipeline

## Validate inputs with nf-schema
~~~groovy
// nextflow.config
plugins {
    id 'nf-schema@2.5.1'   // pin a version; check the docs for the latest
}
~~~
~~~groovy
// main.nf
include { validateParameters; samplesheetToList } from 'plugin/nf-schema'

workflow {
    validateParameters()
    samples = channel.fromList(
        samplesheetToList(params.input, "assets/schema_input.json")
    )
}
~~~
§nextflow_schema.json§ describes each parameter (type, default, allowed values, help text); §assets/schema_input.json§ describes samplesheet columns (required, file must exist, pattern). Bad input then fails in seconds with a clear message instead of an hour into the run. The schema also drives the parameter form in Seqera Platform and the docs page on nf-co.re.

## Test with nf-test
~~~bash
nf-test init
nf-test generate process modules/local/count_reads/main.nf
nf-test test                       # run everything
nf-test test --update-snapshot     # accept intended output changes
~~~
~~~groovy
nextflow_process {
    name "Test COUNT_READS"
    script "modules/local/count_reads/main.nf"
    process "COUNT_READS"

    test("counts reads of a tiny paired sample") {
        when {
            process {
                """
                input[0] = [
                    [id: 'test'],
                    [file("$\{projectDir}/tests/data/test_R1.fastq.gz"),
                     file("$\{projectDir}/tests/data/test_R2.fastq.gz")]
                ]
                """
            }
        }
        then {
            assert process.success
            assert snapshot(process.out).match()
        }
    }
}
~~~
The first run writes a §.nf.test.snap§ file with checksums of the outputs; later runs fail if anything changes. Commit the snapshot. For outputs that contain dates or paths (BAM headers, HTML reports), snapshot only stable parts, such as the file name or a line count.

!> Snapshots of files with timestamps fail on every run. If a test is flaky, fix what you snapshot rather than updating the snapshot each time.

## Strict syntax and linting
Recent Nextflow releases include a stricter language parser and a §nextflow lint§ command that reports deprecated or ambiguous code (for example top-level statements mixed with definitions, or old channel factory spellings).
~~~bash
nextflow lint .            # report problems
nextflow lint -format .    # also reformat files
~~~
Adopt it early: newer language features (typed inputs, workflow output definitions) build on it. Check the "Migrating to strict syntax" page of the docs for the version you run.

## Publishing outputs
§publishDir§ in each process works everywhere. Newer Nextflow versions also offer **workflow outputs**: the entry workflow declares what it publishes and an §output {}§ block decides paths and index files, keeping publishing out of individual modules. Use it for new pipelines if your Nextflow version supports it, and follow the docs for exact syntax because it has evolved across releases.

## Measure, then tune
~~~bash
nextflow run . -profile test,docker -with-report report.html \
    -with-timeline timeline.html -with-trace trace.txt
nextflow log                       # past runs
nextflow log <run_name> -f name,status,realtime,peak_rss
~~~
¦ Report ¦ Answers
¦ execution report ¦ CPU and memory used vs requested per process
¦ timeline ¦ where the run waits; long single tasks block everything
¦ trace ¦ raw numbers to set §cpus§ / §memory§ per process

Lower requests that are far above real use (they make jobs queue longer); raise those near their limits. On clusters, also set §executor.queueSize§ so you do not flood the scheduler.

@ex
Add a samplesheet schema rule so that the §condition§ column may only be §control§ or §treated§, and §fastq_1§ must be an existing file ending in §.fastq.gz§.
@hint
In §schema_input.json§ each column is a property of the item object; use §enum§, §format§, §exists§ and §pattern§.
@sol
~~~json
"condition": { "type": "string", "enum": ["control", "treated"] },
"fastq_1": {
  "type": "string",
  "format": "file-path",
  "exists": true,
  "pattern": "^\\S+\\.fastq\\.gz$",
  "errorMessage": "fastq_1 must be an existing .fastq.gz file"
}
~~~
Also list §fastq_1§ and §condition§ under §"required"§.

@ex
Your MultiQC snapshot changes on every run. What do you snapshot instead?
@hint
Which parts of the output are deterministic?
@sol
Snapshot the list of produced file names and the content of stable data files, e.g. §snapshot(process.out.report.collect { file(it).name }, path(process.out.data[0]).listFiles().findAll { it.name.endsWith('.txt') }.collect { it.name }).match()§, or assert on specific values. Avoid hashing the HTML report, which embeds a timestamp.

@ex
A trace shows FASTQC requested 8 GB and peaked at 400 MB across 200 tasks. What do you change and where?
@hint
Change configuration, not the module.
@sol
In the pipeline's (or your own §-c§) config: §process { withName: '.*:FASTQC' { memory = 1.GB } }§. Lower requests let the scheduler start more tasks at once. The §.*:§ prefix matches the process when it is called inside a subworkflow.

@project
Rebuild your QC pipeline on the nf-core template (§nf-core pipelines create§), install fastp, FastQC and MultiQC from nf-core/modules, add your local COUNT_READS module with an nf-test snapshot test, validate the samplesheet with nf-schema, and make §nf-core pipelines lint§ and §nextflow lint§ pass. Run it with §-with-report§ and tune resources from the report. Finish with a GitHub Actions workflow that runs §nf-test test§ on every pull request.

@res docs | nf-core tools documentation | https://nf-co.re/docs/nf-core-tools | Template, modules, subworkflows, schema and lint commands.
@res docs | nf-test documentation | https://www.nf-test.com/ | Process, workflow and pipeline tests, snapshots.
@res docs | nf-schema plugin | https://nextflow-io.github.io/nf-schema/latest/ | Parameter and samplesheet validation.
@res docs | Nextflow strict syntax | https://www.nextflow.io/docs/latest/strict-syntax.html | What changes and how to migrate.
@res course | Hello nf-core (Nextflow training) | https://training.nextflow.io/latest/hello_nf-core/ | Building a pipeline on the nf-core template step by step.
@res practice | nf-core/modules repository | https://github.com/nf-core/modules | Read real modules and their tests; contribute one.

@check I created a pipeline from the nf-core template and installed modules
@check I validate parameters and samplesheets with nf-schema
@check I wrote nf-test tests with stable snapshots
@check My pipeline passes nf-core and Nextflow lint
@check I read an execution report and tuned resources from it
@check Tests run automatically on every pull request
`
}
});
