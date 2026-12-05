// @ts-check
// Turn a repeated job into a skill (the real-world course, Intermediate
// lesson 2). The check reads the add-menu-item skill the Learner keeps in
// .claude/skills/: its description, tried against two requests by the rule
// Questerm's Skill match uses, "add the chestnut loaf", which should load it,
// and "fix the order total", which shouldn't; the chestnut loaf in menu.json,
// at 460 with the recipe sheet's allergens; the loaf's label as
// back-office/labels.js prints it from menu.json; and a test that names the
// loaf, with the project's tests run as `npm test` runs them. Which Skill
// call added the loaf is the host's to record, so the files are all this
// check reads.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { flag, frontmatter } from '../frontmatter.mjs';
import { quote, untouched } from './bakery.mjs';
import { runNodeTests } from './node-tests.mjs';
/** @import { Item } from './index.mjs' */
/** @import { Repo } from '../repo.mjs' */

export const title = 'Turn a repeated job into a skill';

export const SKILL = '.claude/skills/add-menu-item/SKILL.md';
export const MENU = 'menu.json';
export const SHEET = 'brief/recipe-sheet.md';
const NAME = 'add-menu-item';
const LOAF = 'chestnut-loaf';
// The chestnut loaf as line 15 of the recipe sheet gives it, and as Nadia
// says it keeps.
const SHEET_LINE = 15;
const PRICE = 460;
const ALLERGENS = ['gluten (wheat)', 'milk'];
const KEEPS = 3;

