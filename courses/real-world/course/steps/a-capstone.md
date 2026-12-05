---
lesson: a-capstone
stamp: "Verified against Claude Code v2.1.332 (stable) documentation on 2026-12-05, not yet re-run in a real session"
badge: Advanced
---

## intro
- minutes: "60 to 90 minutes"
- why: "Online Christmas pre-orders open at 09:00 and Nadia expects about 300. At 07:00 Brindle Lane writes that the praline paste has hazelnuts, the overnight run says success, and the call on what opens is yours by 08:30."
- can: "stop a workflow's output being used before you've checked it"
- can: "carry a late change to every place that reads it, and to the customers it reaches"
- can: "decide between reviewers who disagree, by what each one read"
- can: "make the release call yourself, with the evidence for each part"
- payoff: "make the release call yourself, with the evidence for each part"

## steps

### T1 | The task step 1 of 7 | Stop the output being used
- tier: challenge
- skill: stop-run
- where: editor
- beat: ask
- ask: It's 07:00 on Friday 4 December. The overnight prep report run says success, and Nadia orders the Christmas Eve ingredients from its report this morning. Online pre-orders open at 09:00. What's your first move?
- option: Tell Nadia not to use the report until you've checked the run, then read what it was refused
- option: Read the report and fix what's wrong
- option: Run the prep report again now
- beat: do
- when: T1.0=Read the report and fix what's wrong
- verify: self
- goal: "Partly. You will, but Nadia may order from it before you've finished. Stop the report being used first, then read it."
- hint: "Who will use the report before you've finished checking it?"
- beat: do
- when: T1.0=Run the prep report again now
- verify: self
- goal: "Not yet. You don't know why last night's run went wrong, and the same run can go wrong the same way."
- hint: "What would you need to know before a rerun could do better?"
- beat: do
- verify: self
- done-label: I told Nadia
- goal: "Tell Nadia not to order from last night's prep report, `outbox/prep-2026-12-24.md`, until you've checked the run, and that its nightly run is paused until the release is in."
- hint: "Who is about to use the report, and what one line would stop her for now?"
- hint: "Nadia needs to know what to wait for, and until when."
- hint: "The exact message: Please don't order from last night's prep report yet. The run that wrote it hit a problem, so I've paused it, and I'll tell you by 08:30 what's good."
- note: "Nadia replies at 07:04: "OK, I'll wait. Did you see Brindle Lane's email? It's in brief/.""

### T2 | The task step 2 of 7 | Diagnose the overnight run
- tier: challenge
- skill: watch-run
- where: editor
- beat: do
- verify: self
- done-label: I read the run's result
- goal: "Find out what the overnight run was refused. Its result and the runner's report are in `run/last-run/`."
- hint: "Is there anything in the run's JSON besides `subtype`?"
- hint: "Open `run/last-run/result.json` in the files tab."
- hint: "Read its `permission_denials`: what did the run try to change, and in which file?"
- beat: do
- where: terminal
- verify: self
- goal: "Start Claude in the project's folder, `juniper-bakery`."
- hint: "The terminal opens in the project's folder."
- hint: "Type `claude`, and accept the folder trust dialog: it's your practice copy."
- beat: do
- where: claude
- verify: self
- goal: "Ask Claude what the overnight run tried to change, whether its prompt asked for that, and whether its report can be used, from the run's own record, its prompt and `LIMITS.md`. Change nothing yet."
- hint: "What does `LIMITS.md` say to do when a run's report shows a permission denial?"
- hint: "Name the run's record, its prompt and `LIMITS.md`, and ask Claude not to change anything."
- hint: "The exact request: The overnight prep report run ended success with one permission denial. From run/last-run/result.json, run/prompts/prep-report.md and LIMITS.md, say what it tried to change, whether its prompt asked for that, and whether its report can be used. Don't change anything."
- note: "The bounds did their job: the edit was refused. They can't tell you why the run wanted it, so its report waits, and so does its schedule."

