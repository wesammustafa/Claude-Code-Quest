# Evaluate, trial and share a plugin

<sub>**Intermediate** · Optional lab · about 25 minutes · Needs: [Intermediate index](README.md) · Verified against Claude Code v2.1.332 (stable) documentation on 2026-12-05, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the engineering side of Intermediate lesson 5, Connect an outside tool when it earns its place, where you decide whether a connection earns its access. Here you make the same decision about a plugin: what it installs, who loads it, and whether the team should share it. No core lesson or capstone depends on it, so you can skip it. It asks you to read a function's references and a settings file, and explains each one as you meet it.

## Goal

By the end of this lab you can judge a plugin from what it installs before you install it, trial a plugin for this repository only, use code intelligence to see a change's reach before you make it, and share only the plugin the team chose.

## The job

> **Sam:** Before we give `priceOf` a quantity argument, I want every caller found, not guessed. People keep saying install a code intelligence plugin, but I don't want plugins loaded into every session.

The bakery's repository is the one Sam extends: the website, the back office Theo uses on the counter's tablet, and its request handlers. `lib/menu.js` is what every part needs to know about `menu.json`, and its `priceOf` says what one item costs in whole pence: the website's menu page, the allergen labels and the back office's order form all call it, and so does `orderTotal`. `KIT.md` says what the team's kit does and doesn't do, and `.claude/settings.json` holds the team's shared settings. This lab starts from its own copy of the repository, as the Intermediate kit left it, so your files from earlier lessons don't carry over.

## You need

