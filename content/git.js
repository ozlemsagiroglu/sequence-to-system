S2S.topic({
id: "git",
title: "Git & GitHub",
blurb: "Track every change to your code, undo mistakes without fear, and collaborate through branches and pull requests on GitHub.",
tiers: {

beginner: String.raw`
@time 5–7 h
@goal Explain working directory, staging area and commits
@goal Create a repository, commit changes and read the history
@goal Ignore data and output files with .gitignore
@goal Connect a local repository to GitHub and push
@goal Undo common mistakes before and after committing

## The mental model
Git keeps snapshots of your project. Each file change goes through three places:
1. **Working directory**: the files you edit.
2. **Staging area** (index): what will go into the next snapshot. You choose with §git add§.
3. **Repository**: the saved snapshots (commits), each with an ID (hash), author, date and message.

## One-time setup
~~~bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"   # use your GitHub email or noreply address
git config --global init.defaultBranch main
git config --global core.editor "nano"             # or "code --wait"
~~~

## The daily loop
~~~bash
git init                       # start tracking this folder (once)
git status                     # what changed? run it constantly
git add count_reads.sh         # stage one file
git add scripts/               # stage a folder
git commit -m "Add read counting script"
git log --oneline              # short history
git diff                       # unstaged changes, line by line
git diff --staged              # what is about to be committed
~~~
Write messages in the imperative, describing **why** if it is not obvious: "Fix off-by-one in BED length", not "changes".

## What not to commit
Git is for code, small configs and docs. Raw data, large results, environments and secrets do not belong in it. Create §.gitignore§ in the project root:
~~~text
# data and outputs
data/
results/
*.bam
*.fastq.gz
# environments and caches
.venv/
__pycache__/
.ipynb_checkpoints/
work/
.nextflow*
# secrets
.env
~~~
!> Once a password, API key or token is committed and pushed, treat it as leaked: revoke it immediately. Deleting it in a later commit does not remove it from history.

## GitHub: your remote copy
Create an empty repository on GitHub (no README, so histories do not clash), then:
~~~bash
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main        # first push; -u remembers the link
git push                       # every later push
git pull                       # get changes made elsewhere
git clone https://github.com/<user>/<repo>.git   # copy someone's repo
~~~
GitHub no longer accepts account passwords for Git over HTTPS. Use the GitHub CLI (§gh auth login§), a credential manager, or an SSH key.

## Undo table
¦ Situation ¦ Command
¦ discard unstaged edits to a file ¦ §git restore file§
¦ unstage a file (keep edits) ¦ §git restore --staged file§
¦ fix the last commit message or add a forgotten file (not pushed yet) ¦ §git add file§ then §git commit --amend§
¦ undo a pushed commit safely ¦ §git revert <hash>§ (creates a new "undo" commit)
¦ see an old version of a file ¦ §git show <hash>:path/to/file§
¦ stop tracking a file but keep it on disk ¦ §git rm --cached file§

@ex
You committed §results/big_table.tsv§ (200 MB) by mistake, but have not pushed. Remove it from the commit, keep the file on disk and make sure it is never added again.
@hint
§git rm --cached§, add the folder to §.gitignore§, then amend the commit.
@sol
~~~bash
git rm --cached results/big_table.tsv
echo "results/" >> .gitignore
git add .gitignore
git commit --amend --no-edit
~~~
If it had already been pushed, the file would stay in history; large files then need a history rewrite (see Advanced).

@ex
Show the history of one script only, with the changes each commit made.
@hint
§git log§ accepts a path; §-p§ shows patches.
@sol
~~~bash
git log -p --follow -- scripts/qc.sh
~~~
§--follow§ keeps the history even if the file was renamed.

@ex
Your analysis gave different numbers last week. How do you see what §filter.py§ looked like 5 commits ago, and compare it with now?
@hint
Commits can be referred to relative to §HEAD§: §HEAD~5§.
@sol
~~~bash
git show HEAD~5:filter.py | less
git diff HEAD~5 -- filter.py
~~~

@project
Put the scripts you wrote in the Terminal and Python topics into a public GitHub repository. Include a §.gitignore§, a README (purpose, how to run, example output) and at least 10 commits with meaningful messages. Look at your repository page on GitHub and check that no data or secrets were pushed.

@res course | Version Control with Git (Software Carpentry) | https://swcarpentry.github.io/git-novice/ | The standard beginner lesson.
@res book | Pro Git (Chacon & Straub) | https://git-scm.com/book/en/v2 | Free official book; chapters 1–3.
@res practice | Learn Git Branching | https://learngitbranching.js.org/ | Visual, interactive exercises; do "Main" levels 1–4.
@res docs | GitHub Docs: Get started | https://docs.github.com/en/get-started | Accounts, repositories, authentication.
@res docs | gitignore templates | https://github.com/github/gitignore | Ready-made ignore files (Python, R, etc.).

@check I explain the working directory, staging area and commits
@check I commit small, focused changes with clear messages
@check My repositories have a .gitignore that excludes data and outputs
@check I push to and pull from GitHub without help
@check I undo unstaged changes, unstage files and amend unpushed commits
@check I know that a pushed secret must be revoked, not just deleted
`,

intermediate: String.raw`
@time 6–8 h
@goal Work on feature branches and merge them
@goal Resolve merge conflicts calmly
@goal Use pull requests and code review on GitHub
@goal Use stash, tags and a sensible commit history
@goal Contribute to someone else's repository through a fork

## Branches
A branch is a movable label pointing at a commit. Work on a branch keeps §main§ always working.
~~~bash
git switch -c add-trimming        # create and switch to a new branch
# ...edit, add, commit...
git switch main                   # go back
git merge add-trimming            # bring the work in
git branch -d add-trimming        # delete the merged branch
git branch -a                     # list local and remote branches
~~~
Visualise history: §git log --oneline --graph --all§.

## Merge conflicts
A conflict happens when two branches change the same lines. Git stops and marks the file:
~~~text
<<<<<<< HEAD
min_qual = 30
=======
min_qual = 20
>>>>>>> add-trimming
~~~
Fix it by editing the file to the correct final version (remove all markers), then:
~~~bash
git add filter.py
git commit                     # completes the merge
git merge --abort              # or: give up and return to before the merge
~~~
> Conflicts are normal, not errors. Small, frequent merges make them small too.

## Pull requests (PRs)
The GitHub workflow used almost everywhere:
1. Push your branch: §git push -u origin add-trimming§.
2. Open a pull request on GitHub (or §gh pr create§). Describe **what** and **why**, and how you tested it.
3. Reviewers comment; you push more commits to the same branch.
4. Checks (CI) run automatically; see the CI/CD topic.
5. Merge, then delete the branch. Locally: §git switch main && git pull§.

¦ Merge option on GitHub ¦ Result
¦ Create a merge commit ¦ keeps every commit plus a merge commit
¦ Squash and merge ¦ the whole PR becomes one commit on main
¦ Rebase and merge ¦ replays the commits on top of main, no merge commit

## Stash, tags and useful extras
~~~bash
git stash                 # put uncommitted work aside
git stash pop             # bring it back
git tag -a v1.0 -m "Pipeline used for the 2026 paper"
git push origin v1.0      # tags are not pushed by default
git blame filter.py       # who last changed each line, and in which commit
git log -S "min_qual"     # commits that added or removed this text
~~~
Tag the exact code version used for every published result: reproducibility in one command.

## Forks: contributing to other projects
~~~bash
gh repo fork nf-core/modules --clone       # or fork on the website, then clone
git remote -v                              # origin = your fork
git remote add upstream https://github.com/nf-core/modules.git   # if missing
git fetch upstream
git switch -c fix-typo upstream/master     # branch from their latest code
~~~
Read the project's CONTRIBUTING file first: it says how they want branches, tests and PRs.

!> Do not commit directly on §main§ when you collaborate. And never §git push --force§ to a shared branch: it erases other people's commits.

@ex
Create a branch, change one line, and on §main§ change the same line differently. Merge the branch and resolve the conflict by keeping the branch's version.
@hint
§git switch -c test§; edit; commit; §git switch main§; edit the same line; commit; §git merge test§; edit the file; §git add§; §git commit§.
@sol
~~~bash
git switch -c test && sed -i 's/30/20/' filter.py && git commit -am "Lower threshold"
git switch main && sed -i 's/30/25/' filter.py && git commit -am "Try 25"
git merge test            # CONFLICT
# edit filter.py: keep "min_qual = 20", delete the markers
git add filter.py && git commit --no-edit
~~~
§git checkout --theirs filter.py§ would also take the branch version in one step.

@ex
You are halfway through an edit on §main§ when a colleague asks you to fix an urgent bug. How do you set your work aside and come back to it?
@hint
Stash, branch, fix, then pop.
@sol
~~~bash
git stash
git switch -c hotfix-header
# fix, commit, push, open a PR
git switch main
git stash pop
~~~

@ex
Find the commit that introduced the string §--min-qual 20§ anywhere in the project.
@hint
The pickaxe option of §git log§ searches changes, not messages.
@sol
~~~bash
git log -S "--min-qual 20" --oneline
~~~
Add §-p§ to see the change itself.

@project
Collaborate with a friend (or with yourself using two clones): each of you adds a feature on a branch and opens a pull request; review each other's PR on GitHub with at least one inline comment; create and resolve a real conflict; tag a release §v0.1.0§ and write release notes on GitHub. Then make one small contribution (even a typo fix in documentation) to an open-source project you use.

@res book | Pro Git: Branching and GitHub chapters | https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell | Chapters 3 and 6.
@res docs | GitHub Docs: About pull requests | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests | Reviews, merge methods and drafts.
@res docs | GitHub CLI manual | https://cli.github.com/manual/ | Create PRs, issues and releases from the terminal.
@res practice | Learn Git Branching: Remote levels | https://learngitbranching.js.org/?locale=en_US | Push, fetch, pull and tracking branches visually.
@res docs | nf-core contribution guidelines | https://nf-co.re/docs/contributing/contributing_to_pipelines | A real example of an open-source contribution workflow.

@check I do all new work on branches and merge through pull requests
@check I resolve merge conflicts without panicking
@check I review someone's PR with useful comments
@check I use stash and tags, and tag versions used for results
@check I can fork a project, sync it with upstream and open a PR
@check I never force-push to a shared branch
`,

advanced: String.raw`
@time 6–8 h
@goal Rewrite local history with interactive rebase before sharing
@goal Recover "lost" commits with the reflog
@goal Find the commit that broke something with git bisect
@goal Handle large files and remove leaked data from history
@goal Set up hooks and repository rules that keep quality high

## Rebase: a clean, linear history
§git rebase main§ replays your branch's commits on top of the latest §main§ as if you had started from there.
~~~bash
git switch add-trimming
git fetch origin
git rebase origin/main          # resolve conflicts commit by commit
git push --force-with-lease     # your own branch only
~~~
Interactive rebase tidies commits before a PR:
~~~bash
git rebase -i HEAD~4
# in the editor: pick / reword / squash / fixup / drop / reorder lines
~~~
§--force-with-lease§ refuses to overwrite the remote if someone else pushed in the meantime, unlike plain §--force§.
!> Golden rule: never rebase commits that others have already based work on. Rebase rewrites commit IDs.

## The reflog: Git's safety net
Almost nothing is truly lost. The reflog records every position §HEAD§ has had:
~~~bash
git reflog                       # find the hash before the mistake
git switch -c rescue a1b2c3d     # put a branch on it
git reset --hard a1b2c3d         # or move the current branch back (discards uncommitted work)
~~~
¦ Reset mode ¦ Moves branch ¦ Staging area ¦ Working files
¦ §--soft§ ¦ yes ¦ kept ¦ kept
¦ §--mixed§ (default) ¦ yes ¦ reset ¦ kept
¦ §--hard§ ¦ yes ¦ reset ¦ **overwritten**

## Bisect: find the breaking commit
~~~bash
git bisect start
git bisect bad                   # current version is broken
git bisect good v1.0             # this tag was fine
# Git checks out a middle commit; test it, then:
git bisect good    # or: git bisect bad
git bisect reset                 # when done
# fully automatic with a test script that exits non-zero on failure:
git bisect run pytest tests/test_counts.py -q
~~~
With 1000 commits, bisect needs only about 10 tests (it halves the range each time).

## Large files and leaked data
- **Git LFS** stores large binary files (models, small reference files) outside normal history: §git lfs install§, §git lfs track "*.h5"§, commit §.gitattributes§. GitHub has storage and bandwidth limits for LFS.
- Better for data: keep it out of Git, store it in object storage or a data repository (Zenodo, SRA) and record checksums and download commands in the repo.
- To remove a file from all history use **git filter-repo**: §git filter-repo --path data/secret.csv --invert-paths§, then force-push and tell collaborators to re-clone. Rotate any leaked secret anyway.

## Hooks and repository rules
~~~yaml
# .pre-commit-config.yaml (run "pre-commit install" once)
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: check-added-large-files
        args: ["--maxkb=1000"]
      - id: detect-private-key
      - id: end-of-file-fixer
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.8.0
    hooks:
      - id: ruff
      - id: ruff-format
~~~
Pin §rev§ to tags and update them with §pre-commit autoupdate§. On GitHub, add a **ruleset** (or branch protection) for §main§: require pull requests, passing checks and at least one review.

@ex
Your branch has 6 commits: "wip", "fix", "fix again", "add trimming", "typo", "tests". Turn them into two meaningful commits before opening a PR.
@hint
§git rebase -i HEAD~6§; mark commits as §fixup§ (merge into the previous, drop message) and reorder lines if needed.
@sol
In the editor:
~~~text
pick   a1 add trimming
fixup  b2 wip
fixup  c3 fix
fixup  d4 fix again
fixup  e5 typo
pick   f6 tests
~~~
Then §git push --force-with-lease§ (only because the branch is yours).

@ex
You ran §git reset --hard HEAD~3§ on the wrong branch and lost three commits. Get them back.
@hint
The reflog still lists where HEAD was before the reset.
@sol
~~~bash
git reflog              # e.g. "a1b2c3d HEAD@{1}: commit: add tests"
git reset --hard HEAD@{1}
~~~

@ex
Tests pass at tag §v1.2§ but fail now, 300 commits later. Find the first bad commit automatically.
@hint
§git bisect run§ with a command that exits 0 for good and non-zero for bad.
@sol
~~~bash
git bisect start HEAD v1.2
git bisect run pytest -q tests/
git bisect reset
~~~

@project
Harden one of your repositories: add a pre-commit configuration (large-file check, private-key detection, a linter), protect §main§ with a ruleset that requires a PR and passing checks, use only squash or rebase merges, and write a CONTRIBUTING.md describing the branch and commit conventions. Practise recovery: deliberately "lose" a commit and recover it with the reflog, and find an inserted bug with §git bisect run§. Write down what you did in the README.

@res book | Pro Git: Git Tools chapter | https://git-scm.com/book/en/v2/Git-Tools-Rewriting-History | Rewriting history, reset demystified, debugging with Git.
@res docs | git-filter-repo | https://github.com/newren/git-filter-repo | The recommended tool for history rewrites.
@res docs | pre-commit | https://pre-commit.com/ | Framework for Git hooks.
@res docs | GitHub Docs: About rulesets | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets | Protect branches and require checks.
@res docs | Git LFS | https://git-lfs.com/ | When and how to version large files.
@res docs | Oh Shit, Git!? | https://ohshitgit.com/ | Short recipes for common disasters.

@check I clean up my branch with interactive rebase before a PR
@check I only force-push my own branches, with --force-with-lease
@check I recover lost commits with the reflog
@check I know the difference between soft, mixed and hard reset
@check I found a bug with git bisect run
@check I know how to purge a file from history and why secrets must still be rotated
@check My repositories use pre-commit hooks and a protected main branch
`
}
});
