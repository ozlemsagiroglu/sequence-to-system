S2S.topic({
id: "git",
title: "Git & GitHub",
blurb: "Track every change to your code, put it on GitHub yourself, work on branches without fear, and get out of any mess you make.",
tiers: {

beginner: String.raw`
@time 8–10 h
@goal Explain the core Git terms in your own words
@goal Set up Git once on a new computer, with the right name and email
@goal Turn an empty folder into a repository and push it to GitHub on your own
@goal Authenticate to GitHub with HTTPS (credential manager or token) or SSH keys
@goal Run the daily loop: status, add, commit, push, pull
@goal Undo common mistakes safely

## What Git is, in one paragraph
**Git** is a program on your computer that records snapshots of a project folder. Each snapshot is a **commit**: the full state of your files plus a message saying why they changed. **GitHub** is a website that stores a copy of your repository online so you can back it up, share it and collaborate. Git works without GitHub; GitHub is one of several hosts (GitLab and Bitbucket are others).

## The words you need
¦ Term ¦ Meaning
¦ repository (repo) ¦ A project folder that Git tracks. The history lives in a hidden §.git/§ folder inside it.
¦ working tree ¦ The files you see and edit right now.
¦ staging area (index) ¦ A waiting room: the changes you have chosen with §git add§ to go into the next commit.
¦ commit ¦ A saved snapshot with an author, date, message and a link to its parent commit.
¦ hash ¦ The ID of a commit, e.g. §3f9c2ab§ (short form of a 40-character code).
¦ branch ¦ A movable name that points to a commit. §main§ is the default branch.
¦ HEAD ¦ "Where you are now": usually the branch you have checked out.
¦ remote ¦ A copy of the repository somewhere else, usually on GitHub.
¦ origin ¦ The conventional name of your main remote.
¦ clone ¦ Download a full copy of a remote repository, history included.
¦ fork ¦ Your own copy of someone else's repository on GitHub.
¦ fetch ¦ Download new commits from a remote without changing your files.
¦ pull ¦ fetch plus merge: download and bring the changes into your branch.
¦ push ¦ Upload your new commits to a remote.
¦ merge ¦ Combine the history of two branches.
¦ conflict ¦ Two branches changed the same lines; Git asks you to choose.
¦ pull request (PR) ¦ A GitHub page asking to merge one branch into another, with review and discussion.
¦ .gitignore ¦ A file listing paths Git should not track (data, secrets, outputs).
¦ tag ¦ A fixed name for one commit, e.g. §v1.0§.
¦ upstream (tracking) branch ¦ The remote branch your local branch pushes to and pulls from, e.g. §origin/main§.

## One-time setup on a new computer
Install Git (on Windows, **Git for Windows** from git-scm.com; it includes Git Bash and Git Credential Manager). Then, in a terminal:
~~~bash
git --version
git config --global user.name "Your Name"
git config --global user.email "12345678+username@users.noreply.github.com"
git config --global init.defaultBranch main
git config --global core.editor "nano"      # or "code --wait" for VS Code
git config --global core.autocrlf true       # Windows only; use "input" on macOS/Linux
git config --global --list                   # check what you set
~~~
Your **noreply email** is on GitHub under Settings → Emails ("Keep my email addresses private"). Using it keeps your personal or school address out of public history, and GitHub still links the commits to your account. If the email in your commits matches no address on your account, commits show up under a stranger's name instead of your avatar.

> §core.autocrlf§ handles the different line endings of Windows (CRLF) and Linux/macOS (LF). Warnings like "LF will be replaced by CRLF" are normal and harmless.

## From an empty folder to a pushed GitHub repo
### Way A: create the repo on github.com first
1. On GitHub click **New repository**. Give it a name, choose Public or Private, and do **not** add a README, .gitignore or licence (an empty repo avoids a first conflict).
2. In your terminal:
~~~bash
mkdir my-analysis && cd my-analysis
git init                                   # creates .git/
echo "# My analysis" > README.md
git status                                 # README.md is "untracked"
git add README.md
git commit -m "Add README"
git remote add origin https://github.com/USERNAME/my-analysis.git
git remote -v                              # check the URL
git push -u origin main                    # -u remembers origin/main as upstream
~~~
After the first §git push -u§, plain §git push§ and §git pull§ know where to go.

### Way B: GitHub CLI does it in one step
~~~bash
gh auth login                    # once: follow the prompts, choose HTTPS
cd my-analysis                   # a folder that already has commits
gh repo create my-analysis --public --source=. --remote=origin --push
~~~

## Authentication: proving to GitHub who you are
GitHub does not accept your account password for §git push§. Use one of these:
¦ Method ¦ How it works ¦ Good for
¦ HTTPS + Git Credential Manager ¦ The first push opens a browser login; the credential is stored safely by the operating system ¦ Windows and macOS, easiest start
¦ HTTPS + personal access token (PAT) ¦ A long random password you create on GitHub; paste it when Git asks for a password ¦ Servers, scripts, one-off access
¦ SSH key ¦ A key pair on your computer; the public half is added to GitHub ¦ Daily work on Linux, HPC clusters, many repositories

### Fine-grained personal access token
On GitHub: Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate. Choose **only the repository you need**, an **expiry date**, and the smallest permission (Contents: Read and write to push).
!> A token is a password. Never put it in a file, a remote URL, a script, a screenshot or a chat message. If it leaks, revoke it immediately on the same settings page. Delete tokens you no longer use.

### SSH keys
~~~bash
ssh-keygen -t ed25519 -C "your_email@example.com"   # press Enter for the default path; set a passphrase
cat ~/.ssh/id_ed25519.pub                          # copy this PUBLIC key
# GitHub: Settings → SSH and GPG keys → New SSH key → paste
ssh -T git@github.com                              # "Hi USERNAME! You've successfully authenticated..."
git remote set-url origin git@github.com:USERNAME/my-analysis.git   # switch an HTTPS remote to SSH
~~~
Never share the file without §.pub§: that is your private key.

## The daily loop
¦ Step ¦ Command ¦ What changes
¦ 1. See where you are ¦ §git status§ ¦ nothing; it only reports
¦ 2. Get others' work ¦ §git pull§ ¦ your branch and files
¦ 3. Edit files ¦ (your editor) ¦ working tree
¦ 4. Choose changes ¦ §git add file§ or §git add -p§ ¦ staging area
¦ 5. Save a snapshot ¦ §git commit -m "Why it changed"§ ¦ local history
¦ 6. Share it ¦ §git push§ ¦ GitHub
Commit small, related changes with a message that completes the sentence "This commit will…": "Add read-count script", "Fix header parsing in VCF reader".

### Reading what Git tells you
~~~bash
git status                    # branch, ahead/behind, staged, unstaged, untracked
git diff                      # unstaged changes, line by line
git diff --staged             # what will go into the next commit
git log --oneline --graph --all --decorate    # compact history with branches
git show 3f9c2ab              # one commit in full
~~~
§git status§ almost always prints the next command you need. Read it before you type anything else.

## .gitignore from day one
~~~text
# data and results stay out of Git
data/
results/
*.fastq.gz
*.bam
# environments and caches
.venv/
__pycache__/
.ipynb_checkpoints/
# secrets
.env
~~~
§.gitignore§ only affects files that are not tracked yet. If you already committed a file, stop tracking it with §git rm --cached file§.

## Undoing mistakes
¦ Situation ¦ Safe fix
¦ Edited a file, want the last committed version back ¦ §git restore file§
¦ Staged something by accident ¦ §git restore --staged file§
¦ Typo in the last commit message, not pushed yet ¦ §git commit --amend -m "Better message"§
¦ Forgot a file in the last commit, not pushed yet ¦ §git add file§ then §git commit --amend --no-edit§
¦ A pushed commit was wrong ¦ §git revert <hash>§ (makes a new commit that undoes it)
!> §git reset --hard§ throws away uncommitted work with no undo, and §git push --force§ rewrites history on GitHub for everyone. Do not use either until the Intermediate level explains them. Never amend or rewrite commits you have already pushed to a shared branch.

## Getting help without AI
§git help commit§ (or §git commit -h§ for a short version) shows the manual. The free **Pro Git** book answers almost every question in this course.

@ex
Make a throwaway practice repository called §git-practice§ in your home folder, add a §README.md§ and make your first commit. Show the history.
@hint
§mkdir§, §cd§, §git init§, create the file, §git add§, §git commit -m§, §git log --oneline§.
@sol
~~~bash
mkdir ~/git-practice && cd ~/git-practice
git init
echo "# Practice" > README.md
git add README.md
git commit -m "Add README"
git log --oneline
~~~
All other exercises can run in this folder. Delete it any time with §rm -rf ~/git-practice§.

@ex
Check that your name and email are set correctly, and change the email to your GitHub noreply address if it is not.
@hint
§git config --global --list§ or §git config user.email§.
@sol
~~~bash
git config user.name
git config user.email
git config --global user.email "12345678+username@users.noreply.github.com"
~~~
Commits made before the change keep the old email; that is fine for practice.

@ex
Create §notes.txt§, run §git status§, stage it, run §git status§ again, commit it. Write down in your own words what changed in the status output each time.
@hint
The file moves from "Untracked files" to "Changes to be committed" and then disappears from the status.
@sol
~~~bash
echo "first note" > notes.txt
git status          # Untracked files: notes.txt
git add notes.txt
git status          # Changes to be committed: new file: notes.txt
git commit -m "Add notes"
git status          # nothing to commit, working tree clean
~~~

@ex
Edit §notes.txt§, then see the exact lines you changed before committing, and see what is staged after §git add§.
@hint
§git diff§ shows unstaged changes; §git diff --staged§ shows staged ones.
@sol
~~~bash
echo "second note" >> notes.txt
git diff
git add notes.txt
git diff            # now empty
git diff --staged   # shows the added line
git commit -m "Add second note"
~~~

@ex
You accidentally deleted the content of §README.md§ and saved it. Get the committed version back.
@hint
The file is changed but not staged.
@sol
~~~bash
echo "" > README.md
git status            # modified: README.md
git restore README.md
cat README.md         # back to "# Practice"
~~~

@ex
Add a §.gitignore§ that ignores a §data/§ folder and §*.fastq.gz§ files. Prove it works.
@hint
Create §data/test.fastq.gz§ and check that §git status§ does not list it.
@sol
~~~bash
mkdir -p data && touch data/test.fastq.gz extra.fastq.gz
printf "data/\n*.fastq.gz\n" > .gitignore
git status            # only .gitignore is listed
git add .gitignore && git commit -m "Ignore data and FASTQ files"
git check-ignore -v extra.fastq.gz   # shows which rule matches
~~~

@ex
Push §git-practice§ to a new private repository on GitHub, using either way A or way B from the lesson.
@hint
Way A: create an empty repo on github.com, then §git remote add origin ...§ and §git push -u origin main§. Way B: §gh repo create§ with §--private --source=. --push§.
@sol
~~~bash
# Way A
git remote add origin https://github.com/USERNAME/git-practice.git
git push -u origin main
# Way B
gh repo create git-practice --private --source=. --remote=origin --push
~~~
Refresh the repository page on GitHub: your commits and files are there.

@ex
Set up SSH authentication and switch the practice repository's remote from HTTPS to SSH. Then push a new commit.
@hint
§ssh-keygen -t ed25519§, add the §.pub§ key on GitHub, test with §ssh -T git@github.com§, then §git remote set-url§.
@sol
~~~bash
ssh-keygen -t ed25519 -C "you@example.com"
cat ~/.ssh/id_ed25519.pub        # paste into GitHub → Settings → SSH and GPG keys
ssh -T git@github.com
git remote set-url origin git@github.com:USERNAME/git-practice.git
echo "via ssh" >> notes.txt && git commit -am "Test SSH push"
git push
~~~
§git commit -am§ stages and commits files Git already tracks; new files still need §git add§.

@project
Put one of your real analysis folders under Git and on GitHub, entirely by yourself. Write a §.gitignore§ for data, results and environments, a README explaining what the code does and how to run it, and make at least five small commits with clear messages as you tidy it up. Push to GitHub with HTTPS or SSH (no token in the URL). Finally, ask a friend to clone it and tell you whether the README was enough.

@res book | Pro Git (free online book) | https://git-scm.com/book/en/v2 | Chapters 1–2 cover everything in this level.
@res course | Version Control with Git (Software Carpentry) | https://swcarpentry.github.io/git-novice/ | Hands-on lesson written for researchers.
@res docs | GitHub: Creating a repository and first push | https://docs.github.com/en/repositories/creating-and-managing-repositories/quickstart-for-repositories | Official quickstart.
@res docs | GitHub: Managing personal access tokens | https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens | How to create, scope and revoke fine-grained tokens.
@res docs | GitHub: Connecting with SSH | https://docs.github.com/en/authentication/connecting-to-github-with-ssh | Generating keys, adding them and testing.
@res video | Missing Semester: Version Control (Git) | https://missing.csail.mit.edu/2020/version-control/ | MIT lecture that explains the data model behind the commands.
@res blog | Oh Shit, Git!?! | https://ohshitgit.com/ | Plain-language fixes for the most common messes.
@res tool | GitHub CLI manual | https://cli.github.com/manual/ | gh auth login, gh repo create and more.

@check I can explain repository, commit, branch, remote, push and pull without notes
@check My Git name and email are set, using my GitHub noreply address
@check I created a repository from an empty folder and pushed it to GitHub myself
@check I can authenticate with the credential manager, a scoped token or an SSH key
@check I know never to put a token in a file, a remote URL or a chat
@check I read §git status§ before every commit
@check I use §git diff§ and §git diff --staged§ to check what I am committing
@check My repositories have a §.gitignore§ that keeps data and secrets out
@check I can restore a file, unstage a file and amend an unpushed commit
@check I use §git revert§, not reset, to undo a pushed commit
`,

intermediate: String.raw`
@time 8–10 h
@goal Work on branches and merge them back
@goal Resolve merge conflicts step by step
@goal Use pull requests, issues and reviews on GitHub
@goal Contribute to someone else's project with a fork
@goal Use stash, tags and releases, and publish a site with GitHub Pages

## Branches
A branch lets you try something without touching the working version on §main§.
~~~bash
git switch -c add-qc-plot        # create a branch and move to it
# ...edit, add, commit as usual...
git switch main                  # go back
git branch                       # list local branches (* = current)
git branch -a                    # include remote branches
git merge add-qc-plot            # bring the branch into main
git branch -d add-qc-plot        # delete it once merged
git push -u origin add-qc-plot   # or: share the branch on GitHub
~~~
§git switch§ and §git restore§ are the modern, clearer replacements for the many jobs of §git checkout§.

## Merge vs rebase
¦ ¦ merge ¦ rebase
¦ What it does ¦ Adds a merge commit joining two histories ¦ Replays your commits on top of the other branch
¦ History ¦ Shows exactly what happened, with branches ¦ Straight line, easier to read
¦ Rewrites commits? ¦ No ¦ Yes (new hashes)
¦ Safe on shared branches? ¦ Yes ¦ Only on branches nobody else uses
¦ Typical command ¦ §git merge main§ ¦ §git rebase main§ or §git pull --rebase§
Rule of thumb: rebase your own unpushed or personal branch to update it; merge to combine shared work. Choose once how §git pull§ behaves: §git config --global pull.rebase false§ (merge) or §true§ (rebase).

## Resolving a conflict
A conflict happens when both sides changed the same lines. Git stops and marks the file:
~~~text
<<<<<<< HEAD
min_quality = 30
=======
min_quality = 20
>>>>>>> lower-threshold
~~~
1. Run §git status§: it lists the files "both modified".
2. Open each file, decide the right content, and delete all three marker lines.
3. §git add file§ for each fixed file.
4. §git commit§ (for a merge) or §git rebase --continue§ (for a rebase).
5. Changed your mind? §git merge --abort§ or §git rebase --abort§ returns to before you started.
!> Search the file for §<<<<<<<§ before you commit. Committed conflict markers break code and are easy to miss.

## Pull requests, issues and reviews
A **pull request** asks to merge a branch into §main§ on GitHub. The usual flow:
~~~bash
git switch -c fix-header-parse
# commit the fix
git push -u origin fix-header-parse
gh pr create --fill              # or use the "Compare & pull request" button on GitHub
gh pr list
gh pr merge --squash --delete-branch
~~~
Write a PR description that says what changed, why, and how you tested it. **Issues** track bugs and ideas; write "Fixes #12" in a PR description and GitHub closes issue 12 when the PR is merged. Even alone, PRs give you a place to review your own diff before it lands.

## Contributing through a fork
~~~bash
gh repo fork nf-core/modules --clone     # or: Fork button on GitHub, then git clone
cd modules
git remote -v                            # origin = your fork, upstream = the original
git remote add upstream https://github.com/nf-core/modules.git   # if not already there
git fetch upstream
git switch -c my-fix upstream/master     # start from the latest original
# commit, then
git push -u origin my-fix                # push to YOUR fork, then open a PR
~~~
Keep your fork current with §git fetch upstream§ and §git rebase upstream/master§ (or the **Sync fork** button). Check the project's default branch name: some still use §master§.

## Stash: put work aside for a moment
~~~bash
git stash push -m "half-done plot"    # clean working tree, changes saved
git switch main && git pull           # do something else
git switch add-qc-plot
git stash list
git stash pop                         # bring the changes back
~~~

## Tags and releases
~~~bash
git tag -a v1.0.0 -m "First version used in the paper"
git push origin v1.0.0
gh release create v1.0.0 --generate-notes
~~~
A tag freezes "the exact code behind figure 3". Tag before you submit a paper or share results.

## Publishing a site with GitHub Pages
This course site is a GitHub Pages site. For a folder with an §index.html§:
1. Push it to a public repository (Pages on private repositories needs a paid plan).
2. On GitHub: Settings → Pages → Source: **Deploy from a branch** → Branch §main§, folder §/ (root)§ → Save.
3. After a minute the site is at §https://USERNAME.github.io/REPO/§. Every push to §main§ updates it.

@ex
In §git-practice§, create a branch §experiment§, make two commits on it, switch back to §main§ and confirm the files from the branch are not there. Then merge the branch.
@hint
§git switch -c§, commit twice, §git switch main§, §ls§, §git merge experiment§.
@sol
~~~bash
git switch -c experiment
echo "a" > a.txt && git add a.txt && git commit -m "Add a"
echo "b" > b.txt && git add b.txt && git commit -m "Add b"
git switch main && ls          # no a.txt or b.txt
git merge experiment           # fast-forward
git log --oneline --graph
~~~

@ex
Create a conflict on purpose: change the same line of §notes.txt§ on two branches, merge, and resolve it.
@hint
Branch from §main§, edit line 1 and commit; go back to §main§, edit line 1 differently and commit; merge.
@sol
~~~bash
git switch -c left
sed -i '1s/.*/left version/' notes.txt && git commit -am "Left edit"
git switch main
sed -i '1s/.*/main version/' notes.txt && git commit -am "Main edit"
git merge left                 # CONFLICT
nano notes.txt                 # keep the line you want, delete the markers
git add notes.txt
git commit -m "Merge left, keep main wording"
~~~
On macOS use §sed -i ''§ or just edit the file in an editor.

@ex
Start a merge that conflicts, then abort it and check that nothing changed.
@hint
§git merge --abort§.
@sol
~~~bash
git merge some-branch          # CONFLICT
git merge --abort
git status                     # clean, as before the merge
~~~

@ex
You are halfway through an edit when you need to fix something on §main§. Save the half-done work without committing, fix main, and get the work back.
@hint
§git stash push -m§, then §git stash pop§.
@sol
~~~bash
echo "unfinished" >> notes.txt
git stash push -m "unfinished note"
git status                     # clean
# ...fix and commit on main...
git stash pop
~~~

@ex
Make a branch, push it to GitHub and open a pull request from the terminal. Merge it on GitHub and update your local §main§.
@hint
§git push -u origin branch§, §gh pr create --fill§, then §git switch main§ and §git pull§.
@sol
~~~bash
git switch -c readme-usage
echo "Run: bash count_reads.sh data/" >> README.md
git commit -am "Document usage"
git push -u origin readme-usage
gh pr create --fill
gh pr merge --merge --delete-branch     # or click Merge on GitHub
git switch main && git pull
git branch -d readme-usage
~~~

@ex
Rebase a feature branch on top of a §main§ that has moved on, and compare the graph with a merge.
@hint
Make commits on both §main§ and §feature§, then on §feature§ run §git rebase main§ and look at §git log --oneline --graph --all§.
@sol
~~~bash
git switch -c feature && echo f > f.txt && git add f.txt && git commit -m "Feature work"
git switch main && echo m > m.txt && git add m.txt && git commit -m "Main work"
git switch feature
git rebase main
git log --oneline --graph --all     # a straight line: feature now sits on top of main
~~~

@ex
Tag the current commit as §v0.1.0§, push the tag and create a GitHub release for it.
@hint
Annotated tag with §-a§; tags are not pushed by plain §git push§.
@sol
~~~bash
git tag -a v0.1.0 -m "First tagged version"
git push origin v0.1.0
gh release create v0.1.0 --generate-notes
git tag --list
~~~

@ex
Publish a one-page site: a new public repository with an §index.html§ that says hello, served by GitHub Pages.
@hint
Create, commit and push the file, then Settings → Pages → Deploy from a branch → main / (root).
@sol
~~~bash
mkdir hello-pages && cd hello-pages && git init
echo "<!DOCTYPE html><title>Hello</title><h1>Hello from Pages</h1>" > index.html
git add index.html && git commit -m "Add page"
gh repo create hello-pages --public --source=. --remote=origin --push
# GitHub: Settings → Pages → Deploy from a branch → main, / (root) → Save
~~~
Open §https://USERNAME.github.io/hello-pages/§ after a minute.

@project
Run a small project the way teams do: open three issues for improvements to one of your repositories, fix each on its own branch, open a pull request for each that says "Fixes #N", review your own diff on GitHub, and merge. Tag a release at the end. Then make one real contribution to someone else's repository through a fork (a typo fix in documentation is a perfect first PR).

@res book | Pro Git: Git Branching | https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell | Chapter 3: branches, merging, rebasing.
@res practice | Learn Git Branching | https://learngitbranching.js.org/ | Interactive visual puzzles for branches, merge and rebase.
@res docs | GitHub: Resolving a merge conflict on the command line | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/resolving-a-merge-conflict-using-the-command-line | Step-by-step official guide.
@res docs | GitHub: Syncing a fork | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/syncing-a-fork | Keeping a fork up to date.
@res docs | GitHub Pages: creating a site | https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site | How this very site is published.
@res course | GitHub Skills | https://skills.github.com/ | Short interactive courses that run inside real repositories.
@res blog | Julia Evans: Confusing git terminology | https://jvns.ca/blog/2023/11/01/confusing-git-terminology/ | Clear explanations of HEAD, origin, upstream, "ours" and "theirs".

@check I create, switch, merge and delete branches without looking up the commands
@check I resolved a merge conflict and know how to abort one
@check I can explain when to merge and when to rebase
@check I opened, reviewed and merged a pull request
@check I use issues and link them from pull requests
@check I contributed to another repository through a fork
@check I use stash to set work aside
@check I tagged a release
@check I published a site with GitHub Pages
`,

advanced: String.raw`
@time 8–12 h
@goal Rewrite your own unpushed history cleanly with interactive rebase
@goal Recover "lost" commits with the reflog and find bugs with bisect
@goal Automate checks with hooks and pre-commit
@goal Handle large files correctly and sign your commits
@goal Protect shared branches and write commit messages others can use

## Clean history before you share it
Interactive rebase lets you reorder, squash, reword or drop your recent commits:
~~~bash
git rebase -i HEAD~4
~~~
Git opens your editor with a list like this; change the word at the start of each line, save and close:
~~~text
pick 1a2b3c4 Add QC script
squash 5d6e7f8 fix typo
reword 9a0b1c2 wip
drop 3d4e5f6 debug prints
~~~
¦ Command ¦ Effect
¦ §pick§ ¦ keep the commit
¦ §reword§ ¦ keep it, edit the message
¦ §squash§ / §fixup§ ¦ fold into the previous commit (keep / discard its message)
¦ §drop§ ¦ remove the commit
¦ §edit§ ¦ stop there so you can change the commit
A neat trick: §git commit --fixup <hash>§ then §git rebase -i --autosquash main§ places fixes automatically.
!> Rewriting changes commit hashes. Only rewrite commits that nobody else has. If you must update a branch you already pushed (your own PR branch), use §git push --force-with-lease§, never plain §--force§: it refuses if someone else pushed in the meantime.

## Nothing is really lost: the reflog
Git records every position of HEAD for about 90 days. After a bad reset, rebase or deleted branch:
~~~bash
git reflog                      # list of where HEAD has been
git branch rescue 4e5f6a7       # put a branch on the commit you want back
git switch rescue
~~~

## Find the commit that broke something: bisect
~~~bash
git bisect start
git bisect bad                  # current commit is broken
git bisect good v1.0.0          # this tag worked
# Git checks out a middle commit: test it, then say
git bisect good   # or: git bisect bad
# ...repeat until Git names the first bad commit...
git bisect reset
# fully automatic if a script returns 0 for good, non-zero for bad:
git bisect run pytest tests/test_counts.py -q
~~~
Bisect needs about log2(N) steps: ten tests cover a thousand commits.

## Hooks and pre-commit
Git runs scripts in §.git/hooks/§ at certain moments (pre-commit, commit-msg, pre-push). The **pre-commit** framework shares hooks through a file in the repository:
~~~yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: check-added-large-files
        args: ["--maxkb=5000"]
      - id: end-of-file-fixer
      - id: trailing-whitespace
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.8.0
    hooks:
      - id: ruff
      - id: ruff-format
~~~
~~~bash
pip install pre-commit
pre-commit install           # hooks now run on every commit
pre-commit autoupdate        # move the rev: pins to the latest releases
pre-commit run --all-files
~~~

## Large files and data
Git keeps every version of every file forever, so one committed 2 GB BAM makes every clone 2 GB, even after you delete it. GitHub rejects files over 100 MB.
¦ What ¦ Where it belongs
¦ Code, configs, small test data (< 1 MB) ¦ Git
¦ Medium binary assets you must version (figures, small models) ¦ Git LFS
¦ FASTQ, BAM, large tables ¦ Object storage, a data repository (SRA, ENA, Zenodo) or DVC, with the path or checksum in Git
~~~bash
git lfs install
git lfs track "*.h5ad"
git add .gitattributes
~~~
If you already pushed a secret or a huge file, deleting it in a new commit is not enough: rotate the secret immediately, and remove the file from history with §git filter-repo§ (then everyone must re-clone).

## Signed commits and protected branches
~~~bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
# add the same .pub key on GitHub as a "Signing key"
~~~
GitHub then shows **Verified** next to your commits. On shared repositories, use **branch protection** or rulesets on §main§: require pull requests, passing CI checks and at least one review, and block force pushes.

## Commit messages people can use
~~~text
Fix off-by-one in BED interval length

BED is 0-based, half-open, so length is end - start, not end - start + 1.
The old value inflated coverage by one base per interval.

Fixes #42
~~~
A short summary line (about 50 characters, imperative mood), a blank line, then the why. Some teams use **Conventional Commits** (§feat:§, §fix:§, §docs:§) so changelogs can be generated automatically.

## Other tools worth knowing
- §git cherry-pick <hash>§: copy one commit onto the current branch (e.g. a fix onto a release branch).
- §git worktree add ../hotfix main§: a second working folder on another branch, without stashing.
- §git blame -w file§: who last changed each line, ignoring whitespace; with §git log -S "text"§ it finds when code appeared.
- **Submodules** (§git submodule add URL path§) pin another repository inside yours. They are fiddly; prefer packages or pinned releases when you can.
- **Monorepo vs multi-repo**: one repository for many projects makes shared changes easy; separate repositories keep permissions and CI simple. For a lab, one repository per pipeline or paper is usually right.

@ex
Make four small commits in §git-practice§ (one called "wip", one "fix typo"), then use interactive rebase to squash the typo fix into the commit before it and reword "wip".
@hint
§git rebase -i HEAD~4§, then change §pick§ to §squash§ and §reword§ on the right lines.
@sol
~~~bash
for m in "Add parser" "fix typo" "wip" "Add tests"; do
  echo "$m" >> log.txt
  git add log.txt
  git commit -qm "$m"
done
git rebase -i HEAD~4
# in the editor:
# pick   ... Add parser
# squash ... fix typo
# reword ... wip
# pick   ... Add tests
git log --oneline
~~~

@ex
Delete a branch that had unmerged commits, then get it back.
@hint
§git branch -D§ forces the delete; §git reflog§ still knows the commit.
@sol
~~~bash
git switch -c doomed && echo x > x.txt && git add x.txt && git commit -m "Important work"
git switch main
git branch -D doomed
git reflog | head            # find "commit: Important work"
git branch doomed <hash>
~~~

@ex
Recover from an accidental §git reset --hard HEAD~3§.
@hint
The three commits are not gone; HEAD's previous position is in the reflog as §HEAD@{1}§.
@sol
~~~bash
git reset --hard HEAD~3        # oops
git reflog
git reset --hard HEAD@{1}      # back to where you were
~~~
Uncommitted changes lost by §reset --hard§ cannot be recovered this way: another reason to commit often.

@ex
Use §git bisect run§ to find the commit that broke a check. Build the history yourself: 20 commits where a file contains "ok" until commit 13, then "broken".
@hint
The test command is §grep -q ok status.txt§: it exits 0 if "ok" is present.
@sol
~~~bash
for i in $(seq 1 20); do
  if [ "$i" -lt 13 ]; then echo ok > status.txt; else echo broken > status.txt; fi
  echo "$i" > n.txt
  git add status.txt n.txt && git commit -qm "Commit $i"
done
git bisect start HEAD HEAD~19
git bisect run grep -q ok status.txt
git bisect reset
~~~
Bisect reports "Commit 13" as the first bad commit.

@ex
Add pre-commit with a large-file check to a repository and prove it blocks a 6 MB file.
@hint
§check-added-large-files§ with §--maxkb=5000§; make a file with §head -c 6000000 /dev/urandom > big.bin§.
@sol
~~~bash
pip install pre-commit
cat > .pre-commit-config.yaml <<'EOF'
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: check-added-large-files
        args: ["--maxkb=5000"]
EOF
pre-commit install
head -c 6000000 /dev/urandom > big.bin
git add big.bin .pre-commit-config.yaml
git commit -m "Try big file"      # blocked by the hook
~~~

@ex
Copy one bug-fix commit from a §dev§ branch onto §main§ without merging the rest of §dev§.
@hint
§git log dev --oneline§ to find the hash, then §git cherry-pick§ on §main§.
@sol
~~~bash
git switch main
git log dev --oneline          # find the fix, e.g. 7c8d9e0
git cherry-pick 7c8d9e0
~~~

@ex
Set up SSH commit signing and check that a new commit is signed.
@hint
§gpg.format ssh§, §user.signingkey§, §commit.gpgsign true§; verify locally with §git log --show-signature§ (needs an allowed signers file) or on GitHub.
@sol
~~~bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
git commit --allow-empty -m "Signed commit test"
git push
# GitHub: add the key as a Signing key; the commit shows "Verified"
~~~

@ex
Turn on branch protection for §main§ in one of your repositories: require a pull request and block force pushes. Then try to push directly to §main§ and read the error.
@hint
Settings → Rules → Rulesets (or Branches → Add branch protection rule).
@sol
On GitHub: Settings → Rules → Rulesets → New branch ruleset → target §main§ → enable "Require a pull request before merging" and "Block force pushes" → Create. Then:
~~~bash
git commit --allow-empty -m "Direct push test"
git push          # rejected: changes must be made through a pull request
git reset --hard HEAD~1   # drop the test commit locally
~~~
Rulesets on private repositories may need a paid plan; public repositories are free.

@project
Make one of your repositories "team-ready": protect §main§ with a ruleset, add pre-commit (large-file check, formatter, linter), add a CI workflow that runs the tests on every pull request, sign your commits, write a CONTRIBUTING.md that explains branch naming, commit messages and how to open a PR, and tag a release with generated notes. Then rewrite the README "how to contribute" section so a newcomer could follow it without asking you.

@res book | Pro Git: Rewriting History | https://git-scm.com/book/en/v2/Git-Tools-Rewriting-History | Interactive rebase, amend and filter tools.
@res docs | git-bisect reference | https://git-scm.com/docs/git-bisect | Including bisect run.
@res tool | pre-commit | https://pre-commit.com/ | Framework and hook catalogue.
@res tool | Git LFS | https://git-lfs.com/ | Large file storage for Git.
@res docs | GitHub: About protected branches | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches | Rules, required reviews and checks.
@res docs | GitHub: Commit signature verification | https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification | SSH and GPG signing.
@res blog | How to Write a Git Commit Message (Chris Beams) | https://cbea.ms/git-commit/ | The seven rules most teams follow.
@res blog | Julia Evans: git zines and posts | https://wizardzines.com/zines/git/ | Visual explanations of how Git works inside.

@check I clean up my own commits with interactive rebase before sharing
@check I use §--force-with-lease§ and only on my own branches
@check I recovered a deleted branch or a bad reset with the reflog
@check I found a bad commit with §git bisect run§
@check My repositories use pre-commit hooks
@check I keep large data out of Git and know what to do if it got in
@check My commits are signed and show as Verified
@check I protected §main§ on a repository with a ruleset
@check My commit messages explain why, with a short imperative summary
`
}
});