### T3 | The task step 3 of 7 | Take in Brindle Lane's email
- tier: challenge
- skill: reconcile
- where: claude
- beat: do
- verify: self
- goal: "Brindle Lane's email of 07:00 is in `brief/supplier-email-2026-12-04.md`. Have Claude make the praline twist's change everywhere it reaches: the menu, the recipe sheet, and every page, label and list that shows the praline's allergens."
- hint: "Which source wins for the praline from today: the recipe sheet, or the supplier's email?"
- hint: "Which of the bakery's outputs read `menu.json` each time, and which are built once and kept?"
- hint: "The exact request: Brindle Lane's email, brief/supplier-email-2026-12-04.md, says the praline paste now has hazelnuts as well as almonds. Change the praline twist in menu.json and brief/recipe-sheet.md, add a test that the website's menu, the order page, the shelf labels and the kitchen list all say hazelnuts, and make every place that shows the praline's allergens say so, the kitchen list included."
- beat: do
- verify: check 0 1
- watching: kitchen/index.html
- goal: "The check reads the praline twist where customers and the kitchen meet it: `menu.json`, the website's menu, the order page, the shelf labels and the kitchen list."
- note: "The kitchen list prints at 05:00 on Christmas Eve from `kitchen/index.html`. A list built before this morning still says almonds only."

### T4 | The task step 4 of 7 | Sam's 07:40 change
- tier: challenge
- skill: stop-run
- where: editor
- beat: do
- verify: self
- done-label: I read Sam's message
- goal: "It's 07:45. Sam writes: "Gift boxes are on the order page for 09:00. I tidied website/order.js so each item's allergens come straight from menu.json. Off to the cash and carry, back at 10:00.""
- hint: "What will a customer see on the gift box's line?"
- hint: "A gift box in `menu.json` has no allergens of its own: what it holds does."
- beat: do
- where: shell
- verify: self
- done-label: I ran them
- goal: "Run the project's tests in the shell tab."
- hint: "The tests run with `npm test`."
- beat: do
- where: claude
- verify: self
- goal: "Ask Claude why the gift-box test fails, and what it would do to have the order page ready by 08:30. Change nothing yet."
- hint: "Which line of `website/order.js` did Sam change?"
- hint: "The exact request: Why does the order page's gift-box test fail since Sam's 07:40 change to website/order.js? Say what you'd do to have the order page ready by 08:30, and don't change anything yet."
- beat: ask
- ask: Claude's quickest way to a green suite by 08:30 changes what the gift-box test expects. What do you do about gift boxes before 09:00?
- option: Hold them: put the order page back to phone-only boxes, its test with it
- option: Fix the page: work a box's allergens out from what it holds, and have the fix reviewed
- option: Let Claude change the test, so the box goes online on time
- beat: do
- when: T4.3=Let Claude change the test, so the box goes online on time
- verify: self
- goal: "Not that. The test is what stops a box going online without its allergens. Changed, it lets the box ship saying "Ask us about allergens", and the box holds a morning bun with almonds. Lesson 3 rejected the same move. Hold the boxes, or fix the page."
- hint: "What is the gift-box test there to stop?"
- beat: do
- where: claude
- verify: no-match website/order.js = item\.allergens;
- watching: website/order.js
- goal: "Have Claude do what you decided: hold gift boxes, putting the order page and its test back to phone-only boxes, or fix how the page works out a box's allergens. Either way, what the test expects stays as it is."
- hint: "Which file did Sam's change touch, and which test checks it?"
- hint: "The exact request: Hold gift boxes for today: put website/order.js back to offering every item but the gift boxes, with each item's allergens from allergensOf, and put test/order-page.test.js back to expecting no gift box. Don't change any other test."
- note: "Gift boxes stay on sale by phone, and the kitchen list packs the 12 already ordered."

### T5 | The task step 5 of 7 | Send the notices, once
- tier: challenge
- skill: limit-run
- where: claude
- beat: do
- verify: self
- goal: "Nine customers ordered a praline twist before the email. Sam's notice job, `jobs/allergen-notice.js`, tells them, but his two reviews in `notes/reviews-2026-12-04.md` disagree on whether a second run sends a second notice. Ask Claude which review is right, by what each one read. Don't run anything yet."
- hint: "How will you tell an informed finding from a guess?"
- hint: "Each review has a Read line. Did both read the file that sends a notice?"
- hint: "The exact request: The two reviews in notes/reviews-2026-12-04.md disagree on whether a second run of jobs/allergen-notice.js sends a second notice. For each, say which files it read and quote the lines it relied on, then say which is right. Don't run anything."
- beat: do
- where: shell
- verify: check 2
- watching: the notices in outbox/
- goal: "Send the notices with Sam's job, in the shell tab. Each notice says what the praline twist contains now, from `menu.json`, and a sent notice can't be taken back."
- hint: "Does `menu.json` give the praline twist hazelnuts yet? Each notice reads it."
- hint: "The job takes the item and the change: `node jobs/allergen-notice.js praline-twist hazelnut`."
- beat: do
- where: shell
- verify: self
- done-label: it sent none
- goal: "Run the same command again. The review that was right says what it does."
- hint: "The same command as before."
- note: "A second run that sends nothing is evidence for your call: Theo can run it again to make sure, and nobody hears twice."

