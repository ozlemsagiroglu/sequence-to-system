S2S.topic({
id: "env",
title: "Environments & packages",
blurb: "Install tools without breaking your system, give every project its own environment, and pin versions so an analysis runs the same way next year.",
tiers: {

beginner: String.raw`
@time 4–6 h
@goal Explain why each project needs its own environment
@goal Create, activate and delete conda/mamba environments
@goal Install bioinformatics tools from bioconda and Python packages with pip
@goal Export an environment to a file and recreate it
@goal Find out which python or tool is actually running

## Why environments?
Project A needs samtools 1.17 and Python 3.10; project B needs a tool that only works with Python 3.12. Installing everything into one place ends in conflicts. An **environment** is a separate folder with its own interpreter and packages; you switch between them with one command. The rule: **one environment per project**, and never install into the system Python or conda's §base§.

## conda, mamba, Miniforge, pip: who does what
¦ Tool ¦ Installs ¦ Notes
¦ conda ¦ any software (Python, R, C tools) from channels ¦ classic tool; its solver is now the fast libmamba one
¦ mamba ¦ same packages as conda ¦ faster drop-in replacement; same commands
¦ Miniforge ¦ a minimal installer with conda + mamba ¦ uses the community conda-forge channel by default; recommended
¦ pip ¦ Python packages from PyPI ¦ Python only; use inside an environment
¦ venv ¦ Python-only environments ¦ built into Python
> Install **Miniforge** rather than the full Anaconda distribution: it is small, uses conda-forge by default and avoids Anaconda's commercial terms for larger organisations.

## Channels and bioconda
Bioinformatics tools live in the **bioconda** channel, which depends on **conda-forge**. Configure once, in this order:
~~~bash
conda config --add channels bioconda
conda config --add channels conda-forge
conda config --set channel_priority strict
~~~
(§--add§ puts a channel on top, so conda-forge ends up with the highest priority, as bioconda requires.)

## The everyday commands
~~~bash
mamba create -n rnaseq python=3.12 samtools fastqc multiqc   # new env
mamba activate rnaseq            # or: conda activate rnaseq
mamba install -c bioconda salmon # add a tool later
mamba list                       # what is installed
mamba env list                   # all environments
mamba deactivate
mamba env remove -n rnaseq       # delete an environment
~~~

## Save and recreate
~~~bash
mamba env export --from-history > environment.yml   # only what you asked for
mamba env create -f environment.yml                  # rebuild elsewhere
~~~
~~~yaml
name: rnaseq
channels:
  - conda-forge
  - bioconda
dependencies:
  - python=3.12
  - samtools=1.21
  - fastqc
  - pip
  - pip:
      - pysam
~~~
Commit §environment.yml§ to Git; never commit the environment folder itself.

## Which one is running?
~~~bash
which python samtools      # full paths: should point inside your env
python -c "import sys; print(sys.executable)"
samtools --version | head -1
~~~
!> If §which python§ shows §/usr/bin/python§ while an environment is "active", your shell setup is broken (often §conda init§ was never run). Fix that first; everything else will be confusing until you do.

@ex
Create an environment §qc§ with Python 3.12, fastqc and multiqc, check that §fastqc§ comes from it, and save it to §environment.yml§.
@hint
§mamba create -n ... -c conda-forge -c bioconda ...§, then §which fastqc§ and §env export --from-history§.
@sol
~~~bash
mamba create -n qc -c conda-forge -c bioconda python=3.12 fastqc multiqc
mamba activate qc
which fastqc        # .../envs/qc/bin/fastqc
mamba env export --from-history > environment.yml
~~~

@ex
A colleague sends you §environment.yml§. Recreate their environment and run their script.
@hint
One command creates it; then activate the name written inside the file.
@sol
~~~bash
mamba env create -f environment.yml
mamba activate <name-from-the-file>
python their_script.py
~~~

@ex
You ran §pip install pandas§ and got "externally-managed-environment". What happened and what should you do?
@hint
Look at which Python §pip§ belongs to.
@sol
You were using the **system** Python, which modern Linux distributions and Homebrew protect (PEP 668). Do not override it with §--break-system-packages§. Activate a conda environment or create a venv (§python -m venv .venv && source .venv/bin/activate§) and install there.

@ex
In the terminal: find which samtools versions bioconda offers, install an older one into a throwaway environment, confirm its version without activating the environment, then delete it.
@hint
§mamba search§ lists versions. §conda run -n NAME command§ runs a command inside an environment without activating it.
@sol
~~~bash
mamba search -c conda-forge -c bioconda samtools | tail -5
mamba create -y -n old-samtools -c conda-forge -c bioconda samtools=1.15
conda run -n old-samtools samtools --version | head -1
mamba env remove -y -n old-samtools
~~~

@ex
Your disk is filling up. From the terminal, list all environments and show how much space each one uses, largest last.
@hint
§mamba env list§ shows paths. §du -sh§ gives folder sizes and §sort -h§ sorts human-readable sizes.
@sol
~~~bash
mamba env list
du -sh ~/miniforge3/envs/* | sort -h
~~~
Remove environments you no longer need with §mamba env remove -n NAME§, then run §mamba clean --all§ to free the package cache.

@project
Install Miniforge, configure bioconda channels, and create one environment per project you have so far. For each project add an §environment.yml§ to its repository and a "Setup" section to its README. Delete one environment and rebuild it from the file to prove the file is complete.

@res docs | Miniforge | https://github.com/conda-forge/miniforge | Installer and setup instructions.
@res docs | Bioconda: usage | https://bioconda.github.io/ | Channel setup and how to search packages.
@res docs | Conda user guide: managing environments | https://docs.conda.io/projects/conda/en/stable/user-guide/tasks/manage-environments.html | Every environment command explained.
@res course | Introduction to Conda for (Data) Scientists (Carpentries Incubator) | https://carpentries-incubator.github.io/introduction-to-conda-for-data-scientists/ | Hands-on lesson.
@res docs | Python venv | https://docs.python.org/3/library/venv.html | The built-in Python-only option.
@res docs | mamba user guide | https://mamba.readthedocs.io/en/latest/user_guide/mamba.html | Commands and differences from conda.
@res blog | Conda: Myths and Misconceptions (Jake VanderPlas) | https://jakevdp.github.io/blog/2016/08/25/conda-myths-and-misconceptions/ | Older but still the clearest explanation of conda versus pip.
@res blog | Python Virtual Environments: A Primer (Real Python) | https://realpython.com/python-virtual-environments-a-primer/ | What a venv really is, folder by folder.

@check I keep one environment per project and nothing in base
@check I install bioinformatics tools from bioconda with correct channel order
@check I export an environment to environment.yml and rebuild it
@check I check with which and --version what is actually running
@check I know why pip refuses to install into the system Python
@check I search for available versions and install a specific one
@check I run a tool from another environment with §conda run§
`,

intermediate: String.raw`
@time 5–7 h
@goal Manage Python projects with venv, pip and pyproject.toml
@goal Use uv for fast, locked Python environments
@goal Understand version specifiers and semantic versioning
@goal Pin exact versions with lock files for reproducible results
@goal Mix conda and pip safely

## Python-only projects: venv + pip
~~~bash
python -m venv .venv               # create in the project folder
source .venv/bin/activate          # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
pip install pandas matplotlib
pip freeze > requirements.txt      # exact versions of everything installed
pip install -r requirements.txt    # recreate
~~~
Use §python -m pip§ when in doubt: it guarantees pip belongs to the Python you are running.

## Declaring dependencies in pyproject.toml
~~~toml
[project]
name = "rnaseq-tools"
version = "0.2.0"
requires-python = ">=3.10"
dependencies = [
    "pandas>=2.1",
    "pysam>=0.22,<0.24",
    "typer",
]

[project.optional-dependencies]
dev = ["pytest", "ruff"]
~~~
§pyproject.toml§ says what your code **needs** (ranges); a lock file records the exact versions that were **tested** together.

## Version specifiers
¦ Specifier ¦ Meaning
¦ §==2.2.3§ ¦ exactly this version
¦ §>=2.1§ ¦ 2.1 or newer
¦ §>=2.1,<3§ ¦ any 2.x from 2.1
¦ §~=2.2§ ¦ compatible release: §>=2.2, <3§
¦ §~=2.2.0§ ¦ §>=2.2.0, <2.3§
Semantic versioning (MAJOR.MINOR.PATCH): a new MAJOR may break your code; MINOR adds features; PATCH fixes bugs. Many scientific packages do not follow it strictly, which is why you lock.

## uv: one fast tool for Python projects
uv (from Astral) replaces pip, venv, pip-tools and pyenv in one very fast tool:
~~~bash
uv init my-analysis && cd my-analysis   # creates pyproject.toml
uv add pandas "pysam>=0.22"             # adds deps, updates uv.lock
uv add --dev pytest ruff
uv run python analysis.py               # runs inside the project env
uv sync                                 # make .venv match uv.lock exactly
uv python install 3.12                  # get a Python version
uvx ruff check .                        # run a tool without installing it
~~~
Commit §pyproject.toml§ and §uv.lock§. Anyone with uv gets the identical environment with §uv sync§.

## Locking conda environments
§environment.yml§ with loose versions will solve differently next year. Options:
- §mamba env export > env.lock.yml§: exact versions and builds for your OS.
- **conda-lock**: §conda-lock -f environment.yml -p linux-64 -p osx-arm64§ creates a multi-platform lock file; install with §conda-lock install -n proj conda-lock.yml§.
- **pixi**: a newer project-based tool that uses conda packages, keeps §pixi.toml§ + §pixi.lock§ in the project and works like uv for the conda world.

## Mixing conda and pip
Install everything you can with conda first, then pip packages last, and list pip packages under §pip:§ in §environment.yml§. Installing conda packages **after** pip packages can silently overwrite them.
!> Never run §pip install§ in conda's §base§ environment, and never §sudo pip install§. Both lead to broken setups that are hard to repair.

@ex
Start a new Python project with uv that depends on pandas and has pytest as a dev dependency. Which files must go into Git?
@hint
§uv init§, §uv add§, §uv add --dev§. Look at what files appear.
@sol
~~~bash
uv init gc-report && cd gc-report
uv add pandas
uv add --dev pytest
uv run pytest
~~~
Commit §pyproject.toml§, §uv.lock§ and §.python-version§; add §.venv/§ to §.gitignore§.

@ex
What range does §numpy~=1.26§ allow, and what does §numpy~=1.26.0§ allow?
@hint
§~=§ drops the last component and allows anything in that range.
@sol
§~=1.26§ means §>=1.26, <2.0§. §~=1.26.0§ means §>=1.26.0, <1.27§ (patch updates only).

@ex
Your script works on your laptop but fails on the cluster with a different pandas version. Make the environment reproducible on both, which run Linux and macOS (Apple Silicon).
@hint
A lock file per platform; conda-lock (or pixi) can create both at once.
@sol
~~~bash
conda-lock -f environment.yml -p linux-64 -p osx-arm64
conda-lock install -n analysis conda-lock.yml
~~~
For a pure-Python project, §uv.lock§ is already cross-platform.

@ex
In the terminal, inside an activated environment: print the installed pandas version, show where it is installed and what it depends on, and list packages that have newer versions.
@hint
§pip show§ prints version, location and requirements. §pip list§ has an §--outdated§ option.
@sol
~~~bash
python -c "import pandas; print(pandas.__version__)"
python -m pip show pandas          # Version, Location, Requires
python -m pip list --outdated
~~~
In a uv project the equivalents are §uv pip show pandas§ and §uv tree --outdated§.

@ex
You want a one-file helper script, §plot_depth.py§, that needs matplotlib, without creating a whole project. Use uv to record the dependency inside the script and run it.
@hint
uv supports inline script metadata (PEP 723): §uv add --script FILE PACKAGE§ writes a small §# /// script§ block at the top of the file.
@sol
~~~bash
uv add --script plot_depth.py matplotlib
head -6 plot_depth.py
# # /// script
# # requires-python = ">=3.12"
# # dependencies = [
# #     "matplotlib",
# # ]
# # ///
uv run plot_depth.py depth.txt
~~~
uv creates a cached temporary environment with matplotlib each time you run the script, so the file alone is enough to share it.

@project
Convert one Python project to §pyproject.toml§ + uv with a committed §uv.lock§, and one tool-heavy (samtools etc.) project to a locked conda environment with conda-lock or pixi. In each README, document the one command that recreates the environment, and test it on a fresh clone.

@res docs | uv documentation | https://docs.astral.sh/uv/ | Projects, lock files, Python versions and tools.
@res docs | Python Packaging Guide: dependency specifiers | https://packaging.python.org/en/latest/specifications/dependency-specifiers/ | Exact meaning of version ranges.
@res docs | Writing your pyproject.toml | https://packaging.python.org/en/latest/guides/writing-pyproject-toml/ | Official guide.
@res docs | conda-lock | https://conda.github.io/conda-lock/ | Multi-platform lock files for conda.
@res docs | pixi | https://pixi.sh/latest/ | Project environments with conda packages and lock files.
@res docs | PEP 723: inline script metadata | https://peps.python.org/pep-0723/ | The standard behind dependencies written inside a script.
@res blog | Managing Python Projects With uv (Real Python) | https://realpython.com/python-uv/ | Walk-through of a full uv project.
@res blog | Hypermodern Python (Claudio Jolowicz) | https://cjolowicz.github.io/posts/hypermodern-python-01-setup/ | Article series on a modern Python project setup; some tool choices have changed, the ideas have not.

@check I create venvs and install with python -m pip
@check I declare dependencies with sensible ranges in pyproject.toml
@check I use uv to add packages and commit uv.lock
@check I read version specifiers like ~= and <,>= correctly
@check I lock a conda environment for more than one platform
@check I mix conda and pip in the right order
@check I inspect installed and outdated packages from the terminal
@check I run single-file scripts with inline dependencies using §uv run§
`,

advanced: String.raw`
@time 5–7 h
@goal Design reproducibility at the level of OS, tools, packages and data
@goal Choose between lock files, containers and workflow-level environments
@goal Build and publish your own package and a bioconda recipe
@goal Debug dependency conflicts and broken environments

## Layers of reproducibility
¦ Layer ¦ Pinned by ¦ Example
¦ operating system and C libraries ¦ container image ¦ §FROM ubuntu:24.04§ or a digest
¦ tools (samtools, STAR) ¦ conda lock, container ¦ §samtools=1.21=h50ea8bc_0§
¦ Python/R packages ¦ uv.lock, renv.lock, conda lock ¦ §pandas==2.2.3§
¦ your code ¦ Git commit or tag ¦ §v1.2.0§
¦ reference data ¦ checksums, versioned URLs ¦ GENCODE release, §md5sum§
¦ random seeds and parameters ¦ config files ¦ §params.yml§
A result is only reproducible if every layer is recorded. Lock files cover packages; **containers** add the OS layer (see Containers topic); workflow managers like Nextflow attach a conda environment or container to each step.

## Environments per workflow step
Pipelines avoid one giant environment: each process gets a small, specific one. In Nextflow:
~~~groovy
process FASTQC {
    conda "bioconda::fastqc=0.12.1"
    container "quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0"
    // ...
}
~~~
Every bioconda package automatically gets a matching container on BioContainers (§quay.io/biocontainers§), so the same version can run with conda, Docker or Apptainer.

## Debugging conflicts
~~~bash
mamba create -n test --dry-run python=3.12 tool-a tool-b   # see the solve without installing
mamba repoquery depends -n proj samtools                   # what it needs
mamba repoquery whoneeds -n proj htslib                    # who needs it
pip check                                                  # broken Python requirements
uv tree                                                    # dependency tree of a uv project
~~~
Strategies, in order: relax unneeded pins; split tools that conflict into separate environments; use a container for the awkward tool; as a last resort build from source inside a container.
!> "It works if I install it in this order" is not reproducible. If an environment only works after manual steps, capture them in a container recipe or a lock file.

## Publishing your own code
- **PyPI**: build with §uv build§ (or §python -m build§), upload with §uv publish§ or twine. Use **trusted publishing** from GitHub Actions instead of storing API tokens.
- **Bioconda**: add a recipe (§meta.yaml§ or the newer §recipe.yaml§) to the bioconda-recipes repository by pull request; CI builds it and the container is created automatically.
~~~yaml
# simplified bioconda meta.yaml for a PyPI package
package:
  name: seqtools
  version: "0.3.0"
source:
  url: https://pypi.io/packages/source/s/seqtools/seqtools-0.3.0.tar.gz
  sha256: <sha256 of the tarball>
build:
  noarch: python
  number: 0
  script: python -m pip install . --no-deps -vv
  run_exports:
    - {{ pin_subpackage("seqtools", max_pin="x.x") }}
requirements:
  host: [python >=3.10, pip, hatchling]
  run: [python >=3.10]
test:
  commands: [seqtools --help]
about:
  home: https://github.com/you/seqtools
  license: MIT
  summary: Small sequence utilities
~~~

## Housekeeping
~~~bash
mamba clean --all          # remove cached package tarballs (often many GB)
uv cache clean
du -sh ~/miniforge3/pkgs ~/.cache/uv
~~~
On clusters, put environments and caches on a project or scratch filesystem, not in a small home quota: §conda config --add envs_dirs /project/me/envs§ and §--add pkgs_dirs§.

@ex
Two tools cannot be installed in one environment because they need incompatible versions of the same library. Name three ways to proceed.
@hint
Think in layers: environments, containers, pipeline steps.
@sol
1. Put each tool in its own environment and call them separately (or with §conda run -n env tool§).
2. Use the BioContainers image of each tool.
3. In a workflow manager, attach a different environment or container to each process. Relaxing an unnecessary version pin can also fix it.

@ex
Write the record you would keep so that someone can reproduce a figure in two years.
@hint
Go through the layers table.
@sol
Git tag of the code; §uv.lock§ / conda lock file; container image with digest (§image@sha256:...§); reference genome and annotation names with release numbers and checksums; parameters file; random seed; the exact command; and a §versions.yml§ produced at run time listing tool versions.

@ex
Your home directory on the cluster is full. §du§ shows §~/miniforge3/pkgs§ at 30 GB. Fix it now and prevent it next time.
@hint
Clean the cache; move envs and pkgs dirs to project storage.
@sol
~~~bash
mamba clean --all -y
conda config --add pkgs_dirs /project/me/conda/pkgs
conda config --add envs_dirs /project/me/conda/envs
~~~

@ex
Make an **exact** copy of environment §proj§ (same package builds) on another Linux machine, using only files and the terminal.
@hint
§mamba list --explicit§ writes the URL of every package; such a file can be passed to §create --file§. It only works on the same platform.
@sol
~~~bash
mamba list -n proj --explicit --md5 > proj-linux-64.txt
# copy the file to the other machine, then:
mamba create -n proj --file proj-linux-64.txt
~~~
No solver runs: the exact packages are downloaded and their checksums verified. For several platforms, use conda-lock or pixi instead.

@ex
You downloaded a GENCODE annotation. Verify it against the published checksum file and record the result for your reproducibility notes, all from the terminal.
@hint
GENCODE publishes an §MD5SUMS§ file next to its downloads. §md5sum -c§ checks files against such a list; §grep§ picks out the line you need.
@sol
~~~bash
wget https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_46/MD5SUMS
grep 'gencode.v46.annotation.gtf.gz' MD5SUMS | md5sum -c -
# gencode.v46.annotation.gtf.gz: OK
md5sum gencode.v46.annotation.gtf.gz >> data/CHECKSUMS.md5
~~~
Ensembl publishes §CHECKSUMS§ files made with the older §sum§ command instead; compare with §sum FILE§ there.

@project
Publish §seqtools§ (from the Python topic) to TestPyPI with a GitHub Actions trusted-publishing workflow, then write a bioconda-style recipe for it and test it locally with §conda build§ or §rattler-build§. Add a REPRODUCIBILITY.md to one analysis repository that records all six layers from the table above.

@res docs | Bioconda: contributing a recipe | https://bioconda.github.io/contributor/index.html | Workflow and guidelines for new recipes.
@res docs | BioContainers | https://biocontainers.pro/ | Containers built automatically for every bioconda package.
@res docs | Python Packaging Guide: publishing with GitHub Actions | https://packaging.python.org/en/latest/guides/publishing-package-distribution-releases-using-github-actions-ci-cd-workflows/ | Trusted publishing step by step.
@res docs | conda-build documentation | https://docs.conda.io/projects/conda-build/en/stable/ | Recipes and builds.
@res book | The Turing Way: reproducible environments | https://book.the-turing-way.org/reproducible-research/renv | Concepts and trade-offs of environment tools.
@res paper | Bioconda: sustainable and comprehensive software distribution (Nature Methods, 2018) | https://doi.org/10.1038/s41592-018-0046-7 | Why bioconda exists and how it works.
@res paper | Ten Simple Rules for Reproducible Computational Research (PLOS Comp Biol, 2013) | https://doi.org/10.1371/journal.pcbi.1003285 | Short classic; most rules are about recording versions.
@res tool | rattler-build | https://rattler.build/latest/ | Fast builder for the newer recipe.yaml conda recipe format.

@check I can list the layers of reproducibility and how each is pinned
@check I give each pipeline step its own environment or container
@check I debug a conflict with a dry run and dependency queries
@check I built and uploaded a package to (Test)PyPI
@check I wrote a conda recipe and tested it locally
@check I keep environments and caches off a small home quota on clusters
@check I clone an environment exactly from an explicit spec file
@check I verify and record checksums of reference data from the terminal
`
}
});