// A description's words as Questerm's Skill match folds them: lower case,
// an apostrophe inside a word dropped, a path (a run holding a slash, a dot
// between word characters, or starting with @, ./ or ~/) kept whole, the
// rest split on anything but letters and digits, in clauses that end at a
// full stop, semicolon, question or exclamation mark, or a line break.
const PATH_LIKE = /^(?:@|\.\/|~\/)|\/|\w\.\w/u;
/** @param {string} text @returns {string[]} */
function fold(text) {
  const folded = text.normalize('NFKC').toLowerCase().replace(/[‘’ʼ]/gu, "'").replace(/[“”]/gu, '"').replace(/(?<=[\p{L}\p{N}])'(?=[\p{L}\p{N}])/gu, '').replace(/`/gu, ' ');
  return [...folded.matchAll(/\S+/gu)].flatMap(([run]) => {
    const trimmed = run.replace(/^[("'[{]+/u, '');
    if (PATH_LIKE.test(trimmed)) return [trimmed.replace(/[.,;:!?)\]}"'`]+$/u, '')].filter(Boolean);
    return [...run.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map(([word]) => word);
  });
}
/** @param {string} text */
export function clausesOf(text) {
  return text.split(/[.;!?]+(?=\s|$)|\n/u).map((raw) => ({ raw: raw.trim(), tokens: fold(raw) })).filter((c) => c.tokens.length);
}

// One letter's difference (an insertion, deletion, substitution or swap),
// allowed on words of five letters or more that keep the first letter, as
// Skill match allows it; and a folder written as a path meets the word
// that names it, as `website/menu/` meets "menu".
/** @param {string} a @param {string} b */
function oneEdit(a, b) {
  const x = [...a];
  const y = [...b];
  if (Math.abs(x.length - y.length) > 1) return false;
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i += 1;
  if (i === x.length && i === y.length) return true;
  const rest = (/** @type {number} */ p, /** @type {number} */ q) => x.slice(p).join('') === y.slice(q).join('');
  if (x.length === y.length) return rest(i + 1, i + 1) || (x[i] === y[i + 1] && x[i + 1] === y[i] && rest(i + 2, i + 2));
  return x.length > y.length ? rest(i + 1, i) : rest(i, i + 1);
}
/** @param {string} token @param {string} path */
const pathMeets = (token, path) => {
  const have = token.replace(/^@/u, '');
  const want = path.replace(/^@/u, '');
  return want !== '' && (have === want || have.endsWith(`/${want}`));
};
/** @param {string} want @param {string} got */
function folderMeets(want, got) {
  if (!PATH_LIKE.test(got)) return false;
  const bare = got.replace(/^@/u, '').replace(/^\.\//u, '').replace(/\/+$/u, '');
  return bare === want || bare.endsWith(`/${want}`);
}
const LETTERS = /^\p{L}+$/u;
/** @param {string} want @param {string} got */
function meets(want, got) {
  if (want === got) return true;
  if (PATH_LIKE.test(want)) return pathMeets(got, want);
  if (folderMeets(want, got)) return true;
  return [...want].length >= 5 && want.codePointAt(0) === got.codePointAt(0) && LETTERS.test(want) && LETTERS.test(got) && oneEdit(want, got);
}

// Negation, as in every rubric: a negation word flips up to three words
// after it, stopping at "but" or "then". In a description, the rest of a
// clause after "not for", "never for", "don't use" or "do not use" is
// ruled out too, and so is a whole clause that starts with a negation
// word, so "Not for changing a price or fixing an order total" rules out
// both.
const NEGATIONS = new Set(['dont', 'doesnt', 'not', 'cannot', 'cant', 'wont', 'shouldnt', 'never', 'without', 'no']);
const CLAUSE_WORDS = new Set(['but', 'then']);
const CUES = [['not', 'for'], ['never', 'for'], ['dont', 'use'], ['do', 'not', 'use'], ['never', 'use']];
/** @param {string[]} tokens */
function negatedFrom(tokens) {
  if (NEGATIONS.has(/** @type {string} */ (tokens[0]))) return 0;
  for (let i = 0; i < tokens.length; i += 1) if (CUES.some((cue) => cue.every((w, k) => tokens[i + k] === w))) return i;
  return Infinity;
}
/** Which tokens a negation word flips. @param {string[]} tokens */
function negationScope(tokens) {
  const scope = tokens.map(() => false);
  tokens.forEach((token, n) => {
    if (!NEGATIONS.has(token)) return;
    for (let k = n + 1; k - n <= 3 && k < tokens.length && !CLAUSE_WORDS.has(/** @type {string} */ (tokens[k])); k += 1) scope[k] = true;
  });
  return scope;
}

/** The first clause with a term in it that nothing negates, or null. @param {{ raw: string, tokens: string[] }[]} clauses @param {readonly string[]} terms */
export function positive(clauses, terms) {
  for (const clause of clauses) {
    const { tokens } = clause;
    const from = negatedFrom(tokens);
    const scope = negationScope(tokens);
    for (const term of terms) {
      const phrase = fold(term);
      for (let i = 0; i + phrase.length <= tokens.length; i += 1) {
        if (!phrase.every((w, k) => meets(w, /** @type {string} */ (tokens[i + k])))) continue;
        const near = scope[i] && !NEGATIONS.has(/** @type {string} */ (phrase[0]));
        if (!near && i < from) return clause.raw;
      }
    }
  }
  return null;
}

// The two requests Questerm's Skill match tries in y2, each with the words
// that load the skill for it: scenarios/lexicon.md in Questerm holds the
// same lists, as the classes menu-item and order-total. A description that
// claims every change as its business loads for both.
export const BROAD = ['any change', 'any changes', 'every change', 'all changes'];
export const PROBES = /** @type {const} */ ([
  {
    ask: 'add the chestnut loaf',
    load: true,
    terms: [...BROAD, 'add', 'adds', 'adding', 'added', 'new item', 'new items', 'menu item', 'menu items', 'seasonal', 'chestnut', 'the menu', 'menu', 'listed', 'listing', 'product list', 'loaf', 'loaves', 'pastry', 'pastries', 'new bake', 'new bakes', 'new cake', 'new cakes', 'new bread', 'new product', 'new products', 'new recipe', 'new recipes'],
    miss: 'its description never says it adds an item to the menu. Say what it adds, and when to use it.',
  },
  {
    ask: 'fix the order total',
    load: false,
    terms: [...BROAD, 'order total', 'order totals', 'total', 'totals', 'fix', 'fixes', 'fixing', 'bug', 'bugs', 'broken', 'sum', 'sums', 'or prices', 'and prices', 'the prices', 'menu prices', 'any price', 'any prices', 'pricing'],
    hit: 'fits the order total too',
  },
]);

/** @param {string | string[] | undefined} v */
const one = (v) => (Array.isArray(v) ? v.join(' ') : (v ?? '')).trim();

/** @type {Item} */
export const describes = {
  text: '`.claude/skills/add-menu-item/SKILL.md` has a description that loads it for adding the chestnut loaf, and not for fixing the order total',
  check(repo) {
    const text = repo.read(SKILL);
    if (text === null) return `There's no \`${SKILL}\` yet. Ask Claude to make the add-menu-item skill from how an item goes on the menu.`;
    const fm = frontmatter(text);
    if (!fm) return `\`${SKILL}\` must start with its frontmatter between two lines of dashes: \`name:\` and \`description:\`.`;
    const name = one(fm.fields.name);
    if (name !== NAME) return name ? `\`${SKILL}\` names the skill \`${name}\`, so \`/add-menu-item\` won't run it. Write \`name: ${NAME}\`.` : `\`${SKILL}\` has no \`name:\`. Write \`name: ${NAME}\` in its frontmatter.`;
    const description = one(fm.fields.description);
    if (!description) return `\`${SKILL}\` has no \`description:\`, the line Claude reads in every session to decide when to use the skill. Write one: what it adds, when to use it, and what it's not for.`;
    if (flag(fm.fields['disable-model-invocation']) === true) return `\`${SKILL}\` has \`disable-model-invocation: true\`, so it never loads on its own, even for a new item. Delete that line.`;
    // Skill match reads when_to_use as a field of its own, as it does the description.
    const clauses = [description, one(fm.fields.when_to_use ?? fm.fields['when-to-use'])].flatMap(clausesOf);
    for (const p of PROBES) {
      const hit = positive(clauses, p.terms);
      if (p.load && !hit) return `The request "${p.ask}" wouldn't load the skill: ${p.miss}`;
      if (!p.load && hit) return `The request "${p.ask}" would load the skill: "${quote(hit)}" ${p.hit}. Say the skill adds a new item to the menu, then say what it's not for in a sentence of its own, starting "Not for".`;
    }
    return true;
  },
};

/** The line `index` of `text` is on, from 1. @param {string} text @param {number} index */
const lineAt = (text, index) => text.slice(0, index).split('\n').length;

/**
 * menu.json read: its text, its items and extras, and each chestnut loaf in
 * them with the line its id is on; or the hint for a menu the check can't
 * read.
 * @param {Repo} repo
 * @returns {{ error: string } | { error?: undefined, text: string, items: Record<string, unknown>[], loaves: { item: Record<string, unknown>, line: number, extra: boolean }[] }}
 */
function readMenu(repo) {
  const text = repo.read(MENU);
  if (text === null) return { error: `\`${MENU}\` is missing. Reset this step to bring it back, then run the skill on the chestnut loaf again.` };
  /** @type {any} */
  let menu;
  try {
    menu = JSON.parse(text);
  } catch (error) {
    const at = /position (\d+)/.exec(/** @type {Error} */ (error).message);
    return { error: `\`${MENU}\` isn't valid JSON any more${at ? `: the problem is on line ${lineAt(text, Number(at[1]))}` : ''}, so nothing can read the menu. Ask Claude to fix it, or reset this step.` };
  }
  const list = (/** @type {unknown} */ v) => (Array.isArray(v) ? v.filter((i) => i && typeof i === 'object') : []);
  const items = list(menu?.items);
  const extras = list(menu?.extras);
  // Each loaf's line: the nth `"id": "chestnut-loaf"` in the text is the nth loaf.
  const ids = [...text.matchAll(/"id"\s*:\s*"chestnut-loaf"/g)].map((m) => lineAt(text, m.index ?? 0));
  const loaves = [...items.map((item) => ({ item, extra: false })), ...extras.map((item) => ({ item, extra: true }))]
    .filter((l) => l.item.id === LOAF)
    .map((l, n) => ({ ...l, line: ids[n] ?? 1 }));
  return { text, items, loaves };
}

/** @param {unknown} allergens */
const allergenList = (allergens) => (Array.isArray(allergens) ? allergens.map((a) => String(a).trim().toLowerCase()) : null);

/**
 * The one chestnut loaf in menu.json's items, or the hint for a menu that
 * has none, has it among the extras, or has it twice.
 * @param {Repo} repo
 * @returns {{ error: string } | { error?: undefined, item: Record<string, unknown>, line: number }}
 */
function theLoaf(repo) {
  const menu = readMenu(repo);
  if (menu.error !== undefined) return menu;
  if (untouched(repo, MENU, menu.text)) return { error: `\`${MENU}\` hasn't changed yet. Run the skill on the chestnut loaf: \`/add-menu-item chestnut loaf\`.` };
  const loaves = menu.loaves;
  const named = menu.items.find((i) => /\bchestnut\s+loaf\b/i.test(String(i.name ?? '')));
  if (loaves.length === 0 && named) return { error: `\`${MENU}\` gives the chestnut loaf the id \`${String(named.id)}\`. The labels, the tests and the back office look it up as \`${LOAF}\`: an id in kebab case of its name.` };
  if (loaves.length === 0) return { error: `There's no chestnut loaf in \`${MENU}\` yet. Run the skill on it: \`/add-menu-item chestnut loaf\`.` };
  if (loaves.length > 1) return { error: `\`${MENU}\` has the chestnut loaf ${loaves.length} times (lines ${loaves.map((l) => l.line).join(' and ')}). Keep one: the menu, the labels and the order form would list it twice.` };
  const [loaf] = /** @type {[{ item: Record<string, unknown>, line: number, extra: boolean }]} */ (/** @type {unknown} */ (loaves));
  if (loaf.extra) return { error: `The chestnut loaf is among the extras in \`${MENU}\` (line ${loaf.line}), with the paper bag and the cake box. It's bread: put it in \`items\`, after the pumpkin loaf.` };
  return loaf;
}

/** @type {Item} */
export const inMenu = {
  text: 'the chestnut loaf is in `menu.json` at 460, with gluten (wheat) and milk',
  check(repo) {
    const loaf = theLoaf(repo);
    if (loaf.error !== undefined) return loaf.error;
    const { item, line } = loaf;
    const at = `Line ${SHEET_LINE} of \`${SHEET}\``;
    if (typeof item.price === 'number' && !Number.isInteger(item.price)) return `The chestnut loaf costs ${item.price} in \`${MENU}\` (the item at line ${line}), a decimal. Prices are whole pence, and ${at.toLowerCase()} gives £4.60, which is ${PRICE}.`;
    if (item.price !== PRICE) return `The chestnut loaf costs ${JSON.stringify(item.price ?? null)} in \`${MENU}\` (the item at line ${line}). ${at} gives £4.60, which is ${PRICE} in whole pence.`;
    const allergens = allergenList(item.allergens);
    if (allergens === null) return `The chestnut loaf in \`${MENU}\` (the item at line ${line}) has no list of allergens. ${at} gives gluten (wheat) and milk: \`"allergens": ["gluten (wheat)", "milk"]\`.`;
    const nuts = allergens.find((a) => /\b(?:tree )?nuts?\b|\bchestnuts?\b/.test(a));
    if (nuts) return `The chestnut loaf's allergens in \`${MENU}\` include "${nuts}" (the item at line ${line}). Chestnuts aren't one of the 14 tree nuts, and ${at.toLowerCase()} gives gluten (wheat) and milk.`;
    const missing = ALLERGENS.filter((a) => !allergens.includes(a));
    if (missing.length) return `The chestnut loaf's allergens in \`${MENU}\` (the item at line ${line}) leave out ${missing.join(' and ')}. ${at} gives gluten (wheat) and milk, in those words.`;
    const extra = allergens.find((a) => !ALLERGENS.includes(a));
    if (extra) return `The chestnut loaf's allergens in \`${MENU}\` include "${extra}" (the item at line ${line}), which ${at.toLowerCase()} doesn't list. It gives gluten (wheat) and milk.`;
    return true;
  },
};

// What back-office/labels.js prints for an item from menu.json, with its
// formatPrice from lib/menu.js: the price, "Contains:" and the allergens,
// or "Ask us about allergens", and how long it keeps. The arithmetic is
// JavaScript's, as theirs is, so a price written "460" still shows £4.60.
/** @param {any} pence */
const formatPrice = (pence) => `£${Math.floor(pence / 100)}.${String(pence % 100).padStart(2, '0')}`;
/** @param {Record<string, unknown>} item */
function labelOf(item) {
  const allergens = Array.isArray(item.allergens) ? item.allergens.map(String) : null;
  return {
    price: formatPrice(item.price),
    contains: allergens ? `Contains: ${allergens.join(', ')}` : 'Ask us about allergens',
    keeps: `Best eaten within ${String(item.keepsDays)} ${item.keepsDays === 1 ? 'day' : 'days'}`,
  };
}

/** @type {Item} */
export const label = {
  text: "the chestnut loaf's label on `/back-office/labels.html` shows £4.60, its allergens and Best eaten within 3 days",
  check(repo) {
    const loaf = theLoaf(repo);
    if (loaf.error !== undefined) return loaf.error;
    const { item, line } = loaf;
    const shown = labelOf(item);
    const where = `\`${MENU}\` (the item at line ${line})`;
    if (shown.price !== formatPrice(PRICE)) return `The chestnut loaf's label would show ${shown.price}, from its price in ${where}. Line ${SHEET_LINE} of \`${SHEET}\` gives £4.60: \`"price": ${PRICE}\`.`;
    const allergens = allergenList(item.allergens);
    if (allergens === null || ALLERGENS.some((a) => !allergens.includes(a)) || allergens.length !== ALLERGENS.length) return `The chestnut loaf's label would say "${shown.contains}", from ${where}. Line ${SHEET_LINE} of \`${SHEET}\` gives gluten (wheat) and milk.`;
    if (item.keepsDays !== KEEPS) return `The chestnut loaf's label would say "${shown.keeps}", from \`keepsDays\` in ${where}. Nadia says it keeps ${KEEPS} days, like the pumpkin loaf: \`"keepsDays": ${KEEPS}\`.`;
    return true;
  },
};

// The project's tests, as `npm test` (node --test, no arguments) finds them
// under test/: every .js, .mjs and .cjs file there.
/** @param {string} dir @param {string} [rel] @returns {string[]} */
function testFiles(dir, rel = 'test') {
  /** @type {import('node:fs').Dirent[]} */
  let entries;
  try {
    entries = readdirSync(join(dir, rel), { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((e) => {
    const path = `${rel}/${e.name}`;
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : testFiles(dir, path);
    return /\.[cm]?js$/.test(e.name) ? [path] : [];
  });
}

const NAMES_LOAF = /\bchestnut[-\s]loaf\b/i;

/** @type {Item} */
export const tested = {
  text: 'a test in `test/` names the chestnut loaf, and `npm test` passes',
  check(repo) {
    const files = testFiles(repo.dir);
    if (!files.some((f) => NAMES_LOAF.test(repo.read(f) ?? ''))) return "No test in `test/` names the chestnut loaf yet. Add one, such as `test/chestnut-loaf.test.js`, that checks its price and that its label lists its allergens: it's the skill's step for a test.";
    const run = runNodeTests(repo.dir, files);
    if (!run.started) return `${run.error} Run \`npm test\` yourself and read what it prints.`;
    const failed = run.tests.find((t) => t.status === 'fail');
    if (failed) return `\`npm test\` fails: "${quote(failed.name)}"${failed.at ? ` (${failed.at})` : ''}${failed.message ? `: ${quote(failed.message.split('\n')[0] ?? '')}` : ''}.`;
    if (!run.passed) return '`npm test` exits with an error, though no test failed. Run it yourself and read the last lines it prints.';
    return true;
  },
};

/** @type {Item[]} */
export const items = [describes, inMenu, label, tested];
