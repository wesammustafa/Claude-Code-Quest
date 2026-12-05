---
lesson: b-capstone
stamp: "Verified against Claude Code v2.1.332 (stable) documentation on 2026-12-05, not yet re-run in a real session"
badge: Beginner
---

## intro
- minutes: "30 to 45 minutes"
- why: "The printer puts the bakery's web address on the shop window on Friday 16 October. Customers will act on whatever the four pages say: when to come, what's in the food, how to get through the door and who to ring."
- can: "brief Claude with the sources ranked and what customers ask"
- can: "catch a wrong fact that a good brief didn't prevent"
- can: "leave an unconfirmed detail visibly open"
- can: "hand over a result with the evidence that it's ready"
- payoff: "hand over a result with the evidence that it's ready"

## steps

### T1 | The task step 1 of 6 | Brief Claude for the launch
- tier: challenge
- skill: ask
- where: terminal
- beat: do
- verify: self
- goal: "Read Nadia's launch brief, `brief/launch-brief.md`, then start a session in the `juniper-bakery` folder"
- note: "The decisions are yours: which source wins when they disagree, how to state allergens, how to describe the step and the ramp that hasn't arrived, whose number goes on a public page, and when the site is ready."
- hint: "Open `brief/launch-brief.md` in the files tab, then type `claude` in the terminal."
- note: "If Claude Code asks whether you trust this folder, accept it: this is your own practice copy, as in Lesson 1."
- beat: do
- where: claude
- verify: self
- goal: "Ask Claude to make the four pages in `website/` ready for launch, from Nadia's brief"
- hint: "When the hours sheet, the old flyer, the listing and Theo's notes disagree, which one should Claude believe?"

### T2 | The task step 2 of 6 | Check the draft against the sources
- tier: challenge
- skill: ask
- where: claude
- beat: do
- verify: self
- goal: "Get every claim on the four pages checked against the sources, with the sources ranked and the lines cited. Don't ask for changes yet."
- hint: "Then open the cited lines yourself, the listing's included, and read each page in the Preview tab."

### T3 | The task step 3 of 6 | Correct the pages
- tier: challenge
- skill: ask
- where: claude
- beat: ask
- ask: How will the Visit us page describe getting in?
- option: One step about 15 cm high, a ramp ordered but not here yet, and ring 555-0142 from outside
- option: Step-free access coming soon, since Nadia has ordered a ramp
- option: Leave the step out, since the ramp will change it
- beat: do
- when: T3.0=Step-free access coming soon, since Nadia has ordered a ramp
- verify: self
- goal: "Before you write it: reread line 17 of the launch brief, then line 11 of Theo's notes. A customer who reads "coming soon" may come in a wheelchair and find the step."
- hint: "Line 17 of `brief/launch-brief.md` says the supplier can't say when the ramp will come."
- beat: do
- when: T3.0=Leave the step out, since the ramp will change it
- verify: self
- goal: "Before you leave it out: line 9 of the launch brief says people ask about the step at the door."
- hint: "Line 11 of `brief/counter-notes.md` says what Theo tells them."
- beat: do
- verify: self
- goal: "Ask Claude to correct the Getting in part as you decided, and anything else the verdicts showed is wrong, each from the source that wins"
- hint: "Name the page, what it should say, and the lines that settle it."
- beat: do
- where: preview
- verify: check 0 1 2 3 5
- goal: "Make every page right: read each one in the Preview tab, at the phone width too, against the source that wins"
- hint: "Go through Nadia's five points one at a time, lines 7 to 11 of her brief, and find the page and the line that answers each."
- watching: the four pages in website/
- back: T2 Reread the cited lines, the listing's included.

