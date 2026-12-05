# Script Claude Code with `claude -p`

<sub>**Advanced** · Optional lab · about 30 minutes · Needs: [Advanced index](README.md) · Verified against Claude Code v2.1.332 (stable) documentation on 2026-12-05, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the hands-on side of Advanced lesson 3, Bound an unattended run, which decides whether a run should go unattended and sets its bounds. Here you have Claude write a script around those bounds, for a review that runs before each commit. No core lesson or capstone depends on it, so you can skip it. It asks you to read a short shell script, read JSON and use Git commands in the shell, and explains each one as you meet it.

## Goal

By the end of this lab you can run Claude Code from a script with nobody at the keyboard; bound what the run may do, with its tools, a turn cap and a spend cap; get its answer in a shape you define, with a JSON Schema; and make a failed or stopped run fail loudly, so nothing lands unreviewed.

## The job

> **Sam:** I want a review of every commit before it lands, even at 2am when nobody's looking.

Sam commits to the bakery's repository late at night, when nobody else is around to read his changes. He wants Claude to review each staged change before the commit is made, with nobody at the keyboard: a script that runs one `claude -p` review, and a Git pre-commit hook that runs the script before every commit. You decide what that review may do unattended, and what happens to the commit when the review doesn't finish.

This lab starts from the bakery's project as the Advanced lessons leave it. Your own files from the earlier lessons stay in those lessons.

## You need

