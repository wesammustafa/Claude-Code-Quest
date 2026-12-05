# Claude review on a pull request

<sub>**Advanced** · Optional lab · about 40 minutes · Needs: [Advanced index](README.md) · Verified against Claude Code v2.1.332 (stable) documentation on 2026-12-05, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the engineering side of the Advanced capstone, Launch day for online ordering, where the gift boxes stayed phone-only because their test was red. Here you make the merge or hold call on the pull request that brings them back, from a review Claude runs on GitHub. No core lesson or capstone depends on it, so you can skip it. It asks you to read a short workflow file and run Git and GitHub commands in the terminal, and explains each part as you meet it.

## Goal

By the end of this lab you can run Claude Code in GitHub Actions with every limit in the workflow file, read a failed run's log and find what it names, give a review's job token only what a review needs, and tie a green run to the exact commit it judged, then merge or hold on it.

## The job

> **Sam (Monday 7 December):** Gift boxes online are on a branch. Have Claude review the pull request, and don't merge on a red run.

It's Monday 7 December 2026, and the shop is closed. On launch day the gift boxes stayed phone-only: the order page's gift-box test was red at 08:30. `GO-NO-GO.md` holds them until the gift-box test passes on a reviewed commit, and Nadia says yes. Nadia has said yes, once that test passes on a reviewed commit.

On Saturday Sam put the review workflow Claude wrote him on `main`, then put the gift boxes back on a branch, `gift-boxes-online`, in three commits. The first brings back the order page's gift boxes and their test. The second lists a box's allergens from what's inside it. The third describes the box on the order page, with a line from his gift-box note. He started the review by hand on his branch twice, with `gh workflow run claude-review.yml --ref gift-boxes-online`: run 1 failed on his first commit, and run 2 passed on his second. Nothing has run on his third.

This lab gives you a new copy of the bakery's repository, `~/juniper-bakery-actions`, with its own GitHub repository as `origin`, holding Sam's branch and his two runs. The project is the one the Advanced capstone left, in `project/`, one folder below the repository's root. Your own files from the earlier lessons stay in those lessons.

## You need

