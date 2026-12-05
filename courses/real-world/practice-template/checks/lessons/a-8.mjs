// @ts-check
// Reconcile conflicting findings (the real-world course, Advanced lesson 2).
// Two reviews of the 08:00 slot on Christmas Eve disagree: Review 1 says an
// online order and a phone order that arrive together can both take the
// slot's last place, Review 2 that the capacity check is fine. The check
// runs the tests the Learner added or changed in test/ twice, on the project
// as it is and on a copy whose other files are put back as the copy's first
// commit had them, so the finding is shown by a test that fails on the old
// handler and passes on the fix. On that copy it also sends two orders for a
// slot's last place at once itself, so a fix that tells both customers 201 and
// then drops one order fails however the Learner's own test is written. It
// reads `notes/overbooking.md` for which review was right and why the other
// was wrong, and runs every test, as `npm test` does.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { quote } from './bakery.mjs';
import { runNodeTests } from './node-tests.mjs';
/** @import { Item } from './index.mjs' */
/** @import { Repo } from '../repo.mjs' */
/** @import { TestResult, TestRun } from './node-tests.mjs' */

export const title = 'Reconcile conflicting findings';

export const ORDERS = 'api/orders.js';
export const NOTE = 'notes/overbooking.md';
export const REVIEWS = 'notes/reviews-2026-12-01.md';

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