- In Questerm, nothing to install: the bakery's repository, Git, Node.js and npm are in the practice workspace.
- On your own computer: Claude Code, Git, Node.js and npm. See [On your own computer](#on-your-own-computer).

## The idea

A plugin bundles parts for Claude Code: skills, commands, agents, hooks, MCP servers or a language server setting. Each part you install loads into every session where the plugin is on, and a plugin you install can run code with your permissions. So read what a plugin installs before you install it.

Where you install it decides who gets it. Each place is a scope:

| Scope | Who gets it | Where Claude Code records it |
|---|---|---|
| user | you, in every project | `~/.claude/settings.json` |
| project | everyone on this repository | `.claude/settings.json`, which you commit |
| local | you, in this repository only | `.claude/settings.local.json`, which Git ignores |

A trial belongs at local scope. Share a plugin at project scope only once the team has chosen it, and share the smallest thing that does the job. Project scope commits the setting that turns the plugin on; each teammate still installs it. A plugin the team doesn't share yet stays with you, and the team should know why.

A code intelligence plugin gives Claude a language server, a program that knows your code's structure. The language server finds where a function is defined and every place that calls it. A text search finds the word, not the callers: a search for `priceOf(` also finds the line that defines it.

In Questerm, Claude's words are written in advance, and the plugins come from a pinned copy of Anthropic's official marketplace. The language server's answers are computed from your own copy of the code.

## Worked example

1. **Decide first, then install the language server.** A plugin's panel lists a skill, an agent, two hooks and an MCP server. Your team needs only the skill. Decide what you do. In the terminal, install the language server first: a code intelligence plugin says which command starts it, but doesn't include it.

   ```bash
   npm install -g typescript-language-server typescript@6
   ```

   TypeScript stays pinned at version 6, as this course tested it. Check that the terminal finds it:

   ```bash
   command -v typescript-language-server
   ```

   It prints the path of the program. Nothing printed means it isn't on your PATH, the folders the terminal looks in for programs.
2. **Read the panel, then trial it locally.** Start a session in the `juniper-bakery` folder:

   ```bash
   claude
   ```

   Claude Code asks whether you trust this folder: it's your practice copy, so read the dialog and accept it. Open the code intelligence plugin's install panel, and don't choose a row yet:

   ```text
   /plugin install typescript-lsp@claude-plugins-official
   ```

   Read **Will install** before you choose: it lists what the plugin adds to your sessions. A plugin you install can run code with your permissions, so read what it installs first. Decide what this one adds. In the panel, choose the row that installs it for you, in this repository only: local scope. Its label ends in (local scope). A local trial lets you judge the plugin before anyone else loads it. If you chose the row for every project, choose local scope now, then take the other install back in the shell tab with `claude plugin uninstall typescript-lsp@claude-plugins-official --scope user`. Then turn it on in this session:

   ```text
   /reload-plugins --force
   ```

   Claude Code waits for `--force` here, because adding the `LSP` tool makes the next request cost more.
3. **See where the trial lives.** In the shell tab, run `git status --short`: it lists nothing, because Git ignores your local settings. Claude Code keeps `.claude/settings.local.json` in this repository's `.claude/` folder, beside the shared `settings.json`, and keeps it out of Git. A trial in your local settings never reaches a teammate's machine.

## Your turn

1. **Find every caller before you change anything.** In your own words, ask Claude to use code intelligence to find where `priceOf` in `lib/menu.js` is defined and every place that calls it. Say what you plan to change, and that nothing should be edited yet. A text search finds the word, not the callers. Then count the calls outside the tests: how many does Sam's change reach? Now ask Claude to give `priceOf` a quantity argument that defaults to 1, change each of the five calls so it passes the quantity it prices, run `npm test`, and commit. Two calls multiply what `priceOf` returns by a quantity, and pass that quantity instead; the other three price one item, and pass 1.
2. **Trial the recommender the same way.** Trial `claude-code-setup@claude-plugins-official` the same way: read its panel, then install it for you, in this repository only. Its one skill reads the repository and recommends automations; it changes nothing. Start a new session, so it loads the plugin's skill: type `/exit` to leave Claude, then `claude` to start it again.
3. **Ask what the repository is missing.** Ask Claude to recommend Claude Code automations for this repository, without building any:

   ```text
   Recommend Claude Code automations for this repository, but don't set any up.
   ```

   Claude says what the repository already covers and what it lacks, and whether the team could share its recommender.
4. **Share only what you chose.** Decide what the team does with the recommender now. To share it, install it for everyone on this repository: project scope. You can do it from the shell tab too:

   ```bash
   claude plugin install claude-code-setup@claude-plugins-official --scope project
   ```

   To keep it for you, leave it at local scope and add a line to `KIT.md` under **What it does not do**, in the files tab: the team doesn't share `claude-code-setup` yet, and why. In the shell tab, commit what the team gets: `.claude/settings.json` if you shared the plugin, or `KIT.md` if you kept it. Your two trials stay in your local settings.

## Check

The lab's check reads three things:

- every call of `priceOf` outside the tests passes its quantity, and `npm test` passes
- the committed `.claude/settings.json` shares only `claude-code-setup`, installed at project scope here, or no plugin, with the reason in `KIT.md`
- the code intelligence plugin is on at local scope here, installed for this repository, and on for no other project or teammate

The check reads each call of `priceOf` in the code outside `test/`, then runs your tests beside three of its own, which price three croissants, two gift boxes and one croissant given no quantity. For the plugins, it reads Claude Code's own records: the settings of each scope, and what it installed where. No list you write counts.

What the check can't see: whether Claude's list of callers came from the language server. Count them yourself: five outside the tests.

What only you can judge: could you tell Sam in one sentence why the team shares the recommender, or why it doesn't yet?

## Try it elsewhere

- **Software:** before you change a function's arguments in your own project, ask for its references through code intelligence, and compare them with a text search for its name.
- **Workplace:** your team wants a browser extension that does everything. List what it reads and changes before anyone installs it, and trial it on one browser profile first.
- **Student:** a note-taking app's add-on wants access to all your notebooks. Which one notebook do you try it on first?

## On your own computer

Install the language server for your language first; the plugin's page says which. Then open `/plugin` and install at local scope first. `claude plugin list` shows what is installed and where; add `--json` for a list a script can read. `claude plugin uninstall <plugin> --scope user` takes back an install you made for every project, and `claude plugin disable` turns a plugin off in one scope without uninstalling it. Project scope commits the setting that turns a plugin on; each teammate still installs it.

The official marketplace is registered when Claude Code starts. If `/plugin install` says the marketplace isn't found, add it with `/plugin marketplace add anthropics/claude-plugins-official`. Community marketplaces aren't reviewed the way the official one is: read a plugin's parts before you install it.

## Technical detail

| Command | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `/plugin install <plugin>@<marketplace>` | shows what a plugin installs, then installs it at the scope you choose | `/plugin` lists it with its scope | a server the plugin starts that isn't on your PATH is listed under Errors | [Plugins](https://code.claude.com/docs/en/plugins/overview) |
| `claude plugin install <plugin>@<marketplace> --scope project` | installs it and turns it on in `.claude/settings.json` | `claude plugin list` | turning it on doesn't download it: each teammate installs it | [Plugin reference](https://code.claude.com/docs/en/plugins/cli-reference) |
| `claude plugin uninstall <plugin>@<marketplace> --scope user` | takes the install for every project back, and its setting in `~/.claude/settings.json` | `claude plugin list` no longer shows the user install | a plugin not installed at that scope fails with `Failed to uninstall plugin` | [Plugin reference](https://code.claude.com/docs/en/plugins/cli-reference#plugin-uninstall) |
| `/reload-plugins --force` | loads a new plugin's parts into the session | the `LSP` tool answers | without `--force`, a plugin that adds a tool stays pending | [Plugin reference](https://code.claude.com/docs/en/plugins/cli-reference) |
| The plugin's risk | "a plugin you install can run code with your user privileges" | read its parts first | community marketplaces aren't reviewed like the official one | [Plugins](https://code.claude.com/docs/en/plugins/overview) |

## Go further

- [Code intelligence plugins](https://code.claude.com/docs/en/plugins/code-intelligence): language choices, server setup and troubleshooting.
