# Connect an outside tool when it earns its place

<sub>**Intermediate** · Lesson 5 of 6 · about 25 minutes · Needs: [Bring in a second reviewer](04-bring-in-a-second-reviewer.md) · Verified against Claude Code v2.1.332 (stable) documentation on 2026-12-05, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can decide whether a connection earns its place over a saved file, read what a server can do before you connect it, add it at the right scope with a pinned version, allow only what you need, use it, and handle it being down without guessing.

## The job

> **Theo (at the counter), Saturday 14 November, 10:30:** I took three phone orders for pumpkin loaves after we ran out at ten.

Stock lives in the till. At closing it saves an export, `data/stock.json`, and the back office's stock list reads that. The export is from 15:05 on Friday, and it says 9 pumpkin loaves, so the back office still said 9 when the shelf was empty. You can see the three orders, `JSB-1029` to `JSB-1031`, at the end of `data/orders.json`.

A count from yesterday that looks like today's sends customers home without what they ordered. And a connection that can also *refund* a sale is a risk the bakery never needed to take.

This lesson starts on Saturday 14 November at 10:30, from the kit as it stands after Lesson 4: `CLAUDE.md`, the rule for `api/`, the `add-menu-item` skill with its reviewer step, the shared settings, and the `back-office-reviewer` agent. There's no `.mcp.json` yet.

## You need

- In Questerm: nothing. **`till` is a simulated server**: it answers from fixed records in your browser, and nothing is sent anywhere or refunded. Claude's replies are written in advance. The files it writes, `.mcp.json` and the settings, are real, and the settings decide what Claude may call. The back office is real too: the Preview runs it on the Lesson's clock.
- On your own computer: Claude Code, Node.js for `npx`, and a server you trust. You'd connect to a real system the same way.

## The idea

An MCP server is a program that gives Claude extra tools: here, tools that read the till. Claude Code starts it, lists its tools in every session, and Claude calls them like its own.

So first, a question: when is connecting Claude to the till worth more than the export it saves at closing? Always is too much: a connection is more access, one more thing that can be down, and tool descriptions that cost context in every session. For a count nobody reads during the day, the export is simpler. Never is too little: the export was true at 15:05 on Friday, and once the pumpkin loaves sell out on Saturday morning it still says 9. It earns its place when the count changes during the day and Theo sells from it.

## Worked example

1. **Read what the server can do before you connect it.** The till's connector is the npm package `juniper-till-mcp`, at version 2.3.1. It reads the till's key, `TILL_API_KEY`, from the environment:

   | Tool | What it does | Changes anything? |
   |---|---|---|
   | `get_stock` | the live count for an item | no |
   | `get_sales` | a day's sales | no |
   | `issue_refund` | refunds a sale | **yes** |

   No option of the server hides `issue_refund`.

   **Who checks servers?** Anthropic doesn't audit or manage MCP servers. Before you connect one, know who publishes it, what its tools can do and what it can see. A server's tool descriptions and results are text Claude reads, so a compromised server could try to steer Claude.

   Then start a session in the `juniper-bakery` folder, where the kit lives, with `claude`, and trust the folder.
2. **Add it for the whole project, pinned.** Ask Claude: `Add the till's MCP server, juniper-till-mcp, for the whole project as till, with its key from TILL_API_KEY.`

   Claude runs `claude mcp add --scope project` for you, which writes `.mcp.json`. **Project** scope means the file is part of the kit, so Sam's sessions get the same server. **Local** scope, the default, would be only you, only here. Open `.mcp.json` in the files tab: one server, `till`, that runs `npx -y juniper-till-mcp`. There's no version. npx runs whatever was published last, each time the server starts, so the code can change under you with nobody reading it. The key is written `${TILL_API_KEY}`: Claude Code fills it in from the environment when the server starts, so the key itself never goes into a file the kit shares.

   Ask Claude to pin it: `Pin the till server in .mcp.json to version 2.3.1.` Now everyone runs the version that was read. The command that adds it pinned in one go is:

   ```bash
   claude mcp add --scope project till -e 'TILL_API_KEY=${TILL_API_KEY}' -- npx -y juniper-till-mcp@2.3.1
   ```

   Claude Code asks about a project's new servers when it starts, so type `/exit`, then `claude`. Because the server came from a project file, Claude Code asks before using it. You've read what it runs, so choose to use it. Then type `/mcp`: `till` is connected, with three tools, `get_sales`, `get_stock` and `issue_refund`. Nothing keeps `issue_refund` out yet.
3. **Use it, and compare with what you had.** Ask: `Look up the pumpkin loaves with the till server and compare them with the export in data/stock.json.`

   Claude calls the server's tools like its own. This session is in auto mode, so a lookup like this runs without asking you: read the call in the transcript, the tool and the item it sends. `get_stock` says there are none left: the pumpkin loaves sold out at 10:00. The export says 9, counted at 15:05 on Friday, and that's what the back office shows. Three phone orders placed after 10:00 hold a pumpkin loaf for Sunday. Claude also names the one tool that changes the till, `issue_refund`, and doesn't call it.

## Your turn

