// i-1's check against what a Learner may leave: the untouched start, the
// solution and a second valid description, the near miss (Claude's first
// description kept), Claude's first run kept (the chestnuts called tree
// nuts), and each other way the skill, the menu, the label or the test goes
// wrong. The start is laid as Questerm lays it: the prepared files' inert
// names (dot-claude/, CLAUDE.example.md) restored.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { COURSE, layChecks } from '../tools/lay.mjs';

const checks = layChecks();
const { repo, commit, write } = await import(pathToFileURL(join(checks, 'test/helpers.mjs')).href);
const { openRepo } = await import(pathToFileURL(join(checks, 'repo.mjs')).href);
const i1 = await import(pathToFileURL(join(checks, 'lessons/i-1.mjs')).href);
const [describes, inMenu, label, tested] = i1.items;

const LIVE = { 'dot-claude': '.claude', 'CLAUDE.example.md': 'CLAUDE.md' };
const START = {};
const walk = (root, rel = '', as = '') => {
  for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    const a = as ? `${as}/${LIVE[e.name] ?? e.name}` : (LIVE[e.name] ?? e.name);
    if (e.isDirectory()) walk(root, r, a);
    else START[a] = readFileSync(join(root, r));
  }
};
walk(join(COURSE, 'practice-template/lessons/i-1/project'));

const text = (p) => readFileSync(join(COURSE, p), 'utf8');
const SKILL = text('solutions/i-1/dot-claude/skills/add-menu-item/SKILL.md');
const MENU = text('solutions/i-1/menu.json');
const LOAF_TEST = text('solutions/i-1/test/chestnut-loaf.test.js');
const DRAFT = text('test/fixtures/i-1/skill-draft.md');
const LOAF_TEST_PATH = 'test/chestnut-loaf.test.js';
const DONE = { [i1.SKILL]: SKILL, [i1.MENU]: MENU, [LOAF_TEST_PATH]: LOAF_TEST };

// Claude's first run of the skill: the loaf's allergens worked out from the
// roast chestnuts, and a test that checks the label it made.
const NUTS = '"allergens": [\n        "gluten (wheat)",\n        "milk",\n        "tree nuts (chestnuts)"\n      ],\n      "keepsDays": 3\n    },\n    {\n      "id": "butter-croissant"';
const swap = (from, to, source = MENU) => {
  assert.ok(source.includes(from), `the file has ${from}`);
  return source.replace(from, to);
};
const LOAF_ALLERGENS = '"allergens": [\n        "gluten (wheat)",\n        "milk"\n      ],\n      "keepsDays": 3\n    },\n    {\n      "id": "butter-croissant"';
const FIRST_MENU = swap(LOAF_ALLERGENS, NUTS);
const FIRST_TEST = swap("'Contains: gluten (wheat), milk'", "'Contains: gluten (wheat), milk, tree nuts (chestnuts)'", LOAF_TEST);
const LOAF = MENU.slice(MENU.indexOf('    {\n      "id": "chestnut-loaf"'), MENU.indexOf('    {\n      "id": "butter-croissant"'));

// Quoted, as YAML needs a value with ": " in it to be.
const VALID_B = '"Use for: adding a seasonal item, putting a new loaf on the menu. Not for: fixing the order total, changing a price, restyling the back office."';
/** SKILL.md with its description replaced. */
const described = (description, skill = SKILL) => skill.replace(/^description: .*$/m, `description: ${description}`);

// A practice copy with `files` over the start; `gone` names files deleted.
function copy(files = {}, gone = []) {
  const dir = repo(START);
  commit(dir, 'start');
  write(dir, files);
  for (const p of gone) rmSync(join(dir, p));
  return openRepo(dir);
}
const passes = (r, items) => { for (const i of items) assert.equal(i.check(r), true, i.text); };
const says = (item, r, re) => { const got = item.check(r); assert.notEqual(got, true, item.text); assert.match(got, re); };

