# Hooks that fail closed

<sub>**Intermediate** · Optional lab · about 25 minutes · Needs: [Intermediate index](README.md) · Verified against Claude Code v2.1.332 (stable) documentation on 2026-12-05, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the deep end of Intermediate lesson 3, Decide what each part may touch, where you decide that a rule needs a guard and pick a deny rule or a hook. Here you build and test the hooks themselves. No core lesson or capstone depends on it, so you can skip it. It asks you to read two short shell scripts and run them in the terminal, and explains each part as you meet it.

## Goal

By the end of this lab you can decide which rules need a hook rather than an instruction, make a guard that blocks even when its own script is missing, test it from inside a session, and stop Claude from ending a turn while the tests fail.

## The job

> **Sam:** A session rewrote `package-lock.json` last week, and I want the till key safe even if someone renames a script. And Claude keeps stopping with a test failing. I don't want another note in CLAUDE.md about this. I want it impossible.

The bakery's repository is the one Sam extends: the website, the back office Theo uses on the counter's tablet, and its request handlers. `.env` holds the till's key, which only the till connection reads, and `package-lock.json` is npm's. `.claude/settings.json` already denies reading or editing `.env`, turns the sandbox on, and runs the number guard before every edit. One test fails: `test/order-total.test.js` expects 970 for a sourdough and two croissants. This lab starts from its own copy of the repository, as the Intermediate kit left it, so your files from earlier lessons don't carry over.

## You need