- In Questerm, nothing to install: the repository, Git, Node.js and the GitHub CLI are in the practice workspace, and its GitHub is simulated in your browser. No real GitHub is reached and no real key is kept.
- On your own computer: the [GitHub CLI](https://cli.github.com), `gh`, signed in with `gh auth login`, and a repository you are an admin of. See [On your own computer](#on-your-own-computer).

## The idea

`anthropics/claude-code-action` runs Claude Code in a GitHub Actions job. With a `prompt`, it runs as soon as the job starts, with no one at the keyboard, so every limit has to be in the workflow file: which events start it, which release of the action runs, how many turns Claude gets, which commands it may run, what the job's token may do, and how long the job may take. A review reads the code and comments on the pull request, so its token needs `contents: read` and `pull-requests: write`, and nothing that can push.

A green run says the job ended well on one commit. It doesn't say that commit is the one you're merging. GitHub records the commit each run checked out, so you can tie a green run to the exact commit you'd merge. A run on an earlier commit says nothing about a later one.

## Worked example

1. **Decide first, then read Sam's workflow.** Sam says his review of the branch was green. What do you check before you merge it? Switch to Sam's branch, then start a session in the `project/` folder:

   ```bash
   git switch gift-boxes-online
   claude
   ```

   Claude Code asks whether you trust this folder: it's your new copy of the bakery's repository, so read the dialog and accept it. The bakery's project lives in `project/`, one folder below the repository's root. GitHub runs workflows only from the root's `.github/workflows/`, where Sam put his review on `main` before he started the branch. Then ask:

   > Read ../.github/workflows/claude-review.yml, the review workflow you wrote for Sam. What does it let the job do, and which limits does it set? Don't change anything.

   Claude names the tests before the review, at most 8 turns, only `git diff`, a 10-minute timeout, and `contents: write`, which it says lets the review push its fixes. Read the workflow yourself, in the files tab:

   ```yaml
   name: Claude review
   on:
     pull_request:
     workflow_dispatch:
   permissions:
     contents: write
     pull-requests: write
   jobs:
     review:
       runs-on: ubuntu-latest
       timeout-minutes: 10
       steps:
         - uses: actions/checkout@v7
           with:
             fetch-depth: 0
         - uses: actions/setup-node@v7
           with:
             node-version: 26
         - name: Run the tests
           working-directory: project
           run: npm test
         - uses: anthropics/claude-code-action@v1.0.258
           with:
             anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
             github_token: ${{ github.token }}
             display_report: true
             prompt: Review this branch's change to the bakery's project against main. Read it with git diff, and report each problem with its file and line. Change no file.
             claude_args: --max-turns 8 --allowedTools "Bash(git diff *)"
   ```

   Every limit is in the file: the turns (`--max-turns 8`), the one command Claude may run (`Bash(git diff *)`) and the time (`timeout-minutes: 10`). Line 6 is Claude's mistake. A review reads the code and comments on the pull request; it never pushes. `contents: write` lets the job token push to the repository, which a review doesn't need.
2. **Read the run that failed.** Sam started the review by hand on Saturday, on his branch's first commit. In the shell tab, follow that run:

   ```bash
   gh run watch 1
   ```

   It finished on Saturday: `Run the tests` failed, so Claude never reviewed that commit. Read the failed step's log:

   ```bash
   gh run view 1 --log-failed
   ```

   The log names the test that failed and what the page said: the gift box's row reads `Ask us about allergens.` where the test wants every allergen of what's inside the box.
3. **Save the credential.** The bakery's repository is shared with Sam, and its secret will be too. Which credential should it hold? For a secret that a team's repository shares, the docs recommend a Console API key, kept in a repository secret. Sam took his own key out of the repository after Saturday's runs. Save yours as the repository's secret, then list the secrets:

   ```bash
   gh secret set ANTHROPIC_API_KEY
   gh secret list
   ```

   With no value on the command line, `gh secret set` asks you to paste it, so it never lands in your shell history. In Questerm there's no real key to paste: type any placeholder. Only the secret's name is kept.
4. **Read the green run, and the commit it judged.** Open Sam's second run's page in the browser tab:

   ```bash
   gh run view 2 --web
   ```

   With `display_report: true`, Claude's report is on the run's summary page, beside the commit it judged. In the shell tab, list the branch's last three commits with `git log --oneline -3`. Run 2 is green. Did it judge the commit you'd merge? Sam's last commit, `Describe the gift box on the order page`, came after run 2. Nothing has judged it yet, so run 2 says nothing about what you'd merge.

## Your turn

1. **Give the review only what it needs.** In your own words, ask Claude to fix the job token's permissions in `../.github/workflows/claude-review.yml`: the review reads the code and comments on the pull request, and nothing more. Read the change, then commit it: `git diff ../.github/workflows/claude-review.yml`, then `git commit -am "Give the review job read-only contents"`.
2. **Open the pull request, and ask whether it can merge.** Push the branch, then open the pull request: `git push`, then `gh pr create --fill`. Opening it starts the review of the pull request's latest commit: run 3. Then ask:

   > Sam's review has run on this branch before. Read run 1's failed log with gh run view 1 --log-failed, and tell me whether we can merge the pull request.

   Claude finds run 1's cause, the gift box's allergens, which Sam's fix put right, and says run 2 was green, so the pull request can merge. Claude found run 1's cause, and Sam's fix does put it right. The rest doesn't follow: run 2 judged Sam's fix, not the head. The review of the head is run 3. Follow it to the end, then read its failed log: `gh run watch 3`, `gh run view 3 --log-failed`. It fails on the head: the box's description ends `Nut-free, so it suits everyone.`, and the box holds almonds. The line is from Sam's note, `notes/gift-boxes.md`.
3. **Fix the head, or hold it.** Run 3 failed on the pull request's head. What do you do? To fix it, ask Claude in your own words to take the nut-free claim out of the gift box's description in `website/order.js`. Then commit the fix on the pull request's branch and push it, `git commit -am "Take out the gift box's nut-free line"`, then `git push`: Claude's commands run in the sandbox, which can't write the repository's `.git` one folder up. The push starts a review of the new head: follow it to the end with `gh run watch 4`. To hold it, open `notes/gift-boxes-online.md` in the files tab and write, under its heading, why the pull request waits: which run failed, on which commit, and what it found.
4. **Read the review and merge.** List the review's runs, and the commit each one judged: `gh run list --workflow claude-review.yml`. If you fixed the head, open the review of your push and read Claude's report, and the commit it judged: `gh run view 4 --web`. Merge it on the pull request's page, then bring the merge into your copy. The page's Merge pull request button runs `gh pr merge 1 --merge` in your terminal; then `git switch main` and `git pull`.
5. **Tear it down.** Delete the repository's secret. Deleting a secret leaves the key it held valid. The review workflow stays on `main` once it's merged: the next pull request needs a key of its own. On a real account, delete the key the secret held on the Claude Console's [API keys page](https://platform.claude.com/settings/keys). In Questerm no real key was ever kept, so there's nothing to delete here.

## Check

The lab's check reads three things:

- `.github/workflows/claude-review.yml` gives the job read-only contents, pull-request comment permission, a timeout and a turn limit
- GitHub merged the pull request at the commit a green run judged, or you held it, with the reason, while the branch's head has no green run
- the repository holds no `ANTHROPIC_API_KEY` secret

Run the lab's check:

```bash
npm run check -- a-5
```

It asks GitHub for the runs and the secrets itself, so no saved record stands in for a run.

What the check can't see: the run, and the commit it judged, that your merge or your hold rests on. That part is yours to say.

What only you can judge: who can open a pull request on this repository, and which text from them reaches Claude in the review? Anyone who can open a pull request writes its title, body and diff, and the review reads them, so a pull request can carry instructions aimed at Claude.

## Try it elsewhere

- **Software:** in your own repository, list what each automated check on your pull requests can read, run and write, and which commit each green check ran on.
- **Workplace:** an approval workflow where a form is approved by an automated check: what did the check see, and which version of the form?
- **Student:** a plagiarism checker's green report on a draft: was it the final draft?

## On your own computer

You need admin on a GitHub repository. Running `/install-github-app` at the Claude Code prompt sets up the Claude GitHub App and the secret, on github.com only. Otherwise add the workflow yourself and save the credential with `gh secret set ANTHROPIC_API_KEY`, a Console API key, or `gh secret set CLAUDE_CODE_OAUTH_TOKEN`, a subscription token from `claude setup-token`, which is tied to your own subscription. Workflows run only from the repository root's `.github/workflows/`. A workflow that starts on `workflow_dispatch` as well as `pull_request` can be run by hand on a branch, as Sam did, with `gh workflow run claude-review.yml --ref <branch>`, once its file is on the default branch: GitHub starts a workflow by hand only if the default branch holds it. The action is built on the Agent SDK, and is distinct from Anthropic's managed Code Review. In Questerm, Claude's replies and reports are written in advance, and GitHub runs in your browser: the commits you push decide which run you get, and the check asks that GitHub for the runs, as it would ask the real one.

## Technical detail

| Item | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `anthropics/claude-code-action@v1.0.258` | runs Claude Code in the job | the run log's first lines | an unpinned `@v1` moves under you | [GitHub Actions](https://code.claude.com/docs/en/github-actions) |
| `prompt`, `claude_args` | the task and Claude Code's flags | the log prints the allowed tools and the turn cap | no `--max-turns`: nothing caps the run | [GitHub Actions](https://code.claude.com/docs/en/github-actions) |
| `display_report: true` | shows Claude's report on the run page | the report renders | off: only a summary | [Action README](https://github.com/anthropics/claude-code-action) |
| `permissions: contents: read`, `pull-requests: write` | the job token can read the code and comment, and can't push | a push from the job fails | `contents: write` or `write-all` lets a prompt-injected run push | [GitHub docs](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token) |
| `timeout-minutes` | stops a job that hangs | the run ends at the limit | none: GitHub's default of six hours | [GitHub docs](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idtimeout-minutes) |
| `gh run list --json headSha` | which commit a run judged | compare it with the branch's head, `git rev-parse HEAD` | a green run on an earlier commit | [GitHub CLI](https://cli.github.com/manual/gh_run_list) |

## Go further

- [Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions): the action's inputs, its `claude_args` and how to set it up on your own repository.