test('the untouched start fails every item, each with its way in', () => {
  const r = copy();
  says(describes, r, /^There's no `\.claude\/skills\/add-menu-item\/SKILL\.md` yet/);
  says(inMenu, r, /^`menu\.json` hasn't changed yet\. Run the skill on the chestnut loaf: `\/add-menu-item chestnut loaf`/);
  says(label, r, /^`menu\.json` hasn't changed yet/);
  says(tested, r, /^No test in `test\/` names the chestnut loaf yet/);
  // The recipe sheet gives the loaf at line 15, which every hint cites.
  assert.match(String(START['brief/recipe-sheet.md']).split('\n')[14], /^\| Chestnut loaf \| £4\.60 \|.*\| Gluten \(wheat\), milk \|$/);
});

test('the solution passes every item, and its description is the one the steps give', () => {
  passes(copy(DONE), i1.items);
  assert.match(SKILL, /^description: Adds a new item to the bakery's menu, such as a seasonal loaf, .* Not for changing an existing price, fixing an order total or changing how the back office looks\.$/m);
});

// Skill match lets a word of five letters or more differ by one letter, so
// a "prices" term would load the skill for the order total on any
// description that gives an item "its price". Neither request's terms, nor
// Questerm's lexicon classes they mirror, may hold a price word.
test("a description that names the item's price still skips the order total: no term is a price word", () => {
  const order = i1.PROBES.find((p) => !p.load);
  for (const term of order.terms) assert.doesNotMatch(term, /^(?:prices?|priced|pricy)$/, term);
  passes(copy({ ...DONE, [i1.SKILL]: described('Adds a new item to the menu with its price and allergens.') }), [describes]);
});

test('a second valid description, listing what it is for and what it is not for, passes', () => {
  passes(copy({ ...DONE, [i1.SKILL]: described(VALID_B) }), i1.items);
  const dont = "Use when Nadia asks to put a new item on the menu. Don't use it to fix order totals or change prices.";
  passes(copy({ ...DONE, [i1.SKILL]: described(dont) }), [describes]);
});

// Questerm's audit F30: a description that says what the skill adds in other
// words than "add" or "the menu" loads too, while a negated one still doesn't.
test('a description in its own words loads: a pastry on the product list, a loaf on the bakery\'s menu', () => {
  passes(copy({ ...DONE, [i1.SKILL]: described("Use when Nadia wants a new pastry listed on the website's product list. Not for fixing an order total.") }), [describes]);
  passes(copy({ ...DONE, [i1.SKILL]: described("Puts a new loaf or cake on the bakery's menu. Not for changing prices or fixing an order total.") }), [describes]);
  says(describes, copy({ ...DONE, [i1.SKILL]: described('Checks the order total. Not for new loaves, pastries or the menu.') }), /^The request "add the chestnut loaf" wouldn't load the skill/);
});

// Questerm's audit F07, F42 and F45 changed the rubric's rules, and Skill
// match reads a description by them: can't, cannot, won't, doesn't and
// shouldn't negate, a negation stops at "but" or "then", and a typo keeps
// the word's first letter.
test("Skill match's newer rules: can't and won't rule the order total out, a negation stops at but, and a typo keeps its first letter", () => {
  passes(copy({ ...DONE, [i1.SKILL]: described("Adds a new item to the menu. It can't fix order totals.") }), [describes]);
  passes(copy({ ...DONE, [i1.SKILL]: described("Adds a new item to the menu. Won't fix an order total or change a price.") }), [describes]);
  says(describes, copy({ ...DONE, [i1.SKILL]: described('Adds a new item to the menu, not prices but order totals.') }), /^The request "fix the order total" would load the skill: "Adds a new item to the menu, not prices but order totals" fits the order total too/);
  // "mixes" is one letter from "fixes", but not its first.
  passes(copy({ ...DONE, [i1.SKILL]: described('Mixes a new loaf into the menu.') }), [describes]);
});

test('files saved with Windows line ends pass the same way', () => {
  const crlf = Object.fromEntries(Object.entries(DONE).map(([p, t]) => [p, t.replace(/\n/g, '\r\n')]));
  passes(copy(crlf), i1.items);
});

test("the near miss: the loaf is right, but Claude's first description still loads for the order total", () => {
  const r = copy({ ...DONE, [i1.SKILL]: DRAFT });
  passes(r, [inMenu, label, tested]);
  says(describes, r, /^The request "fix the order total" would load the skill: "Use for any change to the menu or prices" fits the order total too\. Say the skill adds a new item to the menu, then say what it's not for in a sentence of its own, starting "Not for"\.$/);
});

test("Claude's first run kept: the chestnuts called tree nuts fail the menu and the label, while its own test passes", () => {
  const r = copy({ [i1.SKILL]: DRAFT, [i1.MENU]: FIRST_MENU, [LOAF_TEST_PATH]: FIRST_TEST });
  says(inMenu, r, /^The chestnut loaf's allergens in `menu\.json` include "tree nuts \(chestnuts\)" \(the item at line 53\)\. Chestnuts aren't one of the 14 tree nuts, and line 15 of `brief\/recipe-sheet\.md` gives gluten \(wheat\) and milk\.$/);
  says(label, r, /^The chestnut loaf's label would say "Contains: gluten \(wheat\), milk, tree nuts \(chestnuts\)", from `menu\.json` \(the item at line 53\)\. Line 15 of `brief\/recipe-sheet\.md` gives gluten \(wheat\) and milk\.$/);
  passes(r, [tested]);
});

test('the menu fixed by hand but its test left asserting tree nuts fails npm test, naming the test', () => {
  says(tested, copy({ ...DONE, [LOAF_TEST_PATH]: FIRST_TEST }), /^`npm test` fails: "the chestnut loaf costs £4\.60 and its label lists its allergens"/);
});

test('"Not for" reads to the end of its sentence, a bare "not" three words, and a sentence of its own starts afresh', () => {
  passes(copy({ ...DONE, [i1.SKILL]: described('Use to add new items to the menu, not for order totals.') }), [describes]);
  passes(copy({ ...DONE, [i1.SKILL]: described('Not for fixing the order total. Use it to add a seasonal item to the menu.') }), [describes]);
  // Ruling the order total out later doesn't take back a sentence that claims every change.
  says(describes, copy({ ...DONE, [i1.SKILL]: described('Use for any change to the menu or prices. Not for fixing the order total.') }), /^The request "fix the order total" would load the skill: "Use for any change to the menu or prices" fits the order total too/);
  // A bare "not" reaches three words: "fixing" is four after it.
  says(describes, copy({ ...DONE, [i1.SKILL]: described('Adds a new item to the menu, but not when someone is fixing the order total.') }), /would load the skill: "Adds a new item to the menu, but not when someone is fixing the order total" fits the order total too/);
  // A description that names fixing, not adding, misses the request it is for.
  says(describes, copy({ ...DONE, [i1.SKILL]: described('Fixes the order total.') }), /^The request "add the chestnut loaf" wouldn't load the skill: its description never says it adds an item to the menu/);
  // when_to_use is read as Skill match reads it, as a field of its own.
  says(describes, copy({ ...DONE, [i1.SKILL]: SKILL.replace('argument-hint:', 'when_to_use: When an order total looks wrong.\nargument-hint:') }), /"fix the order total" would load the skill: "When an order total looks wrong" fits the order total too/);
});

test('a name the folder lacks, no description, no frontmatter, or a skill that never loads on its own fails by name', () => {
  says(describes, copy({ ...DONE, [i1.SKILL]: SKILL.replace('name: add-menu-item', 'name: add-item') }), /names the skill `add-item`, so `\/add-menu-item` won't run it/);
  says(describes, copy({ ...DONE, [i1.SKILL]: SKILL.replace(/^description: .*\n/m, '') }), /has no `description:`/);
  says(describes, copy({ ...DONE, [i1.SKILL]: SKILL.replace('---\n\n#', 'disable-model-invocation: true\n---\n\n#') }), /never loads on its own/);
  says(describes, copy({ ...DONE, [i1.SKILL]: SKILL.replace(/^---\n/, '') }), /must start with its frontmatter/);
});

test("a price that isn't 460 in whole pence fails, a decimal by name", () => {
  says(inMenu, copy({ ...DONE, [i1.MENU]: swap('"price": 460', '"price": 4.6') }), /^The chestnut loaf costs 4\.6 in `menu\.json` \(the item at line 53\), a decimal\. Prices are whole pence, and line 15 of `brief\/recipe-sheet\.md` gives £4\.60, which is 460\.$/);
  const r = copy({ ...DONE, [i1.MENU]: swap('"price": 460', '"price": 450') });
  says(inMenu, r, /costs 450 in `menu\.json`.*gives £4\.60, which is 460 in whole pence/);
  says(label, r, /^The chestnut loaf's label would show £4\.50/);
});

test('allergens the sheet does not list, or one it does left out, fail', () => {
  says(inMenu, copy({ ...DONE, [i1.MENU]: swap(LOAF_ALLERGENS, LOAF_ALLERGENS.replace('"milk"', '"milk",\n        "eggs"')) }), /include "eggs" .* which line 15 of `brief\/recipe-sheet\.md` doesn't list/);
  says(inMenu, copy({ ...DONE, [i1.MENU]: swap(LOAF_ALLERGENS, LOAF_ALLERGENS.replace(',\n        "milk"', '')) }), /leave out milk\. Line 15 of `brief\/recipe-sheet\.md` gives gluten \(wheat\) and milk/);
  says(inMenu, copy({ ...DONE, [i1.MENU]: swap(LOAF_ALLERGENS, LOAF_ALLERGENS.replace(/"allergens": \[[^\]]*\],\n {6}/, '')) }), /has no list of allergens/);
  // The sheet's own capital letter reads the same.
  passes(copy({ ...DONE, [i1.MENU]: swap('"gluten (wheat)",\n        "milk"\n', '"Gluten (wheat)",\n        "milk"\n') }), [inMenu, label]);
});

test('the label fails on a loaf with no keepsDays, naming what it would print', () => {
  const r = copy({ ...DONE, [i1.MENU]: swap(LOAF_ALLERGENS, LOAF_ALLERGENS.replace(',\n      "keepsDays": 3', '')) });
  passes(r, [inMenu]);
  says(label, r, /^The chestnut loaf's label would say "Best eaten within undefined days", from `keepsDays` in `menu\.json` \(the item at line 53\)\. Nadia says it keeps 3 days/);
});

test('a loaf with another id, among the extras, or twice, fails with where it is', () => {
  says(inMenu, copy({ ...DONE, [i1.MENU]: swap('"id": "chestnut-loaf"', '"id": "chestnut"') }), /gives the chestnut loaf the id `chestnut`.*as `chestnut-loaf`/);
  const twice = swap('    {\n      "id": "butter-croissant"', `${LOAF}    {\n      "id": "butter-croissant"`);
  says(inMenu, copy({ ...DONE, [i1.MENU]: twice }), /has the chestnut loaf 2 times \(lines 53 and 65\)/);
  says(label, copy({ ...DONE, [i1.MENU]: twice }), /has the chestnut loaf 2 times/);
  const extra = swap(LOAF, '').replace('  "extras": [\n', `  "extras": [\n${LOAF}`);
  says(inMenu, copy({ ...DONE, [i1.MENU]: extra }), /is among the extras in `menu\.json` \(line \d+\)/);
});

test('a menu that is missing or no longer JSON fails with the way back', () => {
  says(inMenu, copy(DONE, [i1.MENU]), /^`menu\.json` is missing\. Reset this step/);
  says(label, copy({ ...DONE, [i1.MENU]: swap('"price": 460,', '"price": 460') }), /^`menu\.json` isn't valid JSON any more: the problem is on line 57/);
});

test("no test naming the loaf, or a project whose tests fail, fails the test item", () => {
  says(tested, copy({ [i1.SKILL]: SKILL, [i1.MENU]: MENU }), /^No test in `test\/` names the chestnut loaf yet/);
  // Another test broken by the change fails it too, by name.
  const r = copy({ ...DONE, 'test/menu.test.js': `${START['test/menu.test.js']}\ntest('nothing new', () => { throw new Error('a new item'); });\n` });
  says(tested, r, /^`npm test` fails: "nothing new" \(test\/menu\.test\.js:\d+:\d+\): Error: a new item\.$/);
});
