S2S.topic({
id: "containers",
title: "Containers: Docker & Apptainer",
blurb: "Package tools and their dependencies so an analysis runs the same on your laptop, a shared cluster and the cloud.",
tiers: {

beginner: String.raw`
@time 5–7 h
@goal Explain images, containers, registries and tags
@goal Run a bioinformatics tool from a public container without installing it
@goal Mount your data into a container and get results back
@goal Find trustworthy, versioned images for common tools

## The problem containers solve
"Works on my machine" usually means a different tool version, a missing library or a different operating system. A **container image** bundles a program with everything it needs: libraries, system tools, a minimal Linux. A **container** is a running copy of an image. Images live in **registries** (Docker Hub, quay.io, GitHub Container Registry) and are identified by §name:tag§, e.g. §quay.io/biocontainers/samtools:1.21--h50ea8bc_0§.
¦ Term ¦ Analogy
¦ image ¦ a frozen, read-only installer
¦ container ¦ one running instance of that image
¦ tag ¦ version label (§1.21§, §latest§)
¦ registry ¦ app store for images
¦ volume / bind mount ¦ a folder shared between your computer and the container

Install **Docker Desktop** (macOS/Windows, uses WSL 2 on Windows) or Docker Engine (Linux). Clusters normally use **Apptainer** (formerly Singularity) instead, because it does not need root rights; that is covered in the intermediate level.

## Run a tool you never installed
~~~bash
docker run --rm quay.io/biocontainers/samtools:1.21--h50ea8bc_0 samtools --version
~~~
§--rm§ deletes the container when it exits. The first run downloads (pulls) the image; later runs start instantly.

## Get your files in and out
A container sees only its own file system unless you mount a folder:
~~~bash
docker run --rm \
  -v "$PWD":/data -w /data \
  -u "$(id -u)":"$(id -g)" \
  quay.io/biocontainers/samtools:1.21--h50ea8bc_0 \
  samtools flagstat sample.bam > sample.flagstat.txt
~~~
¦ Option ¦ Meaning
¦ §-v "$PWD":/data§ ¦ mount the current folder at §/data§ inside
¦ §-w /data§ ¦ start in that folder
¦ §-u "$(id -u)":"$(id -g)"§ ¦ run as you, so output files are not owned by root
¦ §-it§ ¦ interactive terminal (for §bash§ inside the container)
¦ §--platform linux/amd64§ ¦ force the Intel build on Apple Silicon Macs

!> Anything written inside the container outside a mounted folder disappears when the container is removed. Always write results to the mounted path.

## Where to find good images
- **BioContainers** (quay.io/biocontainers): an image for every Bioconda package, tagged §version--build§.
- **Seqera Containers**: builds an image on demand from any mix of Conda/PyPI packages.
- Official images on Docker Hub for languages and databases (§python:3.12-slim§, §postgres:16§).
Prefer a specific tag over §latest§: §latest§ changes silently and breaks reproducibility.

## Everyday commands
~~~bash
docker images                 # images on this machine
docker ps -a                  # containers, including stopped ones
docker run --rm -it python:3.12-slim bash   # look around inside
docker system df              # disk usage
docker system prune           # remove stopped containers and dangling images
~~~

@ex
Run §fastqc --version§ from a BioContainers image without installing FastQC.
@hint
Search the tag on quay.io/biocontainers/fastqc or bioconda; then §docker run --rm <image> fastqc --version§.
@sol
~~~bash
docker run --rm quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0 fastqc --version
~~~

@ex
You ran a tool in a container and the output file is missing on your computer. List two likely causes.
@hint
Think about mounts and paths.
@sol
1. No folder was mounted with §-v§, so the file was written inside the container and deleted with it. 2. The tool wrote to a path outside the mounted folder (e.g. an absolute path like §/results§ instead of §/data/results§).

@ex
Open an interactive Python 3.12 shell in a container, with your current folder available at §/work§.
@hint
§-it§, §-v§, §-w§ and the §python:3.12-slim§ image.
@sol
~~~bash
docker run --rm -it -v "$PWD":/work -w /work python:3.12-slim python
~~~

@ex
In the terminal: pull the pinned samtools image, show its size, run it once, then remove the image and confirm it is gone.
@hint
§docker pull§, §docker images <name>§, §docker rmi§.
@sol
~~~bash
img=quay.io/biocontainers/samtools:1.21--h50ea8bc_0
docker pull "$img"
docker images quay.io/biocontainers/samtools     # SIZE column
docker run --rm "$img" samtools --version | head -1
docker rmi "$img"
docker images quay.io/biocontainers/samtools     # empty list now
~~~

@ex
Your BAM files are in §data/§ under the current folder. Count the mapped reads of §data/S01.bam§ with samtools from a container and save the number to §results/S01.mapped.txt§ on your computer.
@hint
Mount the current folder, set the working directory, and use §samtools view -c -F 4§ (flag 4 = unmapped). Redirect outside or inside the container: both work if the path is mounted.
@sol
~~~bash
mkdir -p results
docker run --rm -v "$PWD":/data -w /data -u "$(id -u)":"$(id -g)" \
  quay.io/biocontainers/samtools:1.21--h50ea8bc_0 \
  samtools view -c -F 4 data/S01.bam > results/S01.mapped.txt
cat results/S01.mapped.txt
~~~
Here the redirection §>§ is done by your own shell, so the file is written on your computer directly.

@project
Write §run_qc.sh§ that runs FastQC and then MultiQC on a folder of FASTQ files using only containers (no local installs), with pinned image tags and the §-u§ option. Note in a README which images and tags you used and where you found them.

@res course | Docker getting started | https://docs.docker.com/get-started/ | Official introduction: images, containers, volumes.
@res course | Reproducible computational environments using containers (Carpentries) | https://carpentries-incubator.github.io/docker-introduction/ | Researcher-focused lesson.
@res tool | BioContainers | https://biocontainers.pro/ | Search images for bioinformatics tools.
@res tool | Seqera Containers | https://seqera.io/containers/ | Build an image from Conda or PyPI packages in seconds.
@res docs | docker run reference | https://docs.docker.com/reference/cli/docker/container/run/ | Every option of docker run.
@res video | Docker Tutorial for Beginners (TechWorld with Nana) | https://www.youtube.com/watch?v=3c-iBn73dDE | Three-hour full course; watch the first hour now.
@res book | Docker Deep Dive (Nigel Poulton) | https://nigelpoulton.com/books/ | Clear, regularly updated book on Docker concepts.
@res paper | Recommendations for packaging and containerizing bioinformatics software (2018) | https://doi.org/10.12688/f1000research.15140.2 | How BioContainers and Bioconda fit together.

@check I can explain image, container, tag and registry
@check I run a tool from a pinned BioContainers image
@check I mount data with §-v§ and get output files owned by me
@check I open a shell inside a container to look around
@check I avoid §latest§ tags for analysis work
@check I clean up unused images and containers
@check I pull, list and remove images from the terminal without looking up the commands
`,

intermediate: String.raw`
@time 7–9 h
@goal Write a Dockerfile for your own scripts and their dependencies
@goal Use layer caching and .dockerignore to keep builds fast and images small
@goal Push images to GitHub Container Registry
@goal Run the same image with Apptainer on a cluster

## Your first Dockerfile
~~~dockerfile
FROM python:3.12-slim

# system packages: one layer, clean the apt cache
RUN apt-get update \
 && apt-get install -y --no-install-recommends procps \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/
ENTRYPOINT ["python", "-m", "src.qc_summary"]
~~~
~~~bash
docker build -t qc-summary:0.1.0 .
docker run --rm -v "$PWD":/data qc-summary:0.1.0 /data/counts.tsv
~~~
§procps§ provides §ps§, which Nextflow needs inside containers to collect task metrics; slim images often lack it.

## How layers and caching work
Each instruction creates a layer. When you rebuild, Docker reuses layers until the first instruction whose inputs changed. Order instructions from least to most frequently changed:
¦ Order ¦ Instruction ¦ Changes
¦ 1 ¦ §FROM§ base image ¦ rarely
¦ 2 ¦ system packages ¦ rarely
¦ 3 ¦ §COPY requirements.txt§ + install ¦ when dependencies change
¦ 4 ¦ §COPY src/§ ¦ every code edit
Copying the whole project before installing dependencies forces a full reinstall on every code change.

Add a §.dockerignore§ so big or secret files never reach the build:
~~~text
.git
data/
results/
work/
*.fastq.gz
.env
~~~

## Conda environments in an image
For bioinformatics stacks, build from micromamba and an environment file:
~~~dockerfile
FROM mambaorg/micromamba:2-debian12-slim
COPY --chown=$MAMBA_USER:$MAMBA_USER environment.yml /tmp/env.yml
RUN micromamba install -y -n base -f /tmp/env.yml && micromamba clean -a -y
~~~
Pin versions in §environment.yml§ (§samtools=1.21§), or use a lock file, so the same Dockerfile builds the same image next year.

## Share images on GHCR
~~~bash
echo "$GITHUB_TOKEN" | docker login ghcr.io -u <username> --password-stdin
docker tag qc-summary:0.1.0 ghcr.io/<username>/qc-summary:0.1.0
docker push ghcr.io/<username>/qc-summary:0.1.0
~~~
The token needs the §write:packages§ scope. Make the package public in its GitHub settings if others (or a cluster) should pull it without logging in.

!> Never put passwords, API keys or tokens in a Dockerfile or copy a §.env§ file into an image. Anyone who pulls the image can read every layer, including files deleted in later layers.

## Apptainer on clusters
Apptainer runs as your user, mounts your home folder automatically and converts Docker images to a single §.sif§ file:
~~~bash
apptainer pull qc.sif docker://ghcr.io/<username>/qc-summary:0.1.0
apptainer exec qc.sif python -m src.qc_summary counts.tsv
apptainer exec --bind /scratch/$USER:/scratch qc.sif ls /scratch
apptainer shell qc.sif          # interactive shell
~~~
¦ Docker ¦ Apptainer
¦ §docker run image cmd§ ¦ §apptainer exec image.sif cmd§
¦ §-v host:container§ ¦ §--bind host:container§ (home and current folder are bound by default)
¦ runs as root by default ¦ runs as you
¦ images in a daemon's storage ¦ images are plain §.sif§ files
Set §APPTAINER_CACHEDIR§ to a large disk; the default in your home folder fills quotas quickly.

@ex
This Dockerfile reinstalls all packages after every code change. Fix the order: §FROM python:3.12-slim§ / §COPY . /app§ / §RUN pip install -r /app/requirements.txt§.
@hint
Copy only the requirements file first.
@sol
~~~dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
~~~

@ex
Your image is 2.3 GB. Name three things to check.
@hint
Base image, package caches, build context.
@sol
1. Base image: use a §-slim§ or micromamba base instead of a full distribution. 2. Caches: §--no-cache-dir§ for pip, §rm -rf /var/lib/apt/lists/*§, §micromamba clean -a -y§, in the same §RUN§ line. 3. Build context: a missing §.dockerignore§ may copy data, §.git§ or §work/§ into the image. Inspect layers with §docker history <image>§.

@ex
Run your GHCR image on a cluster with data in §/scratch/$USER/proj§ available at §/data§.
@hint
§apptainer pull§ then §exec --bind§.
@sol
~~~bash
apptainer pull qc.sif docker://ghcr.io/<username>/qc-summary:0.1.0
apptainer exec --bind /scratch/$USER/proj:/data qc.sif \
  python -m src.qc_summary /data/counts.tsv
~~~

@ex
From the terminal, find the three largest layers of your image and the instruction that created each.
@hint
§docker history§ accepts §--human=false§ (sizes in bytes), §--no-trunc§ and a §--format§ template.
@sol
~~~bash
docker history --human=false --no-trunc \
  --format '{{.Size}}\t{{.CreatedBy}}' qc-summary:0.1.0 \
  | sort -nr | head -3
~~~
The usual culprits are a package install without cache cleanup or a §COPY . .§ that pulled in data.

@ex
Lint your Dockerfile with hadolint (run it from its container), then fix two typical warnings: unpinned apt packages and pip caching.
@hint
hadolint reads the Dockerfile on standard input: §docker run --rm -i hadolint/hadolint < Dockerfile§. Rule DL3008 asks for apt version pins; DL3042 asks for §--no-cache-dir§.
@sol
~~~bash
docker run --rm -i hadolint/hadolint < Dockerfile
~~~
~~~dockerfile
# find the exact version with: apt-cache policy procps (inside the base image)
RUN apt-get update \
 && apt-get install -y --no-install-recommends procps=2:4.0.2-3 \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir -r requirements.txt
~~~
The version string above is an example; take the one §apt-cache policy§ reports for your base image. Re-run hadolint until it prints nothing.

@project
Containerise your QC summary script: Dockerfile with cached dependency layer, §.dockerignore§, pinned versions, a §--help§ entry point. Push it to GHCR with a version tag, then run it with Apptainer (on a cluster, or Apptainer inside WSL/Linux) and document both commands in the README.

@res docs | Dockerfile reference | https://docs.docker.com/reference/dockerfile/ | Every instruction explained.
@res docs | Docker build best practices | https://docs.docker.com/build/building/best-practices/ | Caching, small images, pinning.
@res docs | Working with the GitHub Container registry | https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry | Login, push, visibility.
@res docs | Apptainer user guide | https://apptainer.org/docs/user/latest/ | Pull, exec, bind and definition files.
@res docs | micromamba Docker images | https://micromamba-docker.readthedocs.io/en/latest/ | Conda environments in containers.
@res video | Container solution for HPC: Singularity/Apptainer (CECI) | https://www.youtube.com/watch?v=9015kJyMBcw | Apptainer on clusters explained by an HPC team.
@res paper | Ten simple rules for writing Dockerfiles for reproducible data science (2020) | https://doi.org/10.1371/journal.pcbi.1008316 | Short, practical and research-focused.
@res tool | hadolint | https://github.com/hadolint/hadolint | Dockerfile linter with explanations for every rule.

@check I wrote a Dockerfile with dependencies cached before code
@check I use a .dockerignore and keep secrets out of images
@check I pinned versions of base image and packages
@check I pushed a versioned image to GHCR
@check I ran the same image with Apptainer using --bind
@check I know where Apptainer caches images and how to move it
@check I find large layers with §docker history§
@check My Dockerfiles pass hadolint
`,

advanced: String.raw`
@time 8–10 h
@goal Build small, secure images with multi-stage builds and a non-root user
@goal Build multi-architecture images and pin them by digest
@goal Automate builds and vulnerability scans in GitHub Actions
@goal Use containers correctly inside Nextflow pipelines
@goal Write an Apptainer definition file when Docker is not available

## Multi-stage builds
Compile or install in a heavy stage, copy only the results into a slim one:
~~~dockerfile
FROM python:3.12 AS build
WORKDIR /src
COPY pyproject.toml .
COPY src/ src/
RUN pip wheel --no-cache-dir --wheel-dir /wheels .

FROM python:3.12-slim
RUN useradd --create-home --uid 1000 app
COPY --from=build /wheels /wheels
RUN pip install --no-cache-dir /wheels/* && rm -rf /wheels
USER app
ENTRYPOINT ["qc-summary"]
~~~
Compilers and headers stay in the first stage. §USER app§ means a compromised process is not root inside the container.

## Reproducibility: tags versus digests
A tag can be moved to a new image; a **digest** (§sha256:…§) cannot. For published analyses, record or pin the digest:
~~~bash
docker buildx imagetools inspect python:3.12-slim   # shows the digest
# FROM python:3.12-slim@sha256:<digest>
~~~
Tools like Dependabot or Renovate can update pinned digests through pull requests, so pinning does not mean never updating.

## Multi-architecture images
Apple Silicon laptops and many cloud machines are ARM; most clusters are x86. Build both:
~~~bash
docker buildx create --use
docker buildx build --platform linux/amd64,linux/arm64 \
  -t ghcr.io/<username>/qc-summary:0.2.0 --push .
~~~

## Build, scan and push in CI
~~~yaml
# .github/workflows/image.yml
name: image
on:
  push:
    tags: ["v*"]
permissions:
  contents: read
  packages: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: $\{{ github.actor }}
          password: $\{{ secrets.GITHUB_TOKEN }}
      - uses: docker/metadata-action@v5
        id: meta
        with:
          images: ghcr.io/$\{{ github.repository }}
      - uses: docker/build-push-action@v6
        with:
          push: true
          tags: $\{{ steps.meta.outputs.tags }}
          platforms: linux/amd64,linux/arm64
~~~
Add a scanner step (for example Trivy or Docker Scout) that fails the job on critical vulnerabilities. Check each action's current major version on its GitHub page.

## Containers in Nextflow
~~~groovy
process SAMTOOLS_FLAGSTAT {
    container 'quay.io/biocontainers/samtools:1.21--h50ea8bc_0'

    input:
    tuple val(meta), path(bam)

    output:
    tuple val(meta), path("*.flagstat")

    script:
    """
    samtools flagstat $\{bam} > $\{meta.id}.flagstat
    """
}
~~~
¦ Setting ¦ Where ¦ Effect
¦ §docker.enabled = true§ ¦ config / §-profile docker§ ¦ run each task in Docker
¦ §apptainer.enabled = true§ ¦ config ¦ run with Apptainer (pulls and converts once)
¦ §apptainer.cacheDir§ or §NXF_APPTAINER_CACHEDIR§ ¦ config / env ¦ shared folder for §.sif§ files
¦ §docker.runOptions = '-u $(id -u):$(id -g)'§ ¦ config ¦ files owned by you
¦ §wave.enabled = true§ ¦ config ¦ Wave builds containers from a module's Conda env on the fly
One container per process (one tool, pinned) beats one giant image: smaller pulls, independent upgrades, and you can reuse nf-core module images.

!> Nextflow needs §bash§ and §ps§ inside the image. Very minimal images (distroless, some Alpine builds) make tasks fail with confusing errors or missing metrics.

## Apptainer definition files
~~~text
Bootstrap: docker
From: mambaorg/micromamba:2-debian12-slim

%files
    environment.yml /opt/env.yml

%post
    micromamba install -y -n base -f /opt/env.yml
    micromamba clean -a -y

%environment
    export PATH=/opt/conda/bin:$PATH

%runscript
    exec qc-summary "$@"
~~~
Build with §apptainer build qc.sif qc.def§ (needs root or §--fakeroot§, which many clusters allow). Prefer building Docker images in CI and pulling them; use definition files when you cannot.

@ex
Change a Dockerfile so the final image runs as a non-root user with UID 1000 and still can write to §/app/output§.
@hint
§useradd§, §mkdir§ plus §chown§ before §USER§.
@sol
~~~dockerfile
RUN useradd --create-home --uid 1000 app \
 && mkdir -p /app/output && chown app:app /app/output
USER app
~~~

@ex
A colleague's pipeline used §samtools:latest§ in 2024 and results differ now. How do you make future runs reproducible, and how could you recover the old version?
@hint
Tags vs digests, and run logs.
@sol
Pin a versioned tag or, better, a digest in the pipeline. To recover the old image, look for the digest in Nextflow's §.nextflow.log§ / trace or the execution report of the original run, or in the Apptainer cache (§.sif§ files keep the image); pull by §@sha256:§ digest if the registry still has it.

@ex
Your Nextflow tasks fail inside a custom image with "ps: command not found" warnings and missing metrics. Fix it.
@hint
Which package provides §ps§ on Debian?
@sol
Add §procps§ to the image: §RUN apt-get update && apt-get install -y --no-install-recommends procps && rm -rf /var/lib/apt/lists/*§. Then rebuild and bump the tag.

@ex
In the terminal, find the digest of the image you pushed as §ghcr.io/<username>/qc-summary:0.2.0§ and run the tool by digest instead of by tag.
@hint
After a pull, §docker inspect --format '{{index .RepoDigests 0}}' <image>§ prints §name@sha256:…§. §docker buildx imagetools inspect§ shows it without pulling.
@sol
~~~bash
img=ghcr.io/<username>/qc-summary:0.2.0
docker pull "$img"
ref=$(docker inspect --format '{{index .RepoDigests 0}}' "$img")
echo "$ref"                       # ghcr.io/<username>/qc-summary@sha256:...
docker run --rm "$ref" --help
~~~
Record §$ref§ in your analysis notes or Nextflow config; it identifies exactly these bytes.

@ex
Scan your image with Trivy from its container so that the command exits with an error when a critical vulnerability is found, and print that exit code.
@hint
Trivy needs access to the Docker daemon to read a local image (§-v /var/run/docker.sock:/var/run/docker.sock§). Options: §--severity CRITICAL --exit-code 1§.
@sol
~~~bash
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
  aquasec/trivy image --severity CRITICAL --exit-code 1 qc-summary:0.2.0   # pin a Trivy tag in real use
echo "exit code: $?"              # 0 = no critical findings, 1 = found some
~~~
The same exit code is what makes a CI job fail. Fix findings by updating the base image or the affected package, then scan again.

@project
Turn your QC tool image into a release process: multi-stage build, non-root user, pinned base by digest, multi-arch build in GitHub Actions on version tags, a Trivy scan that fails on critical issues, and a Nextflow module that uses the published image. Document in the README how to run it with Docker, Apptainer and Nextflow.

@res docs | Multi-stage builds | https://docs.docker.com/build/building/multi-stage/ | Official guide with patterns.
@res docs | Multi-platform builds | https://docs.docker.com/build/building/multi-platform/ | buildx and QEMU explained.
@res docs | Nextflow containers | https://www.nextflow.io/docs/latest/container.html | Docker, Apptainer, Wave settings.
@res tool | Trivy | https://trivy.dev/ | Open-source scanner for images and repositories.
@res docs | Apptainer definition files | https://apptainer.org/docs/user/latest/definition_files.html | Every section of a .def file.
@res video | Complete Docker Course: from beginner to pro (DevOps Directive) | https://www.youtube.com/watch?v=RqTEHSBrYFw | Later chapters cover multi-stage builds, security and CI.
@res docs | OWASP Docker Security Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html | Checklist of container hardening rules.
@res blog | 10 Docker image security best practices (Snyk) | https://snyk.io/blog/10-docker-image-security-best-practices/ | Practical explanations with examples.

@check I use multi-stage builds and a non-root user
@check I can find and pin an image digest
@check I build multi-arch images with buildx
@check CI builds, scans and pushes my image on version tags
@check My Nextflow processes each use one pinned tool container
@check I can write and build an Apptainer definition file
@check I run an image by digest from the terminal
@check I scan images locally with Trivy and understand its exit code
`
}
});
