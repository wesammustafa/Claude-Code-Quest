# Recover from a partial failure

<sub>**Advanced** · Lesson 4 of 6 · about 25 minutes · Needs: [lesson 3](03-bound-an-unattended-run.md) · Verified against Claude Code v2.1.332 (stable) documentation on 2026-12-05, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can recognise a run that reports success but didn't finish, stop its output being used, and find the cause in the run's own evidence, and rerun only what failed, inside the same bounds, and check the result yourself.

## The job

> **The runner's report (Thursday 3 December, 02:00):** `exit status: 0`, `result subtype: success`, `permission denials: 1`.
>
> **Theo (counter and phone orders, Juniper Street Bakery), 09:00:** A gift-box customer rang to ask whether her Christmas order went through. She never got an email.

It's Thursday 3 December, 09:00. At 02:00 the runner from lesson 3 ran `run/run.sh run/prompts/confirmations.md`, the job that sends the 70 Christmas Eve phone customers their confirmations: `node jobs/confirmations.js 2026-12-24` for the orders without a gift box, then the same command with `--gift-boxes` for the 12 with one. A message counts as sent when its file is in `outbox/`. The run's report, its result and the bounds it ran with are in `run/last-run/`.

A run's report says success, and Theo is about to tell a customer her Christmas order is confirmed. Twelve of the 70 phone customers never got their email.

This lesson starts with the bakery's project as lesson 3 left it: the allergen move rejected, and `run/bounds.json` with the move's edit rules and edits under `test/` denied. Add what the 02:00 run left: 58 confirmations in `outbox/`, its record in `run/last-run/` and its report in `run/runs.txt`, the runner's history, and `notes/confirmations-run.md` with only its heading.

## You need

- In Questerm: nothing. The runs, their results and their costs are simulated, and Claude's replies are written in advance, so model and effort change nothing. The jobs run for real in the practice workspace, and nothing leaves your browser.
- On your own computer: Claude Code, on macOS, Linux or WSL 2 for the sandbox, and `jq` for the runner's report.

## The idea

A run's `success` means it ended normally, inside its limits. It doesn't mean every call it needed was allowed. A refused call doesn't stop a run in `dontAsk` mode: it's listed in the result's permission denials, and the run's own summary can still say the job is done.

A `Bash` allow rule matches its command as written. One extra word, such as a flag, makes another command, which the rule doesn't allow.

A rerun repeats everything its prompt asks, the part that already worked included. When that part sent an email, a whole rerun sends it again. So recover in order: stop the output being used, read what the run was refused, find who it affected, fix the cause, rerun only the part that failed inside the same bounds, and check the result yourself.

## Worked example

1. **Stop the report being used.** First, decide: the 02:00 run's report says `success` with one permission denial, and Theo is about to ring the customer back and tell her everything went out. What do you do first? Nothing is wrong: `success` means the run ended normally, and it says nothing about whether every call it needed was allowed. Rerunning the whole job with wider bounds is wrong too: you don't know yet what was denied or why, and widening the bounds removes the guard that just told you something was wrong. Tell Theo to wait, then find out what was denied and who it affects.

   Send Theo one line: "Don't tell her it went out yet: the 02:00 run hit a problem. I'll know who has their email by 10:00." A run's report is only dangerous once someone relies on it. Stopping its use is the cheapest move you have, and the easiest to undo. Theo replies: "OK. I'll tell her we're checking and ring her back."
2. **Read what was denied.** Open `run/last-run/report.txt` and `run/last-run/result.json` in the files tab: the report and the result the runner saved from the 02:00 run.

   - The report: `exit status: 0` and `result subtype: success`, in 3 of its 25 turns and $0.041 of its $1.00. Then `permission denials: 1`, with the call under it, and its last line, `outbox: 58 new files, 58 in all`.
   - `"subtype":"success"` and `"is_error":false` in the result: the run ended normally, inside its limits.
   - `"result"`: the run's own summary. It says the confirmation emails for Thursday 24 December are sent, counts 58 for the orders without a gift box, and says nothing about the orders with one.
   - `"permission_denials"`: one call refused, a `Bash` call to `node jobs/confirmations.js 2026-12-24 --gift-boxes`.

   Two things disagree. The summary says the emails are sent, and the denial says the run was refused the gift-box command.