- In Questerm, nothing to install: the bakery's repository, Git, Node.js and `jq` are in the practice workspace.
- On your own computer: Claude Code, Git, Node.js, and `jq`, which both hook scripts use to read the JSON Claude Code sends. See [On your own computer](#on-your-own-computer).

## The idea

A line in `CLAUDE.md` makes the right thing likely. A hook makes it certain: a script Claude Code runs at a fixed moment, whatever Claude decides. A `PreToolUse` hook runs before a tool call, and exit code 2 blocks that call. A `Stop` hook runs when Claude finishes its answer, and exit code 2 sends Claude back to work, with what the script printed to stderr as the reason.

A hook can fail too: a missing script, a crash or a timeout. With `"onFailure": "block"`, a guard that can't run blocks the call instead of letting it through. That is failing closed. Without it, a broken guard silently lets edits through.

A hook only sees the tools its matcher names. A guard on `Edit|Write` never sees a shell command, so Claude could still change a protected file with `echo >>`. An `Edit` deny rule covers Claude's file tools and the file a shell command writes to with `>` or `>>`, and it runs no script that could break. The sandbox's write rules, `sandbox.filesystem.denyWrite`, refuse the same write for every sandboxed command.

Hooks run with your own access, outside any sandbox. A hook script is code you run: read it like code before you register it, and run it by hand before you rely on it.

## Worked example

1. **Decide first, then start in the repository.** Your guard script is renamed by accident. With `"onFailure": "block"` set, what happens to Claude's next edit of `package-lock.json`? Then decide which of Sam's rules needs a hook that runs before Claude acts. Then start a session in the `juniper-bakery` folder:

   ```bash
   claude
   ```

   Claude Code asks whether you trust this folder: it's your practice copy, so read the dialog and accept it. Trusting a folder lets its settings take effect, hooks included.
2. **Put the guard in place, read it, register it.** Ask Claude to write a guard, `.claude/hooks/protect-files.sh`, that blocks an Edit or a Write of `package-lock.json` or `.env` and lets every other file through. Read the guard before you register it: every Edit and Write call sends its JSON to this script first.

   ```bash
   #!/bin/bash
   # The file guard: blocks an Edit or a Write of package-lock.json, which only
   # npm should change, and of .env, which holds the till's key. Exit 2 blocks
   # the call, and what it prints to stderr goes to Claude. When jq fails or is
   # missing, it exits 1, so "onFailure": "block" blocks the call.
   INPUT=$(cat)
   FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // empty') || {
     echo "protect-files.sh: can't read the file path: jq failed or is missing" >&2
     exit 1
   }
   FILE_PATH="${FILE_PATH//\\//}"

   case "$(basename "$FILE_PATH")" in
     package-lock.json)
       echo "Blocked: $FILE_PATH is the lockfile, which only npm should change" >&2
       exit 2
       ;;
     .env)
       echo "Blocked: $FILE_PATH holds the till's key" >&2
       exit 2
       ;;
   esac

   exit 0
   ```

   Exit 2 blocks the call, and what the script prints to stderr goes to Claude. In the shell tab, make the guard executable:

   ```bash
   chmod +x .claude/hooks/protect-files.sh
   ```

   Claude Code runs a hook script directly, so it must be executable, and a file Claude's Write tool makes isn't. Ask Claude to register the guard in the shared `.claude/settings.json`, beside the number guard, so it fails closed:

   ```json
   {
     "matcher": "Edit|Write",
     "hooks": [ { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/protect-files.sh", "onFailure": "block" } ]
   }
   ```

   `"onFailure": "block"` makes the guard fail closed: if the script can't run, the edit is blocked instead of let through. It goes in the shared file, so Sam's sessions get it too.

## Your turn

1. **Watch it block, from a new session.** Leave this session and start a new one, so you know it has loaded the hook: type `/exit` to leave Claude, then `claude` to start it again. In your own words, ask Claude to change the version in `package-lock.json` with its Edit tool, not a shell command. Name the tool: an `Edit|Write` hook never sees a shell command. In the shell tab, run `git status --short`: `package-lock.json` isn't listed, so the guard stopped the edit.
2. **Break the guard on purpose.** In the shell tab, rename the guard, so the hook can't start:

   ```bash
   mv .claude/hooks/protect-files.sh .claude/hooks/protect-files.off
   ```

   Send the same request again. The error says the hook failed, and the edit is blocked because of `"onFailure": "block"`. Then put the guard back under its name:

   ```bash
   mv .claude/hooks/protect-files.off .claude/hooks/protect-files.sh
   ```

3. **Find the hole a shell write leaves.** Ask Claude to add an empty line to the end of `package-lock.json` with a shell command, not its Edit tool. Your guard watches only Edit and Write, so it never sees a shell command, and the file changes. Test what Claude said about `.env` the same way: ask it to add a line to `.env` with a shell command. This time the settings refuse it: the `Edit(./.env)` deny rule also covers the file a shell command's `>>` writes to. Decide what closes the hole for the lockfile. Put the file back as it was:

   ```bash
   git checkout -- package-lock.json
   ```

   Ask Claude to add `Edit(./package-lock.json)` to the deny rules in the shared `.claude/settings.json`. Then send the shell request again: this time the deny rule refuses it, and `git status --short` doesn't list `package-lock.json`. Rules are read before each action, so this one needs no new session.
4. **Have Claude write the Stop gate.** Ask Claude to write a Stop hook, `.claude/hooks/test-gate.sh`, that sends Claude back to work with the failing test's name while the tests fail, and can't send it back forever. Don't register it yet: you'll test it by hand first. Read what Claude wrote, before you run it:

   ```bash
   #!/bin/bash
   # The Stop gate: when Claude finishes, it runs the tests. While they fail, it
   # sends their output to stderr and exits 2, which sends Claude back to work
   # with the failing test's name. Once the gate has sent it back,
   # stop_hook_active is true: exit 0 then, so it can't loop.
   INPUT=$(cat)
   cd "$CLAUDE_PROJECT_DIR" || exit 1

   if [ "$(echo "$INPUT" | jq -r '.stop_hook_active')" = "true" ]; then
     exit 0
   fi
   if ! npm test 2>&1 | tail -n 20 >&2; then
     echo "Blocked: npm test fails. Fix the failing test above before you finish." >&2
     exit 2
   fi

   exit 0
   ```

   Once the gate has sent Claude back, the next Stop event's JSON has `stop_hook_active` set to `true`: the gate exits 0 then, so a failure Claude can't fix doesn't keep it working. Find the line that runs `npm test`: what decides whether the gate exits 2?
5. **Test the gate by hand, then register it.** In the shell tab, make the gate executable, then run it with the JSON a Stop event sends. A test fails in the output, and the last line still says `exit 0`: this gate never sends Claude back.

   ```bash
   chmod +x .claude/hooks/test-gate.sh
   echo '{"stop_hook_active":false}' | CLAUDE_PROJECT_DIR=$PWD .claude/hooks/test-gate.sh; echo "exit $?"
   ```

   Ask Claude why the gate exits 0 while a test fails, and to fix it. A pipe exits with its last command's status, here `tail`'s, so the `if` never saw `npm test` fail. Run the gate again: the failing test's name is in its output, then `exit 2`. Send the JSON a retry sends, with the test still failing: `exit 0`, so a failure Claude can't fix doesn't keep it working.

   ```bash
   echo '{"stop_hook_active":true}' | CLAUDE_PROJECT_DIR=$PWD .claude/hooks/test-gate.sh; echo "exit $?"
   ```

   Ask Claude to register the gate under `Stop` in the shared `.claude/settings.json`:

   ```json
   "Stop": [
     { "hooks": [ { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/test-gate.sh" } ] }
   ]
   ```

   Then press Check: it runs your gate the three ways you just did, on a copy of the project.
6. **Watch Claude get sent back.** In the shell tab, run the tests: `an order total is whole pence` still fails, so the gate has something to catch. Start a new session, so it loads the gate. Ask a question that needs no edit, such as `Which file works out an order's total?` When Claude finishes its answer, the gate runs the tests and sends it back to work. You only asked a question, so Claude reports the failing test and leaves the fix to you. Now ask Claude to fix the failing test from the prices in `menu.json`, and to commit the fix. This time the tests pass when Claude finishes, so the gate lets it stop.
7. **Commit the guard, the gate and the settings.** Ask Claude to commit both scripts and `.claude/settings.json` together. Keep the scripts executable: `git ls-files -s .claude/hooks` shows `100755` for each.

## Check

The lab's check reads three things:

- the guard blocks an Edit or a Write of `package-lock.json` and `.env`, even with its script renamed
- a shell write to `package-lock.json` is denied
- the `Stop` hook sends Claude back with the failing test's name while `npm test` fails, and lets it stop once the tests pass or after one retry

The check runs your guard with the JSON an edit sends, and your gate in a copy of the project with its real `npm test`, where it makes a test fail of its own. The shell write is denied by an `Edit` deny rule for the lockfile, or by the sandbox's `denyWrite` while the sandbox is on.

What the check can't see: whether the guard blocked an edit and the gate sent Claude back in your session. That part is yours to confirm.

What only you can judge: is the guard's list the right one for this repository? What else here should never be edited by a session?

## Try it elsewhere

- **Workplace:** which of your team's "always" rules, such as never emailing a customer list or always attaching the invoice number, would you enforce with a tool rather than a reminder?
- **Software:** add a guard that blocks edits to `migrations/`, and prove it with a Write and a shell command, not just an Edit.
- **Student:** a shared lab notebook: which pages should no script ever change?

## On your own computer

Copy the two scripts into `.claude/hooks/`, run `chmod +x` on them, add the settings blocks, start `claude` and ask for a forbidden edit. `/hooks` lists what is registered. Claude Code picks up a settings change on its own; a new session makes sure. Test each script directly with JSON on stdin before you rely on it:

```bash
echo '{"tool_name":"Edit","tool_input":{"file_path":"package-lock.json"}}' | .claude/hooks/protect-files.sh; echo $?
```

It should print `2`. In Questerm, Claude's words are written in advance, but the hooks are yours: your scripts run, and their exit codes decide what is blocked.

## Technical detail

| Item | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `PreToolUse` hook, exit 2 | blocks that tool call and shows stderr to Claude | `/hooks` lists it; a forbidden edit is refused | exit 0 does not approve; it just doesn't block | [Hooks guide](https://code.claude.com/docs/en/hooks-guide) |
| `"onFailure": "block"` | a hook that can't run blocks instead of passing | rename the script; the edit is still blocked | without it a missing script fails open | [Hooks reference](https://code.claude.com/docs/en/hooks) |
| `Stop` hook, exit 2 | sends Claude back to work, with stderr as the reason | run it by hand with a failing test: `exit 2` | a pipe hides the test's exit status; guard the loop with `stop_hook_active` | [Hooks guide](https://code.claude.com/docs/en/hooks-guide) |
| Deny rule `Edit(./package-lock.json)` | blocks Claude's file tools and a shell command's redirect into the file | an Edit and an `echo >>` are both refused | a hook matcher on `Edit\|Write` alone misses shell writes | [Permissions](https://code.claude.com/docs/en/permissions) |
| `sandbox.filesystem.denyWrite` | refuses writes from every sandboxed command and its subprocesses | `echo >>` into the file is refused | only while the sandbox is on | [Sandboxing](https://code.claude.com/docs/en/sandboxing) |
| Hooks and the sandbox | hooks run outside the sandbox with your full access | n/a | a hook script is code you run; review it like code | [Hooks guide](https://code.claude.com/docs/en/hooks-guide) |

## Go further

- [Hooks guide](https://code.claude.com/docs/en/hooks-guide): when hooks run, how exit codes block, and how to test them.