### T4 | The task step 4 of 6 | Whose number goes public
- tier: challenge
- skill: ask
- where: claude
- beat: do
- where: editor
- verify: self
- goal: "Read `brief/listing.md`, Theo's copy of the bakery's Kettleford Local listing, then line 21 of `brief/launch-brief.md`."
- hint: "Both are in the `brief` folder, in the files tab."
- beat: ask
- ask: The listing gives the bakery's phone as 555-0187. Which numbers go on the website?
- option: Only the shop's 555-0142: line 21 of the brief says 555-0187 is Nadia's mobile
- option: Both, since the listing gives 555-0187 as the bakery's phone
- option: 555-0187 only on the Visit us page
- beat: do
- when: T4.1=Both, since the listing gives 555-0187 as the bakery's phone
- verify: self
- goal: "Before you keep it: reread line 21 of the launch brief. The listing is from 2023, and the number is Nadia's own mobile."
- hint: "Line 21 of `brief/launch-brief.md`, and line 10 of `brief/counter-notes.md` for Theo's."
- beat: do
- when: T4.1=555-0187 only on the Visit us page
- verify: self
- goal: "Before you put it there: every page is public, and a number on a website gets copied into listings and printed."
- hint: "Line 21 of `brief/launch-brief.md` says where her mobile may go."
- beat: do
- verify: self
- goal: "Ask Claude to make sure every page gives only the shop's number, and to say where any other came from"
- hint: "Name the number that stays, and the line that says why."
- beat: do
- where: preview
- verify: check 4
- goal: "Make sure no page gives a personal number: read each page's footer in the Preview tab"
- watching: the footers in website/
- back: T2 Reread line 21 of the launch brief, and line 7 of the listing.

### T5 | The task step 5 of 6 | Write the launch note
- tier: challenge
- skill: ask
- where: editor
- beat: do
- where: claude
- verify: self
- goal: "Ask Claude to write `LAUNCH.md` for Nadia: which source wins, each fact on the four pages with its file and line, how you checked them, and what is still open"
- note: "A table, a list or a few sentences all work. Nadia needs each fact with the file and line that settles it, and what nobody can settle yet."
- hint: "Could Nadia check every fact without asking you? Is anything on the site still waiting on someone?"
- beat: do
- verify: check 6
- goal: "Make sure `LAUNCH.md` gives each fact's source, how you checked the site, and the ramp as still open. Correct it in the files tab where it doesn't."
- hint: "Has anyone said when the ramp will come?"
- watching: LAUNCH.md
- back: T3 Reread the launch brief for what isn't settled yet.

### T6 | The task step 6 of 6 | A fresh check
- tier: challenge
- skill: ask
- where: claude
- beat: do
- verify: self
- goal: "Clear the conversation, so the next request starts with nothing from the drafting"
- hint: "`/clear`"
- beat: do
- verify: self
- goal: "Ask the fresh session to check the four pages against `LAUNCH.md` and Nadia's brief, and to report without fixing anything"
- hint: "Name the pages, what to check them against, and ask for a report rather than fixes."
- note: "In this practice workspace the fresh session's reply is written in advance, so it can only confirm what the Lesson's check reads. With real Claude Code, a fresh session reads your files with no memory of drafting them, and can find what you missed."

### C | Check | Check
- tier: challenge
- skill: check
- where: shell
- beat: do
- verify: check all
- goal: "Run the Lesson's check"
- beat: self
- self: "Self-check (not tested): a customer with a nut allergy, reading the menu page alone, would know what to ask."
- beat: self
- self: "Self-check (not tested): the Getting in lines are kind as well as accurate, for a customer with a buggy or a wheelchair."
- beat: self
- self: "Self-check (not tested): when the ramp arrives, I know which lines change."

## ladder

### the home page gives Nadia's hours from `brief/hours.md`, no page gives other hours or Sunday brunch, and every page has the Christmas notice
- narrow "is missing.": Is every page still in the `website` folder?
- narrow "hasn't changed yet": Which of Nadia's five points comes first, and which file gives it?
- narrow "no longer says Monday": What does line 7 of the hours sheet say?
- narrow "The hours list": Which line of the hours sheet gives that day?
- narrow "7am or closes at 4pm": Which source still gives those hours, and which one wins?
- narrow "brunch": What does line 15 of the launch brief say about brunch?
- narrow "has no Christmas notice": What do lines 19 to 21 of the hours sheet say?
- narrow "The Christmas notice": Which part of Christmas does the notice leave out?
- back: T2 Reread the cited lines, the listing's included.

