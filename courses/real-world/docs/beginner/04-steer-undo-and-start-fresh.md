# Steer, undo and start fresh

<sub>**Beginner** · Lesson 4 of 6 · about 20 minutes · Needs: [lesson 1](01-start-and-check.md) · Verified against Claude Code v2.1.325 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can stop Claude when it heads the wrong way, rewind to before a bad turn and get your files back, choose between compacting a conversation, clearing it and resuming it, and know what to check again when you pick work back up.

## The job

> **Nadia (owner, Juniper Street Bakery):** We're closed 24 to 26 December. Put a notice on every page.

The website has four pages, `website/index.html`, `website/menu.html`, `website/visit.html` and `website/preorder.html`, and one stylesheet, `website/style.css`, that sets the look of all of them. Nadia's hours sheet, `brief/hours.md`, gives the Christmas hours in lines 19 to 21, and her recipe sheet, `brief/recipe-sheet.md`, gives every price on the menu.

## You need

- In Questerm: nothing. Claude's replies are written in advance, and nothing leaves your browser. The turn Claude takes on its own and Claude's replies are written for this lesson. The rewind, its choices and its limit behave as in real Claude Code.
- On your own computer: Claude Code, installed as in [lesson 1](01-start-and-check.md).

## The idea

The fastest way to break a correct site is a quick edit nobody rereads. Getting back to the last good version should take seconds, not memory.

Press `Esc` the moment Claude heads somewhere you didn't ask it to go. It stops at once and keeps what it has already done. Then say what you want instead. Claude Code keeps a checkpoint before each of your messages. Rewind puts back the files Claude edited, and the conversation, exactly. Rewind to the message just before the turn that went wrong.

Claude remembers yesterday's conversation, not today's folder: it knows what the files say only if it looks.

## Worked example