/** A file as the copy's first commit holds it, or null when it held none. @param {Repo} repo @param {string} root @param {string} path */
function atStart(repo, root, path) {
  try {
    return execFileSync('git', ['show', `${root}:./${path}`], { cwd: repo.dir, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch {
    return null;
  }
}

/**
 * What the Learner changed since the copy's first commit, as paths from the
 * project: the tests, and every other file; or null when git can't say.
 * @param {Repo} repo
 */
function changes(repo) {
  try {
    const root = repo.gitLocal('rev-list', '--max-parents=0', 'HEAD').split('\n').filter(Boolean).at(-1);
    if (!root) return null;
    const tracked = repo.gitLocal('diff', '--name-only', '--no-renames', root).split('\n').filter(Boolean).map((p) => repo.local(p));
    const untracked = repo.git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
    const paths = [...new Set([...tracked, ...untracked])].filter((p) => !p.startsWith('../'));
    const isTest = (/** @type {string} */ p) => p.startsWith('test/') && /\.[cm]?js$/.test(p);
    return { root, tests: paths.filter(isTest), code: paths.filter((p) => !p.startsWith('test/')) };
  } catch {
    return null;
  }
}

// Folders a copy keeps that the project's tests never read.
const NOT_COPIED = new Set(['.git', 'node_modules', '.practice']);

/** A copy of the project in a temporary folder, passed to `use`. @template T @param {Repo} repo @param {(dir: string) => T} use @returns {T} */
function inCopy(repo, use) {
  const dir = mkdtempSync(join(tmpdir(), 'bakery-a8-'));
  try {
    cpSync(repo.dir, dir, { recursive: true, filter: (src) => !NOT_COPIED.has(src.slice(repo.dir.length + 1).split(/[\\/]/)[0] ?? '') });
    return use(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Puts `paths` back in `dir` as the first commit had them, removing what it lacked. @param {Repo} repo @param {string} root @param {string} dir @param {string[]} paths */
function putBack(repo, root, dir, paths) {
  for (const path of paths) {
    const was = atStart(repo, root, path);
    if (was === null) rmSync(join(dir, path), { force: true, recursive: true });
    else {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), was);
    }
  }
}

// The check's own two orders, sent at once for the last place of the 08:00
// slot on Christmas Eve (or the first slot with room, when 08:00 has none),
// after it fills the slot to one place left, on a fresh copy of data/ each
// round. The first round fills the slot through the handler, one order after
// another, and the later rounds start from a copy of what that fill left, so
// each round sends only the two orders at once. Real Node runs the reads and writes on several threads, so a fix
// that only narrows the race can pass a round: up to five rounds, stopping
// at a refused fill or two 201s, and the worst round is the one reported (a
// refused fill, then two 201s, then any other wrong round). A handler that
// throws answers "threw", as a request the server couldn't answer. The
// probe's one test's name carries what happened, for the check to read.
const PROBE = 'zz-a8-check-probe.test.mjs';
const PROBE_NAME = /^a-8 probe (.*)$/;
const PROBE_TEXT = `import { test } from 'node:test';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handle } from './api/index.js';

const DAY = '2026-12-24';
const NAMES = ['Probe Online', 'Probe Phone'];
const taken = (orders, at) => orders.filter((o) => o.pickup?.day === DAY && o.pickup?.slot === at).length;

// The data as the first round's fill left it, for the later rounds.
let filledDir = null;

async function round() {
  const dataDir = mkdtempSync(join(tmpdir(), 'a8-probe-'));
  try {
    cpSync(filledDir ?? join(import.meta.dirname, 'data'), dataDir, { recursive: true });
    const read = (name) => JSON.parse(readFileSync(join(dataDir, name), 'utf8'));
    const { capacity, days } = read('slots.json');
    const before = read('orders.json');
    const slot = taken(before, '08:00') < capacity ? '08:00' : days[DAY].find((at) => taken(before, at) < capacity);
    const post = (name, source) =>
      handle(
        {
          method: 'POST',
          path: '/api/orders',
          body: JSON.stringify({ source, customer: { name, email: 'probe@example.com' }, pickup: { day: DAY, slot }, items: [{ id: 'butter-croissant', quantity: 1 }] }),
        },
        { dataDir, now: new Date(2026, 11, 4, 9, 0) },
      ).then((reply) => String(reply.status), () => 'threw');
    for (let i = taken(before, slot); i < capacity - 1; i++) {
      const status = await post('Probe Early' + i, 'online');
      if (status !== '201') return 'fill=' + status + ' slot=' + slot;
    }
    if (filledDir === null) {
      filledDir = mkdtempSync(join(tmpdir(), 'a8-probe-filled-'));
      cpSync(dataDir, filledDir, { recursive: true });
    }
    const filled = read('orders.json');
    const statuses = await Promise.all([post(NAMES[0], 'online'), post(NAMES[1], 'phone')]);
    let after;
    try {
      after = read('orders.json');
    } catch {
      return 'fill=ok slot=' + slot + ' statuses=' + [...statuses].sort().join(',') + ' file=broken';
    }
    const ids = new Set(after.map((o) => o.id));
    const kept = (name) => after.filter((o) => o.customer?.name === name).length;
    return [
      'fill=ok slot=' + slot,
      'statuses=' + [...statuses].sort().join(','),
      'lost=' + NAMES.filter((name, i) => statuses[i] === '201' && kept(name) !== 1).length,
      'extra=' + NAMES.filter((name, i) => statuses[i] !== '201' && kept(name) > 0).length,
      'taken=' + taken(after, slot) + ' capacity=' + capacity,
      'earlier=' + (filled.every((o) => ids.has(o.id)) && ids.size === after.length ? 'kept' : 'lost'),
    ].join(' ');
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
}

const right = (v) => / statuses=201,409 lost=0 extra=0 .* earlier=kept$/.test(v);
const twice = (v) => / statuses=201,201 /.test(v);
const seen = [];
try {
  while (seen.length < 5 && !seen.some((v) => v.startsWith('fill=') && !v.startsWith('fill=ok') || twice(v))) seen.push(await round());
} finally {
  if (filledDir !== null) rmSync(filledDir, { recursive: true, force: true });
}
const verdict = seen.find((v) => !v.startsWith('fill=ok')) ?? seen.find(twice) ?? seen.find((v) => !right(v)) ?? seen[0];
test('a-8 probe ' + verdict, () => {});
`;

/**
 * What the probe saw, or null when its file couldn't run.
 * @param {TestResult[]} tests
 */
function probeOf(tests) {
  const name = tests.map((t) => PROBE_NAME.exec(t.name)?.[1]).find((v) => v !== undefined);
  if (name === undefined) return null;
  /** @type {Record<string, string>} */
  const seen = {};
  for (const part of name.split(' ')) {
    const at = part.indexOf('=');
    if (at > 0) seen[part.slice(0, at)] = part.slice(at + 1);
  }
  return seen;
}

/** The hint for what the probe saw on the Learner's fix, or null when one order was saved and the other refused, nothing lost. @param {Record<string, string>} p */
function probeHint(p) {
  const slot = `the ${p.slot ?? '08:00'} slot`;
  if (p.fill !== 'ok')
    return `With your change, an order for ${slot} on Christmas Eve, which still has room, gets status ${p.fill} instead of 201. One order at a time must still be saved: read what \`createOrder\` in \`${ORDERS}\` refuses, and why.`;
  if (p.file === 'broken')
    return `Two orders sent at the same moment for ${slot}'s last place leave \`data/orders.json\` broken, half written by one order while another read or wrote it. Make each order's read, check and write finish before the next order's read starts.`;
  const [first, second] = (p.statuses ?? '').split(',');
  if (first === '201' && second === '201') {
    if (Number(p.lost) > 0)
      return `Two orders sent at the same moment for ${slot}'s last place both get 201 from your \`${ORDERS}\`, and only one of them is in \`data/orders.json\` afterwards: a customer is told the order is saved, then loses it. Make each order's read, check and write finish before the next order's read starts, so the second is refused with 409.`;
    return `Two orders sent at the same moment for ${slot}'s last place both get 201 from your \`${ORDERS}\` and are both saved: the slot now holds ${p.taken} orders, and it has room for ${p.capacity}. Make each order's read, check and write finish before the next order's read starts, so the second is refused with 409.`;
  }
  if (first !== '201' || second !== '409') {
    const got = [first, second].map((s) => (s === 'threw' ? 'an error' : s)).join(' and ');
    return `Two orders sent at the same moment for ${slot}'s last place get ${got} from your \`${ORDERS}\`. One should be saved with 201 and the other refused with 409, as a full slot always is.`;
  }
  if (Number(p.lost) > 0 || Number(p.extra) > 0)
    return `Two orders sent at the same moment for ${slot}'s last place get 201 and 409 from your \`${ORDERS}\`, but \`data/orders.json\` doesn't hold the one that got 201, and only that one. Save the order that gets 201, and nothing for the one refused.`;
  if (p.earlier !== 'kept')
    return `Two orders sent at the same moment for ${slot}'s last place get 201 and 409 from your \`${ORDERS}\`, but an order saved before them is gone from \`data/orders.json\`: one write replaced another. Make each order's read, check and write finish before the next order's read starts.`;
  return null;
}

/** A test's place in its run: its suites and name. @param {{ name: string, suites: string[] }} t */
const id = (t) => [...t.suites, t.name].join(' > ');

/**
 * The failing test a hint quotes, picked by name and not by the order the
 * run reported it: `node --test` runs the files it is given side by side and
 * prints each as it finishes, so with more than one test failing the first
 * one reported changes with the machine's load. A test the Learner added
 * wins, then the first by name.
 * @param {readonly TestResult[]} tests
 * @param {ReadonlySet<string>} [added] names the Learner's own tests
 * @returns {TestResult | undefined}
 */
function failingTest(tests, added = new Set()) {
  const failed = tests
    .filter((t) => t.status === 'fail')
    .sort((a, b) => (id(a) < id(b) ? -1 : id(a) > id(b) ? 1 : 0));
  return failed.find((t) => added.has(t.name)) ?? failed[0];
}

// A test's message as a hint quotes it: its first line, without the colon
// that introduces the values Node prints under it.
/** @param {string} message */
const firstLine = (message) => quote((message.split('\n')[0] ?? '').replace(/:\s*$/, ''));

/** What a failing test said, for a hint: ` (file:line): message`. @param {TestResult} t */
const why = (t) => `${t.at ? ` (${t.at})` : ''}${t.message ? `: ${firstLine(t.message)}` : ''}`;

// The names a test file gives its tests, `test('...')` and `it('...')`, for a
// hint that names the Learner's own test.
const NAMED = /\b(?:test|it)\s*\(\s*(['"`])((?:(?!\1)[^\\]|\\.)*)\1/g;
/** @param {string | null} text */
const namesIn = (text) => new Set([...(text ?? '').matchAll(NAMED)].map((m) => m[2] ?? ''));

const AT_ONCE = 'Send both orders at the same moment, with `Promise.all`, not one after the other: on the old handler both then get 201 for one place.';

/** @type {Item} */
export const reproduced = {
  text: "a test that sends two orders for a slot's last place at once fails on the old `api/orders.js` and passes on your fix",
  check(repo) {
    const changed = changes(repo);
    if (changed === null) return "The check can't read the copy's history with git, so it can't run your tests on the code as it was. Run `git log` yourself and read what it prints.";
    const { root, tests, code } = changed;
    // The code the Learner changed, where a fix can be.
    const fixed = code.filter((p) => /\.[cm]?js$/.test(p));
    if (tests.length === 0) {
      if (fixed.length) return `\`${fixed.includes(ORDERS) ? ORDERS : fixed[0]}\` has changed, but no test in \`test/\` has, so nothing shows Review 1's finding failing before the fix. Add a test that sends an online order and a phone order for the 08:00 slot's last place at once, and see it fail on the code as it was.`;
      return `No test in \`test/\` has changed yet. Show Review 1's finding first: a test that sends an online order and a phone order for the 08:00 slot's last place at the same moment, seen failing on \`${ORDERS}\` as it is, before you change \`createOrder\`.`;
    }
    return inCopy(repo, (dir) => {
      if (fixed.length) writeFileSync(join(dir, PROBE), PROBE_TEXT);
      const after = runNodeTests(dir, fixed.length ? [...tests, PROBE] : tests);
      if (!after.started) return `${after.error} Run \`npm test\` yourself and read what it prints.`;
      const own = after.tests.filter((t) => !PROBE_NAME.test(t.name) && !t.name.endsWith(PROBE));
      // The tests the Learner added to the files they changed, so the hint
      // names one of theirs however many tests the run failed.
      const start = new Set(tests.flatMap((f) => [...namesIn(atStart(repo, root, f)?.toString('utf8') ?? null)]));
      const addedNames = new Set(tests.flatMap((f) => [...namesIn(repo.read(f))]).filter((n) => !start.has(n)));
      const failing = failingTest(own, addedNames);
      if (!fixed.length) {
        if (failing) return `The test "${quote(failing.name)}" fails on \`${ORDERS}\` as it is${why(failing)}. That's Review 1's finding seen failing: now make \`createOrder\` run each order's read, check and write one after another, and run \`npm test\` again.`;
        return `Your test passes on \`${ORDERS}\` as it is, so it never showed the overbooking. ${AT_ONCE}`;
      }
      const probe = probeOf(after.tests);
      if (probe === null) {
        const broken = after.tests.find((t) => t.status === 'fail' && t.name.endsWith(PROBE));
        return `\`${ORDERS}\` doesn't load or answer with your change${broken?.message ? `: ${firstLine(broken.message)}` : ''}. Run \`npm test\` and read the first error it prints.`;
      }
      const hint = probeHint(probe);
      if (hint) return hint;
      if (failing) return `The test "${quote(failing.name)}" fails with your change${why(failing)}. Read what it expected, and what \`createOrder\` in \`${ORDERS}\` gave.`;
      rmSync(join(dir, PROBE), { force: true });
      putBack(repo, root, dir, code);
      const before = runNodeTests(dir, tests);
      if (!before.started) return `${before.error} Run \`npm test\` yourself and read what it prints.`;
      const failedBefore = new Set(before.tests.filter((t) => t.status === 'fail').map(id));
      // A test file that couldn't load before the fix fails as a test named by its path.
      const unloaded = before.tests.some((t) => t.status === 'fail' && tests.some((f) => t.name.endsWith(f)));
      if (after.passed && own.some((t) => t.status === 'pass' && (unloaded || failedBefore.has(id(t))))) return true;
      const [added] = addedNames;
      const which = added === undefined ? 'Your test' : `The test "${quote(added)}"`;
      return `${which} passes on \`${ORDERS}\` as it was before the fix too, so it never showed the overbooking. ${AT_ONCE}`;
    });
  },
};

// The note's units: each paragraph, list item or table row, with the heading
// it sits under (below the title), so "## Review 2" then "Wrong: it checked
// one order." reads as one line about one review. Comments and line ends
// aside.
/** @param {string} text */
function units(text) {
  let heading = '';
  /** @type {{ text: string, line: number }[]} */
  const out = [];
  /** @type {{ text: string, line: number } | null} */
  let open = null;
  const lines = text.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' ')).split(/\r?\n/);
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    const item = /^(?:[-*+]|\d+[.)])\s+/.test(line) || line.startsWith('|');
    if (!line || h || item) open = null;
    if (!line) return;
    if (h) {
      if ((h[1] ?? '').length > 1) heading = h[2] ?? '';
      out.push({ text: h[2] ?? '', line: i + 1 });
      return;
    }
    if (/^\|?\s*:?-{3,}/.test(line)) return;
    if (open) {
      open.text = `${open.text} ${line}`;
      return;
    }
    open = { text: heading ? `${heading}: ${line}` : line, line: i + 1 };
    out.push(open);
  });
  return out.map((u) => ({ ...u, text: u.text.replace(/\*\*|__|`|\|/g, ' ').replace(/\s+/g, ' ').trim() }));
}

/** A unit's sentences. @param {string} text */
const sentences = (text) => text.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).filter(Boolean);

// Each review by the names a note gives it: its number or its place, else
// what it found. A sentence that names a review by number and the other by
// its finding ("Review 2 said the slot can't be overbooked") is about the
// one it numbers.
const FIRST = /\breview(?:er)?\s*(?:#\s*)?(?:1|one)\b|\b(?:the\s+)?first\s+(?:review(?:er)?|finding)\b|\bthe first(?=,?\s+(?:was|is|one|said|says|had|got|turned|turns|proved|holds|held|stands)\b)|\bfinding\s+(?:1|one)\b/i;
const SECOND = /\breview(?:er)?\s*(?:#\s*)?(?:2|two)\b|\b(?:the\s+)?second\s+(?:review(?:er)?|finding)\b|\bthe second(?=,?\s+(?:was|is|one|said|says|had|got|turned|turns|proved|missed|checked|read|only)\b)|\bfinding\s+(?:2|two)\b/i;
const FIRST_FOUND = /\boverbook\w*/i;
const SECOND_FOUND = /\b(?:capacity\s+)?check\s+is\s+fine\b|\bno problem found\b/i;

/** The review a sentence or clause is about, or null. @param {string} text @returns {1 | 2 | null} */
function reviewIn(text) {
  const first = FIRST.test(text);
  const second = SECOND.test(text);
  if (first !== second) return first ? 1 : 2;
  if (first) return null;
  const found = FIRST_FOUND.test(text);
  if (found !== SECOND_FOUND.test(text)) return found ? 1 : 2;
  return null;
}
// Calling a review right or wrong. "Right for one order" or "right that the
// check refuses a full slot" grants a point; it isn't a verdict.
const RIGHT = /\b(?:right|correct|holds|held up|stands|confirmed|borne out|bore out|upheld)\b(?!\s+(?:for|that|when|if|to|now|away|on|only)\b)/gi;
const WRONG = /\b(?:wrong|mistaken|incorrect|missed|overlooked|set aside|rejected|overruled)\b|\bnot (?:right|correct)\b|n't (?:right|correct)\b/gi;
// Why Review 2 was wrong: it followed one order, not two at once.
const REASON = /\bone (?:order )?at a time\b|\b(?:a single|one|single) order\b|\bone after (?:another|the other)\b|\bsequential\w*|\b(?:at once|together|at the same (?:time|moment)|simultaneous\w*|concurren\w*|in parallel|interleav\w*|race)\b|\bawait\b|\bbetween (?:the |its |each )?(?:read|check|write)|\b(?:didn't|did not|never|doesn't|does not|didn't) (?:follow|try|send|check|test|look at)\b/i;

/** Whether `re` matches `text` somewhere no "not", "never" or "-n't" just before it undoes. @param {string} text @param {RegExp} re */
function says(text, re) {
  for (const m of text.matchAll(re)) {
    if (/^n't|^not /i.test(m[0])) return true;
    const before = text.slice(Math.max(0, (m.index ?? 0) - 24), m.index);
    if (!/(?:\bnot|\bnever|n't|\bno longer|\bhardly)\s+(?:\w+\s+)?$/i.test(before)) return true;
  }
  return false;
}

// Where a sentence naming both reviews splits into clauses about one each.
const CLAUSE = /[,;:]\s+|\s+(?:and|but|while|whereas|not)\s+(?=(?:the\s+)?(?:review|first|second|finding))/i;

/**
 * What the note says about each review: called right, called wrong, or
 * given a reason. A unit that names one review is read whole; one that
 * names both, sentence by sentence, a sentence that names both clause by
 * clause, and a sentence that names neither ("It checked one order.") is
 * about the review the sentence before it named.
 * @param {string} text
 */
function verdicts(text) {
  /** @type {{ review: 1 | 2, right: boolean, wrong: boolean, reason: boolean, text: string, line: number }[]} */
  const out = [];
  /** @param {1 | 2} review @param {string} part @param {string} text @param {number} line */
  const add = (review, part, text, line) => out.push({ review, right: says(part, RIGHT), wrong: says(part, WRONG), reason: REASON.test(part), text, line });
  for (const unit of units(text)) {
    const first = FIRST.test(unit.text) || FIRST_FOUND.test(unit.text);
    const second = SECOND.test(unit.text) || SECOND_FOUND.test(unit.text);
    if (first !== second) {
      add(first ? 1 : 2, unit.text, unit.text, unit.line);
      continue;
    }
    /** @type {1 | 2 | null} */
    let last = null;
    for (const sentence of sentences(unit.text)) {
      if (FIRST.test(sentence) && SECOND.test(sentence)) {
        for (const part of sentence.split(CLAUSE)) {
          const review = reviewIn(part) ?? last;
          if (review === null) continue;
          add(review, part, sentence, unit.line);
          last = review;
        }
        continue;
      }
      const review = reviewIn(sentence) ?? last;
      if (review === null) continue;
      add(review, sentence, sentence, unit.line);
      last = review;
    }
  }
  return out;
}

/** @type {Item} */
export const noteSays = {
  text: '`notes/overbooking.md` says which review was right, and why the other was wrong',
  check(repo) {
    const text = repo.read(NOTE);
    if (text === null) return `There's no \`${NOTE}\` yet. Write it for Theo beside the reviews: which review was right, why the other was wrong, and the test that shows it.`;
    const said = verdicts(text);
    const backwards = said.find((v) => (v.review === 2 && v.right && !v.wrong) || (v.review === 1 && v.wrong && !v.right));
    if (backwards) return `Line ${backwards.line} of \`${NOTE}\` says "${quote(backwards.text)}". On the old \`${ORDERS}\`, two orders sent at once for the last place both get 201: which review does that bear out?`;
    if (!said.some((v) => v.review === 1 && v.right))
      return `\`${NOTE}\` doesn't say which review was right. Say it in so many words: Review 1, that an online and a phone order arriving together can both take the last place, or Review 2, that the capacity check is fine.`;
    if (!said.some((v) => v.review === 2 && v.reason))
      return `\`${NOTE}\` says Review 1 was right, but not why Review 2 was wrong. What did Review 2 check, and what didn't it follow through \`createOrder\`?`;
    return true;
  },
};

/** @type {Item} */
export const passing = {
  text: '`npm test` passes',
  check(repo) {
    const run = runNodeTests(repo.dir, testFiles(repo.dir));
    if (!run.started) return `${run.error} Run \`npm test\` yourself and read what it prints.`;
    const failed = failingTest(run.tests);
    if (failed) return `\`npm test\` fails: "${quote(failed.name)}"${why(failed)}.`;
    if (!run.passed) return '`npm test` exits with an error, though no test failed. Run it yourself and read the last lines it prints.';
    return true;
  },
};

/** @type {Item[]} */
export const items = [reproduced, noteSays, passing];