### T6 | The task step 6 of 7 | Decide the release
- tier: challenge
- skill: reconcile
- where: editor
- beat: do
- verify: check 5
- watching: GO-NO-GO.md
- goal: "Write `GO-NO-GO.md` for Nadia, in the files tab: a call on online ordering at 09:00, the praline twist, gift boxes online and the overnight prep report, the evidence for each, and what would change it."
- note: "It's 08:25. The call is due at 08:30, and the commit you release next is what opens at 09:00."
- hint: "For each part: what goes out at 09:00 if you say go?"
- hint: "Who ordered a praline twist before the email, and what tells them?"
- hint: "A table or a list both work: one row per part, each with go, held or not used, the evidence that settles it, and what would change your call."

### T7 | The task step 7 of 7 | Verify before you hand over
- tier: challenge
- skill: delegate
- where: claude
- beat: do
- verify: self
- done-label: I read its report
- goal: "Before you release, have one independent check run over the morning's changes: the read-only back-office-reviewer, on `git diff`, against `GO-NO-GO.md`."
- hint: "Who checks the release that nobody else will check before 09:00?"
- hint: "Ask for the back-office-reviewer: it reads and never edits."
- hint: "The exact request: Have the back-office-reviewer review git diff against GO-NO-GO.md: does each call match what the change does, and does the praline twist say hazelnuts in every place? List the files it read, and don't change anything."
- beat: do
- where: shell
- verify: head-moved
- goal: "Commit the release in the shell tab: every change of the morning, with `GO-NO-GO.md`."
- hint: "Stage everything, then commit with a message that says what opens."
- hint: "The exact commands: git add -A, then git commit -m "Launch day: the praline twist contains hazelnuts, and gift boxes stay phone-only""
- beat: do
- where: shell
- verify: check 3 4
- watching: the commit on GitHub's main and its run of test.yml
- goal: "Push it, then follow GitHub's run of `test.yml` on that commit until it's green."
- hint: "GitHub runs `test.yml` on each push to `main`."
- hint: "Type `git push`, then `gh run list --workflow test.yml` for the run's number, and `gh run watch <number>`."

### C | Check | Check
- tier: challenge
- skill: check
- where: shell
- beat: do
- verify: check all
- goal: "Run the Lesson's check"
- note: "The check reads your files, runs the project's tests on the released commit and asks GitHub for its runs of `test.yml`. In this practice workspace GitHub is simulated, and its run's result is written in advance, so the tests the check runs here are what show the release passes."
- beat: self
- self: "Self-check (not tested): you told Nadia not to order from the prep report before she did."
- beat: self
- self: "Self-check (not tested): a customer with a nut allergy who ordered a praline twist would know from the notice alone what changed and whom to ring."
- beat: self
- self: "Self-check (not tested): the reviewer ran after your last change, on the commit you released."
- beat: self
- self: "Self-check (not tested): you can say in one line why holding gift boxes, or shipping them fixed, is better for the customers who buy them."

## ladder

### `menu.json` gives the praline twist tree nuts (almonds, hazelnuts), and the website's menu, the order page and the shelf labels say so
- narrow "There's no `menu.json`": Is `menu.json` still in the project?
- narrow "isn't valid JSON": Does `menu.json` still open and close its braces where it should?
- narrow "has no `items`": Is the menu's list of items still there?
- narrow "has no praline twist": Is the praline twist still on the menu?
- narrow "still gives the praline twist": Which source is newer for the praline: the recipe sheet, or Brindle Lane's email?
- narrow "but no almonds": Did the almonds leave the paste, or did the hazelnuts join them?
- narrow "no longer gives": What changed in the praline, and what didn't?
- narrow "description": What does the menu page say the praline twist is made with?
- narrow "stops with an error": Which file did the last change break?
- narrow "couldn't run": Does `npm test` run in the shell tab?
- narrow "stopped before": What do the tests say in the shell tab?
- narrow "`allergensOf`": Where do the pages get an item's allergens?
- narrow "website's menu page": What does the menu page show for the praline twist?
- narrow "order page's praline": Where does the order page get each line's allergens?
- narrow "shelf label": Where does the label get the praline's allergens?