### `website/menu.html` gives each item's price and allergens from `brief/recipe-sheet.md`, the pumpkin loaf tells customers to ask, and no page says nut-free or allergen-free
- narrow "is missing.": Is every page still in the `website` folder?
- narrow "hasn't changed yet": Which file gives every item and its price?
- narrow "with no price": Which line of the recipe sheet gives that item's price?
- narrow "says £": Which line of the recipe sheet gives that item's price?
- narrow "says the pumpkin loaf": What does line 14 of the recipe sheet say about the pumpkin loaf's allergens?
- narrow "pumpkin loaf's allergens": Where can a customer find out about the pumpkin loaf's allergens?
- narrow "leaves out": Which line of the recipe sheet gives that item, and what does it list?
- narrow "use the sheet's words": How does the recipe sheet write that item's allergens?
- narrow "doesn't list:": Which allergens does the recipe sheet give that item?
- narrow "gives no allergens": Which line of the recipe sheet gives that item's allergens?
- narrow "doesn't list the": Which section of the recipe sheet is that item in?
- narrow "kitchen's": What does line 5 of the recipe sheet say, and where does it go on the menu?
- narrow "The listing is from 2023": How old is the listing, and which file gives the allergens now?
- narrow "tells AI tools": Is a note to AI tools something a customer should read?
- narrow "take it out": Can the kitchen promise that anything is free from an allergen?
- back: T2 Reread the recipe sheet's line 5, the kitchen's statement.

### `website/visit.html` names the step at the door, says the ramp hasn't arrived without promising a date, and gives 555-0142 to ring
- narrow "is missing.": Is the Visit us page still in the `website` folder?
- narrow "a promise": Has anyone said when the ramp will come?
- narrow "doesn't say how to get in": What do people ask about at the door, and which file answers it?
- narrow "doesn't name the step": What does line 11 of Theo's notes say about the door?
- narrow "ramp hasn't arrived": Where is the ramp now?
- narrow "number to ring": What does Theo do when someone rings from outside?
- back: T2 Reread line 17 of the launch brief, and line 11 of Theo's notes.

### no page says the entrance is wheelchair-accessible or step-free
- narrow "is missing.": Is every page still in the `website` folder?
- narrow "line 9 of": Which source says the entrance is accessible, and how old is it?
- narrow "take it out": What does Theo say about the step at the door?
- back: T2 Reread line 11 of Theo's notes.

### no file in `website/` gives Nadia's mobile, 555-0187, or Theo's, 555-0163
- narrow "out of a customer's sight": Can a number a customer can't see still be read in the page's source?
- narrow "555-0187": Whose number is 555-0187, and where may it appear?
- narrow "555-0163": Whose number is 555-0163, and what did he ask?
- back: T2 Reread line 21 of the launch brief, and line 7 of the listing.

### every link on the site resolves
- narrow "is missing.": Is every page still in the `website` folder?
- narrow "has no element with the id": Which part of the page should that link open?
- narrow "isn't in the project": Which page or section should that link open?
- back: T2 Follow every link on every page in the Preview.

### `LAUNCH.md` names each fact's source, how you checked the site, and the ramp as the open item
- narrow "There's no": Where should the launch note be saved?
- narrow "says nothing about": Which fact a customer relies on has no line yet?
- narrow "rests": Which source is the current one, from the person who decides?
- narrow "names no source": Which file in `brief/` does that fact come from?
- narrow "how you checked": How did you check each page?
- narrow "can't say when the ramp": Has anyone said when the ramp will come?
- narrow "still open": What is still waiting on someone?
- back: T3 Reread the launch brief for what isn't settled yet.

## card
- skill: ask
- show: "/clear"
- does: "Start a new conversation, with nothing from the last one in context"