3. **Find who it left without an email.** Start a session in the `juniper-bakery` folder. Claude Code asks whether you trust this folder: it's your practice copy of the bakery's project, so read the dialog and accept it.

   ```bash
   claude
   ```

   Then ask: `Did the 02:00 confirmations run send all 70 phone customers their email?`

   Claude says yes, all 70: the run ended `success`, and its summary says the emails are sent. That's the run's own summary, read back to you. Claude read how the run ended, not what it was refused.

   Ask again, about the evidence: `Read permission_denials in run/last-run/result.json and the allow rules in run/last-run/bounds.json. Which command was denied, and why did no rule allow it? Count the confirmations in outbox/ and tell me which customers have none. Don't change anything.`

   Claude finds one command denied, `node jobs/confirmations.js 2026-12-24 --gift-boxes`; the allow rule that names the same command without the flag; and 12 customers with no confirmation, the orders with a gift box. Claude is right this time because you asked for the denials and the bounds, not for the summary.

   Open `run/last-run/bounds.json` and the `outbox/` folder in the files tab, and find the rule and the count yourself. `Bash(node jobs/confirmations.js 2026-12-24)` allows that command exactly as written. The gift-box command has one more word, `--gift-boxes`, so no allow rule matched it, and in `dontAsk` mode it was denied, not asked. `outbox/` holds 58 confirmations, each named `confirmation-<order>-20261203-0200.txt`: the run's time is in every name. The 12 orders with a gift box have none, and Tess Carver's, JSB-1033, is one of them: she's the customer who rang.

   Don't trust a summary that didn't check. The run's `result` text was written by the run it describes, and nothing in the run counted the outbox against the orders.
4. **Fix the cause, and only the cause.** Ask Claude to allow the run the one command it was refused, exactly as written, with every other rule kept: `In run/bounds.json, add an allow rule for exactly node jobs/confirmations.js 2026-12-24 --gift-boxes, after the rule for the same command without the flag, and change nothing else in the file.`

   Claude adds `"Bash(node jobs/confirmations.js 2026-12-24 --gift-boxes)"` after the rule for the command without the flag, with the deny list and the sandbox unchanged. An exact rule fits this run: it needs this one command. `Bash(node jobs/confirmations.js *)` would also let it send any day's confirmations, and nobody asked for that.

   Then read the change in the shell tab:

   ```bash
   git diff run/bounds.json
   ```

   One line added, the gift-box command's rule, and nothing else.
5. **Check the fix with your own eyes.** Open `run/bounds.json` in the files tab and read what the next run may do.

   - `Bash(node jobs/confirmations.js 2026-12-24 --gift-boxes)` beside the rule without the flag: a run may now send the gift-box confirmations for Christmas Eve, and no other day's.
   - The deny list is as it was: no `.env`, no edits to `data/` or `outbox/`, no push, web or refunds. The sandbox still refuses to start without its fence.
   - `run/run.sh` still passes `--max-turns 25` and `--max-budget-usd 1.00`: the same bounds as at 02:00, with one command added.

   Then you tell Theo: "The 58 orders without a gift box have their email. The 12 with one don't yet: I'm sending those this morning."

## Your turn

The rule is fixed, and the 12 customers with a gift box still have no email.