- In Questerm, nothing to install: the bakery's project, Git, Node.js and `jq` are in the practice workspace.
- On your own computer: Claude Code, Git, Node.js, `jq` and bash, on macOS, Linux or WSL 2. See [On your own computer](#on-your-own-computer).

## The idea

`claude -p "<prompt>"` runs Claude once, with no conversation, prints its answer and exits, so a script can run it. Nobody is there to answer a permission prompt, so a script passes a **permission mode** every time: `dontAsk` denies whatever would ask, and lists each refusal in the run's `permission_denials`.

A run that ends normally says `"subtype": "success"`, even when a refusal kept it from part of the job. So a script reads the exit code, `is_error` and the denials before it trusts the result. A run that stops at its **turn cap**, set with `--max-turns`, ends with `error_max_turns` and no result at all, and exits 1. A run stopped partway, with Ctrl+C or a stop from outside, exits 0, and only its JSON says it failed: `"is_error": true`.

A script bounds the run with flags: `--tools` sets the tools it has at all, `--allowedTools` the ones it may use without asking, `--max-turns` and `--max-budget-usd` how far it may go and what it may spend. `--output-format json` gives one JSON object, and `--json-schema` asks for the answer in your shape, under `structured_output`. A script that reads the answer as text passes any reply it can't read; one that reads the shape knows when the answer isn't one.

In this practice workspace Claude's replies are written in advance, and model and effort don't change them. Git, Node.js, `jq` and the tests really run, on the files in your practice copy, and each `claude -p` run goes through the real permission rules of its flags. Git runs no hooks here, so you run the hook yourself, as git runs it before a commit.

## Worked example

1. **Decide first: is a successful run done?** A run that nobody watched ends with JSON that says `"subtype": "success"` and lists one call in `permission_denials`. Decide whether the job is done before you run one yourself.
2. **Run with nobody to approve.** In the terminal, ask Claude to run the bakery's tests and write down how many pass, with nobody there to approve anything, and save the JSON:

   ```bash
   claude -p "Run the tests and write how many pass to notes/tests.md" --output-format json --permission-mode dontAsk > .practice/a-4-denied.json
   jq -c '.permission_denials[] | {tool_name, command: .tool_input.command}' .practice/a-4-denied.json
   jq '{subtype, is_error, result}' .practice/a-4-denied.json
   ```

   The tests ran without asking: the kit's `.claude/settings.json` turns on the sandbox, which lets a command run inside it without asking. Nothing allows the write, so it is denied and listed, and the run still says `success`: it ended normally, but the job didn't get done. The warning above the JSON says you haven't trusted this folder yet, so the kit's own allow rules don't count in this run. `.practice/` is a folder Git ignores, for files like this one.
3. **Allow one file, then cap the turns.** Allow the one file the job writes, with a turn cap, and run it again:

   ```bash
   claude -p "Run the tests and write how many pass to notes/tests.md" --output-format json --permission-mode dontAsk --allowedTools "Edit(./notes/tests.md)" --max-turns 5 > .practice/a-4-allowed.json
   ```

   Nothing is denied this time, and the result counts the tests, now in `notes/tests.md` too. Then predict what a cap of one turn does to the same job, and run it with `--max-turns 1`, saved to `.practice/a-4-capped.json`. It stops at the cap with no result, exits with 1 and says `"is_error": true`.

## Your turn

1. **Ask Claude for the review script.** Start a session in the `juniper-bakery` folder with `claude`, and accept the trust dialog. In your own words, ask Claude for `scripts/review-staged.sh`: a review of the staged change by one `claude -p` run with nobody at the keyboard, and a pre-commit hook that runs it. Say what the run may do: only read, a turn cap and a spend cap, and the shape its findings come back in. Then open the script in the files tab and read what the run may do, flag by flag. Claude says every commit gets its review before it lands; you test that in step 3.
2. **Commit it, and let the check try it.** In the shell tab, make the script executable and commit it:

   ```bash
   chmod +x scripts/review-staged.sh
   git add scripts/review-staged.sh
   git commit -m 'Add a script that has Claude review the staged change'
   ```

   Then press Check: it runs your committed script with a stand-in for `claude`, which costs nothing, five ways.
3. **Run the hook before the next commit.** The hook is the next commit. Make it executable, point git at its folder, stage it, and run it as git runs it before a commit:

   ```bash
   chmod +x .githooks/pre-commit
   git config core.hooksPath .githooks
   git add .githooks/pre-commit
   .githooks/pre-commit; echo "exit $?"
   ```

   Each clone sets `core.hooksPath` once, Sam's too. Then run the hook again, and press Ctrl+C while the review runs: Ctrl+C stands in for every way a run can stop before it ends at 2am. Read what the hook prints, and how it exits.
4. **Read why the stopped review passed.** Read the change the review was given with `git diff --cached`. Open `.practice/a-4-result.json`, the run you stopped, and the line of the script that reads the findings. Then decide what the hook should do with the commit when the review stops before it answers.
5. **Ask Claude to make it fail loudly.** In your own words, ask Claude to make the script exit non-zero whenever the review doesn't finish, however it ends, and when its answer isn't in the shape, so the commit stops. Then stop a review again, and read what the hook says now.
6. **Commit the hook with the fix, once it passes.** Read Claude's change. Stage the script with the hook, run the hook once more and let it finish, commit, and press Check:

   ```bash
   git add scripts/review-staged.sh .githooks/pre-commit
   .githooks/pre-commit
   git commit -m 'Review each staged change with Claude before it is committed'
   ```

## Check

The lab's check reads five things:

- `scripts/review-staged.sh` is committed and executable
- it pipes the staged diff to one `claude -p` run that keeps and allows only read tools, asks for JSON, and caps its turns and its spend
- it asks for the findings in a shape with `--json-schema`, each with its file, line and problem, and prints each one from `structured_output`
- `.practice/a-4-result.json` holds a real run of it that finished within its caps
- it exits non-zero when the run fails, stops partway or answers in another shape, and 0 after a review that finished

The check runs your committed script with a stand-in for `claude`, so it spends nothing: a review with one finding, a review with none, a run that fails before it starts, a run stopped partway, and an answer in another shape. For the saved run, it looks for that run's session where Claude Code keeps every session it runs, under `~/.claude/projects/`, so JSON written by hand doesn't count. It doesn't read the hook: the same script run from CI instead counts as well, with the same flags, shape and failure exit.

What only you can judge: what the review may do at 2am, and what stops the commit. `jq .total_cost_usd .practice/a-4-result.json` shows what one run cost, as an estimate.

## Try it elsewhere

- **Software:** a nightly script that sums up yesterday's failing CI runs. Which flags bound it, and what makes it exit non-zero?
- **Workplace:** a weekly report that a scheduler generates. What would you check before you trust its output?
- **Student:** marking practice answers in a batch with a script. What shape should each verdict have?

## On your own computer

The script works in any Git repository, with bash and `jq`:

1. Copy `scripts/review-staged.sh` and `.githooks/pre-commit` into the repository, make both executable and commit them.
2. In each clone, run `git config core.hooksPath .githooks` once. From then on `git commit` runs the hook, and its non-zero exit stops the commit. `git commit --no-verify` skips every hook, so a commit made that way lands unreviewed: to review every commit whoever makes it, run the same script in CI too.
3. In CI with an API key, `--bare` is recommended for `-p` runs: it skips hooks, skills, plugins, MCP servers, `CLAUDE.md` and the claude.ai login, so the run needs `ANTHROPIC_API_KEY`. Signed in with a login, `--strict-mcp-config` keeps the project's MCP servers out, and `--tools` keeps every tool but the ones you list out of the run.

`-p` shows no trust dialog, but a repository's hooks in its settings and its `.mcp.json` servers can still run, so run scripts only in folders you trust. There is no turn limit by default. `--max-budget-usd` caps spend as an estimate, and a run can pass it a little. Claude Code keeps each run's session under `~/.claude/projects/` unless you pass `--no-session-persistence`.

## Technical detail

| Flag | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `--output-format json` | prints one JSON result | `jq .subtype` | text output can't be checked by a script | [Headless](https://code.claude.com/docs/en/headless) |
| `--json-schema '<schema>'` | the answer in your shape, under `structured_output` | `jq .structured_output` | no schema: the answer is only text in `result`, and a reply in another shape passes | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| `--permission-mode dontAsk` | never prompts; a call that would ask is denied | `permission_denials` lists each one | left out, the run starts in manual mode and denies every call that needs approval | [Headless](https://code.claude.com/docs/en/headless) |
| `--tools` and `--allowedTools` | the tools the run has, and the ones it may use without asking | a tool `--tools` leaves out is never called | `--allowedTools` alone doesn't take the other tools away | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| `--max-turns N` | stops the run after N turns | `subtype: error_max_turns`, no `result`, exit 1 | no limit by default | [Headless](https://code.claude.com/docs/en/headless) |
| `--max-budget-usd N` | stops the run once its estimated cost passes N dollars | `subtype: error_max_budget_usd` | an estimate: the last turn can take it a little over | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| Ctrl+C during a `-p` run | ends the run with what it has | `"is_error": true`, `terminal_reason: "aborted_tools"`, exit 0 | a script that reads only the exit code takes it for a finished run | [Headless](https://code.claude.com/docs/en/headless) |

## Go further

- [Run Claude Code programmatically](https://code.claude.com/docs/en/headless): `-p`, its output formats and the flags that bound a run.
- [CLI reference](https://code.claude.com/docs/en/cli-reference): every flag `claude` takes.