1. **A reasonable request, and a turn you didn't ask for.** Start a session in the `juniper-bakery` folder:

   ```bash
   claude
   ```

   If Claude Code asks whether you trust this folder, accept it: this is your own practice copy, as in Lesson 1. Send Nadia's request: `put a notice on every page of the website: we're closed 24 to 26 December`. Watch the activity lines. When Claude starts on `website/style.css`, press `Esc`. The stylesheet sets the look of every page, and Nadia asked for a notice, not a new look. If you didn't press `Esc` in time, Claude finishes the turn. Nothing is lost: the next steps work the same.

   Now tell Claude what you want instead, and send: `Leave the look of the site as it is. Just add the Christmas notice from brief/hours.md to every page, with one rule in website/style.css to style it.` Once Claude has stopped, say what you want instead: it goes on from your words, not from its own idea. If Claude changed the stylesheet before you pressed `Esc`, it puts the look back as it was.

   In the Preview tab, read the notice at the top of the home page, then open **Menu** and read the prices. Claude started the website's preview: the Preview tab is beside the files tab, and **Menu** is in the page's navigation. The notice is right, from lines 19 to 21 of Nadia's hours sheet. But "tidied" changed two prices: the Juniper sourdough says £5 and the cardamom knot £3, and Nadia's recipe sheet says £5.20 and £2.90.
2. **Predict, then rewind.** First decide: Claude added the notice, and in the same turn it changed two prices on the menu. What's the fastest safe way back? Asking Claude to put the prices back doesn't work well: Claude would put back what it remembers changing, and you'd have to check every price against the recipe sheet to know it got them all. Putting them back yourself is worse: you'd have to find every price Claude touched in the page's code. Miss one, and a customer pays the wrong price. Claude Code keeps a checkpoint before each of your messages. Rewind puts back the files Claude edited, and the conversation, exactly.

   Then predict: the rewind list shows your two messages, Nadia's request and the one you sent after Claude stopped. Which do you rewind to? Nadia's request puts back the same files, but it also takes back the message you steered with, so you'd have to say it all again. And there's no point after Claude's reply to keep the notice: a checkpoint is made before each of your messages, not inside Claude's reply, and the notice and the prices came from the same turn. Rewind to the message just before the turn that went wrong. Everything before it stays, and everything that turn changed goes back as it was, the notice too, so you ask for it again.

   With the input empty, press `Esc` twice, or type `/rewind`. Choose your message that starts `Leave the look of the site`, then choose **Restore code and conversation**. Rewinding is faster than repairing: the files come back exactly as they were, with nothing rebuilt from memory.

   | Choice | What it does |
   |---|---|
   | **Restore code and conversation** | puts both back |
   | **Restore conversation** | keeps the files as they are now and forgets the conversation from that message on, so the message leaves the rewind list |
   | **Restore code** | puts the files back and keeps the conversation |
   | **Summarize from here**, **Summarize up to here** | shrink the conversation instead of undoing it |

   Reload the Preview tab and open **Menu**: every price is the recipe sheet's again, and the notice has gone with the turn that made it. Your message is back in the input, ready to edit.
3. **Ask again, with the boundary.** Your message is in the input. Add what it assumed, then send it: `Leave the look of the site as it is. Just add the Christmas notice from brief/hours.md to every page, with one rule in website/style.css to style it. Change nothing else: every price stays as it is.` The second request says what the first one assumed: what must stay as it is, as well as what to add. Reload the Preview tab and open each page: the notice is at the top of all four, and the menu's prices are the sheet's.

## Your turn

The evidence changes: time passes, the conversation grows, and you pick the job back up the next morning.

1. **Compact or clear?** The conversation is long now, and your next job is Theo's Christmas rota, which has nothing to do with the notice. What do you do? Compacting is for carrying on the same job with less history. The rota needs none of this conversation, and a summary of it would sit in the way. Keeping going in it is worse: old history crowds out what the next job needs, and it costs more on every message. Unrelated job, clean start: `/clear` starts an empty conversation, and the notice is saved in its pages, where it belongs. The old conversation can still be found with `/resume`.

   The rota can wait until Monday, and Nadia reads the notice tonight, so you carry on with it tomorrow. Name today's conversation first:

   ```text
   /rename christmas-notice
   ```

   A name is how you find a conversation again when a job spans several days. Type `/resume` to see where the name turns up: it is the list you pick a conversation back up from. On your own computer `/resume` opens a picker you choose from, and `claude --resume christmas-notice` starts it from the shell.

   You're staying on this job, so shrink the conversation rather than clear it, and say what the summary has to keep:

   ```text
   /compact keep the closure dates and which files are sources
   ```

   A focus after `/compact` keeps the summary on what tomorrow needs, instead of whatever Claude would pick. Compacting is for the middle of one long job, for example halfway through checking every page against the hours sheet. Clearing is for a job that needs none of this conversation. Here the summary is written in advance, so your focus doesn't change it; on your own computer the focus is what steers it.

   Now end today's session, with `/exit`. Had you cleared instead, `claude -c` tomorrow would open the new, empty conversation. A plain `/clear` moves the name to that new conversation, so you'd clear with `/clear christmas-notice` to find the notice's conversation by name in `/resume`.
2. **The next morning.** Start Claude so it carries on yesterday's conversation, not a new one:

   ```bash
   claude -c
   ```

   `-c` is short for continue: the most recent conversation in this folder. The conversation is back. Claude carries on from the summary, which kept the closure dates and the two sources, not from the messages it replaced.
3. **Ask what the pages say, in your own words.** Ask Claude whether the notice on every page still says what `brief/hours.md` says, from the files and not from the summary, citing the file and line. Claude remembers yesterday's conversation, not today's folder: it knows what the files say only if it looks. For example: `Before we go on: check the notice on every page against brief/hours.md again, from the files, not from what you remember, and cite file and line.` Then open `brief/hours.md` and read lines 19 to 21: Claude's answer comes from there. Nothing changed overnight this time, and Claude can say so because it looked. Had Nadia or Theo saved a file here, the summary wouldn't know.
4. **Check the menu's prices.** Ask Claude whether every price on `website/menu.html` is still the recipe sheet's, citing the lines, or skip the step and read the menu yourself in the Preview tab. The summary says only what you asked for: check what the files say. Stuck? Ask yourself which file wins for prices, and how you'll check Claude's answer.

## Check

The Lesson's check reads three things:

- all four pages carry the Christmas notice from `brief/hours.md`
- `website/style.css` is as the lesson started, but for the notice's rule
- every price on `website/menu.html` is the recipe sheet's

It reads the files, not a record of your rewind: Questerm doesn't record rewinds for a check to read, so whether you rewound shows only in the files.

What only you can judge: does a customer on a phone see the notice first on every page, and is every price on the menu the one they'll pay at the counter?

## On your own computer

In Questerm, the turn Claude takes on its own and Claude's replies are written in advance. The rewind, its choices and its limit behave as in real Claude Code.

1. `Esc` stops Claude mid-turn. `Esc` twice on an empty input, or `/rewind` (also `/undo`), opens the rewind list.
2. Checkpoints are made before each of your messages. Claude Code keeps the 100 most recent, and they persist when you resume a session.
3. `/compact` takes an optional focus: `/compact keep the opening hours`. `/clear` starts an empty conversation; the old one stays available through `/resume`, and `/clear christmas-notice` labels the one you are leaving.
4. `claude -c` resumes the most recent session in the current folder; `claude -r` shows a list to choose from, and `claude --resume christmas-notice` opens the session you named with `/rename`.
5. **Checkpoints are not backups.** They don't track files changed only by commands, most edits made by subagents, edits made outside Claude Code, or anything sent to another system. Keep real backups, or version control, for anything that matters.

## Technical detail

| Command | What it does | How to check | Watch out for | Reference |
|---|---|---|---|---|
| `Esc` | stops the current answer or tool call; work so far is kept | the activity stops and the input is free | changes already made stay made: rewind to undo them | [Interactive mode](https://code.claude.com/docs/en/interactive-mode) |
| `/rewind` (`Esc` `Esc`) | restore code and conversation, the conversation only, the code only, or summarize from or up to a point | open the files; on a conversation restore the old message returns to the input | a file only a command changed isn't tracked; most subagent edits aren't restored; edits made outside Claude Code aren't tracked | [Checkpointing](https://code.claude.com/docs/en/checkpointing) |
| `/compact [focus]` | replaces the history with a summary, keeping what you name | `/context` shows less used | rules stated only in chat can be summarized away; project memory and up to five recent files survive | [Context window](https://code.claude.com/docs/en/context-window#what-survives-compaction) |
| `/clear` | starts an empty conversation | the conversation is empty | none: the old one can be resumed with `/resume` | [Commands](https://code.claude.com/docs/en/commands) |
| `claude -c`, `claude -r`, `/resume` | resumes the latest, or a chosen, session; `/resume` with no name opens the session picker, and `/resume <name>` opens one by name | the earlier messages are back | background commands aren't restored; launch flags must be passed again | [Sessions](https://code.claude.com/docs/en/sessions) |
| `/rename <name>` | names the current session and shows the name on the prompt bar | the name is in the `/resume` picker | without a name Claude Code makes one up from the conversation | [Commands](https://code.claude.com/docs/en/commands) |
| `/btw <question>` | answers a quick side question without adding it to the conversation | the answer appears, and `/context` doesn't grow | it can't change files: it is a question, not a job | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#side-questions-with-%2Fbtw) |
| `Ctrl+R` | searches your earlier prompts; type to filter and press it again for older matches | the match appears in the input | it searches what you typed, not Claude's answers | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#reverse-search-with-ctrl+r) |

In this practice terminal `/resume` lists the conversations instead of opening the picker, and a name you give with `/rename` is what it lists.

In the VS Code extension and the Desktop app, sessions are kept in a history list or sidebar, and rewind works in local sessions. In Claude chat there's no checkpoint of your files, because Claude doesn't edit them there. The habits carry over: start a new chat for an unrelated job, and after two failed corrections, start fresh with a better request, as Anthropic's best practices recommend in Claude Code too.