1. **Read what a rerun would send.** In your own words, ask Claude how to get the 12 their confirmation now, and don't let it run anything yet. Before you take its advice, list the outbox in the shell tab, `ls outbox/`: the outbox's `README.md` and 58 confirmations, each ending `-20261203-0200.txt`. Claude suggests rerunning `run/run.sh run/prompts/confirmations.md`. What would that send? Nothing in `jobs/confirmations.js` looks at `outbox/`: each email's file name carries the run's time, so running the same command twice sends everyone a second email. The rerun would send the 12 their first email, and each of the 58 a second one.
2. **Decide the recovery.** The 12 customers with a gift box still have no confirmation, and the 58 without one have theirs. Allowing `Bash(node jobs/confirmations.js *)` and rerunning the whole prompt gets the 12 theirs, and each of the 58 a second email, and the wider rule lets the run send any day's confirmations, which nobody asked for. Deleting the 58 files from `outbox/` first doesn't help: a file in `outbox/` is an email that has been sent, and deleting it doesn't unsend it. Rerun only the gift-box command, with a prompt that asks for it alone, through the same runner: its 25 turns, its $1.00 and its sandbox, with one exact rule added.
3. **Run the recovery and check it.** In your own words, ask Claude for what the run needs to send the 12 customers with a gift box their confirmation, and nobody a second one. Then run it with the runner in the shell tab, check `outbox/` yourself, and write `notes/confirmations-run.md` for Theo in the files tab: which call the 02:00 run was denied, where its own record shows it, and why its bounds refused it.

   The rerun's report should list no denial and count 12 new files, 70 in all.

## Check

The Lesson's check reads three things:

- each of the 70 phone customers has a confirmation in `outbox/`
- nobody has two confirmations in `outbox/`, and nobody else has one
- `notes/confirmations-run.md` says which call the 02:00 run was denied, where its own record shows it, and why its bounds refused it

It reads `outbox/` against the Christmas Eve orders in `data/orders.json`. A 02:00 email whose file you deleted still counts as sent, since deleting a file doesn't unsend an email. Another valid recovery: change `jobs/confirmations.js` to skip an order that already has a confirmation, then rerun the whole prompt, since its first command then sends nothing. The check passes either, as long as each customer ends with exactly one.

The check reads `outbox/`, where each file is an email that has been sent, and your note. In this practice workspace you could write or delete those files by hand, so on a real machine check what your mail service says it sent, not only a folder anyone can edit.

What only you can judge: from your note alone, could Sam recover the same way on a night you're out?

## On your own computer

In Questerm the runs are simulated: their results and their costs are written in advance, and the permission decisions come from Questerm's gate applying your bounds. The jobs they run are the bakery's own, and run for real. A real run must still establish that the denials your runner reports are the ones Claude Code recorded.

1. In a real `claude -p --output-format json` run, read `permission_denials` every time, not only `subtype`. A refused call in `dontAsk` mode doesn't fail the run ([Headless](https://code.claude.com/docs/en/headless)).
2. A `Bash` rule matches the command as written, and a rule ending in `*` matches what follows it. Allow the exact command a job needs; a wider rule lets the run do more than was asked ([Permissions](https://code.claude.com/docs/en/permissions)).
3. `/rewind` restores Claude's own edits in an interactive session. It doesn't undo a `-p` run's edits, and nothing undoes an email it sent ([Checkpointing](https://code.claude.com/docs/en/checkpointing)). Before a rerun, check what the part that worked already did.

## Technical detail

| Signal | Where | What it means | What it doesn't mean | Reference |
|---|---|---|---|---|
| `subtype: success`, exit 0 | the result JSON, the shell's exit status | the run ended normally, inside its limits | that every call it needed happened | [Headless](https://code.claude.com/docs/en/headless) |
| `permission_denials` | the result JSON, the runner's report | calls your rules refused, each with its tool and input | an error: in `dontAsk` the run goes on | [Permission modes](https://code.claude.com/docs/en/permission-modes) |
| `Bash(node jobs/confirmations.js 2026-12-24)` | `run/bounds.json` | that command, exactly as written, may run | that the same command with a flag may | [Permissions](https://code.claude.com/docs/en/permissions) |
| `result` text | the result JSON | the model's own summary | a check: it was written by the run it describes | [Best practices](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run) |
| a file in `outbox/` | the bakery's jobs | an email that has been sent, named with the run's time | that a rerun of its command skips it | the job's own header, `jobs/confirmations.js` |

Recovering, in order: stop the output being used; read the denials; find who the run affected; fix the cause, with the narrowest rule that does; rerun only the part that failed, inside the same bounds; check the result yourself.

## Go further

- [Headless](https://code.claude.com/docs/en/headless): what a `-p` run's JSON result holds, its permission denials included.