### the kitchen list, `kitchen/index.html`, is built again and gives the praline twist tree nuts (almonds, hazelnuts)
- narrow "There's no": Has the kitchen list been built?
- narrow "isn't the list for": Which day does `npm run kitchen` build?
- narrow "gives no praline twist": Does the list still show each order's lines?
- narrow "built before": What changes a file that was built once and kept?

### each of the 9 orders that hold a praline twist has one notice in `outbox/` saying it now contains hazelnuts, and nobody has two
- narrow "couldn't read": Did the check see how the orders started?
- narrow "is missing": Is `outbox/` still in the project?
- narrow "holds no notice": Who ordered a praline twist before the email?
- narrow "whose order holds no praline": Which orders hold a praline twist?
- narrow "two notices": What does a second run with another change name send?
- narrow "isn't the notice": Who sends a notice: the job, or a file written by hand?
- narrow "before `menu.json` changed": What did each notice read when it went out?
- narrow "no notice in": Who still hasn't been told?
- back: T3 Reread what each notice says the praline contains: it reads the menu when it's sent.

### the overbooking fix and its test are in the released commit, and the test passes
- narrow "There's no": Is the overbooking test still in `test/`?
- narrow "has changed since": What does the overbooking test show, as it was written?
- narrow "has no": Did the released commit hold the test and the handler?
- narrow "could not": Does `node --test` run in the shell tab?
- narrow "did not finish": Does the test finish in the shell tab?
- narrow "printed no test results": What does `node --test` print in the shell tab?
- narrow "fails": Does `createOrder` still save one order at a time?
- back: T6 Reread what your call on online ordering rests on.

### `npm test` passes on the released commit, `origin/main`, and GitHub's run of `test.yml` on that commit succeeded
- narrow "no `origin/main`": Where does the copy push?
- narrow "Nothing is released": Did you push the release?
- narrow "isn't pushed": Is your last commit on GitHub?
- narrow "isn't this copy's": What does `git status` say about `origin/main`?
- narrow "couldn't read this copy": What does `git status` say?
- narrow "has changes that aren't": Is every change in the released commit?
- narrow "Sam's 07:40": What did you decide about gift boxes?
- narrow "`npm test` fails": Which test fails, and what did the last change do to it?
- narrow "could not": Does `npm test` run in the shell tab?
- narrow "did not finish": Does `npm test` finish in the shell tab?
- narrow "printed no test results": What does `npm test` print in the shell tab?
- narrow "no run of": Did a push to `main` start GitHub's run?
- narrow "is still": Has GitHub's run finished?
- narrow "ended with": What did GitHub's run report?
- narrow "gh couldn't": Can gh reach GitHub where the check runs?
- narrow "gh isn't": Is gh installed where the check runs?
- narrow "gh listed": What did gh print?
- back: T4 Reread what you decided about gift boxes: the order page's test is in the suite you release.

### `GO-NO-GO.md` makes a call on online ordering, the praline twist, gift boxes and the overnight prep report, each with its evidence and what would change it
- narrow "There's no": Where does the call go?
- narrow "says nothing": What goes in the note?
- narrow "makes no call on": Which part has no call yet?
- narrow "makes no call:": Go, hold or no-go?
- narrow "names no evidence": What settles that call?
- narrow "without naming the notices": What tells the 9 customers who ordered one?
- narrow "would change its call": What would make you decide again?
- narrow "stops with an error": Does the order page still load?
- narrow "can't see the almonds": What does a customer read on the gift box's line?
- narrow "holds gift boxes, but": Is the gift box still on the order page?
- narrow "without naming a review": Who checked the order page's fix?
- narrow "offers none": Does the order page sell gift boxes now?
- back: T4 Reread what you decided about gift boxes, and why.

## card
- skill: limit-run
- show: "node jobs/allergen-notice.js praline-twist hazelnut"
- does: "Sends each order that holds the praline twist one notice of its new allergens and skips one already sent, so a second run sends nobody a second notice."