1. **Allow only what the job needs.** Nothing keeps `issue_refund` out today, and one wrong yes refunds a sale. In your own words, have Claude change the shared settings so the two reading tools run without asking, and `issue_refund` is denied outright. Leaving the reading tools to ask each time is fine too: more prompts, the same safety. Allowing `mcp__till__*` is not: it covers every tool the server offers, now or later.
2. **A new version appears.** A teammate's change sets `juniper-till-mcp@latest` in `.mcp.json` to get the fixes, and the next session asks you to approve the changed server. Do you approve it? Same name, different code: `@latest` changes under you with nobody reading it. And the deny rule covers only the tool you know about. Approving is reviewing: pin the version you read.
3. **The connection is down.** Later that morning the till's server isn't responding: from this step on, `/mcp` shows it as failed. Have Claude make the back office deal with a count that wasn't taken today. Its first change keeps Friday's count and adds "(may be out of date)", so the stock list reads "Pumpkin loaf 9 left (may be out of date)". Theo reads the number and sells from it: that's how the three orders happened. A count of 0 for everything is a count nobody took. What Theo needs is to know that nobody knows: have Claude show "Stock unknown, check the shelf" instead of any count that isn't from today.
4. **Put the connection in the procedure.** Have Claude change the `add-menu-item` skill's first step: if `till` is available, look the item up with `get_stock`, so the menu and the till use the same name. If it isn't, say so, carry on from the recipe sheet, and list "not checked against the till" as an open item.

## Check

The Lesson's check reads four things:

- `.mcp.json` runs the till's server, `juniper-till-mcp`, at an exact version, not `@latest`
- `.claude/settings.json` denies `mcp__till__issue_refund`, and no rule allows every till tool
- with the till down and only Friday's export, the back office shows "Stock unknown, check the shelf" on Saturday morning, and still shows a count taken that day
- the add-menu-item skill looks the item up in the till before it adds it to `menu.json`, and says what to do when the till is down: carry on from the recipe sheet and say so

The check runs the back office's own script on Friday's export twice: at 10:30 on Saturday, where it must say the stock is unknown, and at 16:00 on Friday, where that afternoon's count must still show. Keeping the export and not connecting the server passes too, when the skill's first step says so and why: the lesson's question is whether the server earns its place. The check reads your files, not a record of the calls Claude made: that it called `get_stock` and never `issue_refund` is yours to say.

What only you can judge: whether the connection earns its place for *your* shop. It gave today's count where the export gave Friday's. It costs one more server, three tools' descriptions in every session, and one more thing that can be down. Would you keep it for a shop that sold out of nothing before closing?

## On your own computer

Real servers run real code with your permissions. Connect only ones you trust.

1. `claude mcp add --scope project <name> -- <command and args>` writes `.mcp.json`. `--scope local`, the default, keeps it to you, in this project; `--scope user` makes it yours in every project. When names clash, local beats project, and project beats user.
2. `-e KEY=value` (or `--env`) sets an environment variable for the server. In `.mcp.json`, `${VAR}` in a server's `command`, `args`, `env`, `url` or `headers` is filled in from your environment, and `${VAR:-default}` gives a default, so a key stays out of the shared file.
3. `claude mcp list` names every server configured for this project, each with a health status such as connected, needs authentication or failed to connect. `claude mcp get <name>` shows one server's configuration and whether Claude Code connected to it. `claude mcp remove <name>` takes it out again. See [Managing your servers](https://code.claude.com/docs/en/mcp#managing-your-servers).
4. `/mcp` shows each server, its status and its tools, and lets you sign in to servers that need it.
5. A project server asks for approval the first time, so a folder someone sends you can't approve its own servers. `claude mcp reset-project-choices` asks again.
6. Many services also have a command-line tool. If one exists, it's often the simpler way in.
7. In the Desktop app, connectors are managed in its settings. Connectors you add in claude.ai are available in Claude Code when you sign in with your claude.ai account.

See [Connect Claude Code to tools via MCP](https://code.claude.com/docs/en/mcp), [Configure permissions](https://code.claude.com/docs/en/permissions) and [Security](https://code.claude.com/docs/en/security).

## Technical detail

| Item | What it does | How to verify | Failure case |
|---|---|---|---|
| `.mcp.json` (project scope) | the project's shared server list | `/mcp` lists the server and where it came from | an unpinned package, or `@latest`, changes under you ([MCP](https://code.claude.com/docs/en/mcp)) |
| `${VAR}` in `.mcp.json` | fills a value in from the environment when the server starts | `claude mcp get <name>` shows what's written | a key typed into the file is shared with everyone who has the kit |
| Server approval | a project server's first use needs your approval | the question appears at the next start | approving without reading what it runs |
| `mcp__<server>__<tool>` rules | allow, ask or deny one tool of one server | `/permissions` | `mcp__<server>__*` in allow covers future tools too ([Permissions](https://code.claude.com/docs/en/permissions)) |
| Context cost | connected servers add their tool names and descriptions to every session, even unused; tool search defers the full schemas | `/context` | many servers dilute attention |
| Trust | Anthropic doesn't security-audit or manage any MCP server; a tool's results can carry instructions | review the publisher and the tools | a local server runs outside the sandbox with your permissions ([Security](https://code.claude.com/docs/en/security)) |
| Unavailable server | `/mcp` shows it as failed, and Claude can't call its tools | try a call | a reply that pretends the call worked, or a page that shows an old count as today's |

In Questerm, `till` is simulated: `claude mcp add` writes the real `.mcp.json`, the approval and the settings rules work as Claude Code's do, and the server's answers come from fixed records in your browser. In Your turn step 3 the Lesson switches the server off, so `/mcp` shows it as failed and its calls fail.

In the Desktop app, connectors are managed in its settings. In claude.ai, connectors are turned on per account or organisation, and per chat. The same three questions apply everywhere: who publishes it, what can its tools change, and what do you do when it's down.
