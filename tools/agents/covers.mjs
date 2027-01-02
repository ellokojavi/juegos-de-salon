/**
 * The cover page up to date (U-36): which games a PR touches and what their cover page says, to reread it.
 *
 *   node tools/agents/covers.mjs check [base]     (base: origin/main)
 *
 * For each lab game the PR changes (public/labs/<folder>/), it shows the tagline, the steps of
 * "How to play" and its card in the lab, and warns ⚠️ if the game changed but its cover page did
 * not: that is what happened to Pintaminas, which added colors, help and giving up with the steps
 * of its first day. For the menu and La Copa games it names the files, to reread their intro by
 * hand. It decides nothing: the usability agent rereads and fixes in the same PR.
 *
 * And it says the PR's stage, which decides how much usability review it gets (D-304): 🧪 lab only
 * (short: this and the screens that changed, at 320 px), 🎓 a game that leaves the lab (full pass
 * over the whole game), or the site (as always).
 *
 * And a promotional splash campaign the PR turns on or changes (D-355) gets a full usability pass
 * of its own, whatever the stage: it is the first thing every player sees on the home page.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });

/** The tagline and the "How to play" steps of a lab game.js (the `T` texts object: `lema`, `como`). */
export function coverOf(source) {
  const tagline = (source.match(/^\s*lema: (['`])(.*?)\1/m) || [])[2] || null;
  const i = source.indexOf('como: [');
  const block = i < 0 ? '' : source.slice(i, source.indexOf('\n  ],', i));
  const steps = [...block.matchAll(/\['([^']+)', ([`'])(.*?)\2\]/g)].map(m => `${m[1]} ${m[3]}`);
  return { tagline, steps };
}

/**
 * The steps with their `${…}` resolved against the game's constants (those of its engine.js), and
 * their joint length, as the U-18 test counts it for La Copa games: the lab does not have it.
 */
export function resolvedSteps(steps, constants) {
  const names = Object.keys(constants), values = Object.values(constants);
  const resolved = steps.map(p => p.replace(/\$\{([^}]+)\}/g, (_, expr) => String(new Function(...names, `return (${expr})`)(...values))));
  return { resolved, length: resolved.map(p => p.replace(/^\S+ /, '')).join(' ').length };
}

/** The games the changed files touch: the lab ones by their folder, and the rest apart. */
export function touchedGames(files) {
  const labs = new Set(), others = new Set();
  for (const f of files) {
    const l = f.match(/^public\/labs\/([a-z-]+)\//);
    if (l) { labs.add(l[1]); continue; }
    const c = f.match(/^public\/cup\/games\/([a-z-]+)\//) || f.match(/^public\/([a-z-]+)\/(game|engine|ui|rules)[^/]*\.js$/);
    if (c) others.add(c[1]);
  }
  return { labs: [...labs], others: [...others] };
}

/**
 * The games a PR takes out of the lab (D-304): those that lose `labs: true` in games.js or in
 * cup/rules.js (like Desenredo, D-190), and the folders that move from public/labs/<x>/ elsewhere
 * (D-267). `diff` is that of those two files; `names`, that of `git diff --name-status -M`.
 */
export function labsExits(diff, names) {
  const leaving = new Set();
  const lines = diff.split('\n');
  // A game.json (#1249) says `"labs": true` next to its id and slug: one that gains it took over the
  // entry games.js lost (a migration, not an exit); one that loses it leaves the lab
  const near = (i, dir) => {
    const ids = [];
    for (let j = i + dir; j >= 0 && j < lines.length && !lines[j].startsWith('@@') && !lines[j].startsWith('diff '); j += dir) {
      const m = lines[j].match(/^[ +-]\s*"(?:id|slug)": "([^"]+)"/);
      if (m) ids.push(m[1]);
    }
    return ids;
  };
  const kept = new Set();
  lines.forEach((l, i) => {
    if (/^\+\s*"labs": true/.test(l)) [...near(i, -1), ...near(i, 1)].forEach(id => kept.add(id));
    else if (/^-\s*"labs": true/.test(l) && !lines.some(x => x === '+' + l.slice(1))) leaving.add([...near(i, -1).reverse(), ...near(i, 1)].at(-1) || '(a game)');
  });
  lines.forEach((l, i) => {
    if (/^[+-]\s*"labs": true/.test(l)) return;
    if (!/^-.*\blabs: true\b/.test(l) || lines.some(x => x === '+' + l.slice(1))) return; // moved, not removed
    const inLine = l.match(/^-\s*'?([\w-]+)'?: \{.*labs: true/);
    if (inLine) return leaving.add(inLine[1]);
    for (let j = i - 1; j >= 0 && !lines[j].startsWith('@@'); j--) {
      const m = lines[j].match(/^[ -]\s*(?:slug|id): '([^']+)'/);
      if (m) return leaving.add(m[1]);
    }
    leaving.add('(a game)');
  });
  for (const l of names.split('\n')) {
    const [status, before, after] = l.split('\t');
    const m = /^R/.test(status || '') && before.match(/^public\/labs\/([a-z-]+)\//);
    if (m && !after.startsWith('public/labs/')) leaving.add(m[1]);
  }
  return [...leaving].filter(id => !kept.has(id));
}

/** What labsExits reads: games.js, La Copa's rules.js and every game.json. */
export const LABS_PATHS = ['public/assets/js/games.js', 'public/cup/rules.js', 'public/*/game.json', 'public/labs/*/game.json'];

/**
 * The splash campaigns a PR changes (D-355), from the diff of public/assets/js/splash.js: each one
 * the `ACTIVE` line turns on (it is a queue: those it did not have before), and each one whose entry
 * in `CAMPAIGNS` changed. Turning one off shows nothing new, so it is not one.
 */
export function splashChanges(diff) {
  const ids = new Set();
  const activeIds = sign => [...(diff.match(new RegExp(`^\\${sign}export const ACTIVE = .*$`, 'm'))?.[0] ?? '').matchAll(/id: '([^']+)'/g)].map(m => m[1]);
  const before = activeIds('-');
  for (const id of activeIds('+')) if (!before.includes(id)) ids.add(id);
  let current = null;
  for (const l of diff.split('\n')) {
    if (l.startsWith('@@')) { current = null; continue; }
    const m = l.match(/^[ +-]  '([\w-]+)': \{/);
    if (m) { current = m[1]; continue; }
    if (/^[ +-]  \},?$/.test(l) || /^[ +-]\};?$/.test(l)) { current = null; continue; }
    if (current && /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l)) ids.add(current);
    const added = l.match(/^\+  '([\w-]+)': \{/);
    if (added) ids.add(added[1]);
  }
  return [...ids];
}

export const SPLASH = id => `📣 Splash campaign ${id}: full usability pass before merging (D-355) —its texts in the four languages (U-1, U-18), each item's clip and link, at 390 and 320 px: node tools/e2e/look.mjs splash ${id} --width 320 [--lang de]`;

/** A PR's stage (D-304): 'leaves', 'labs', 'site' or 'no-app'. */
export function stage(files, exits) {
  if (exits.length) return 'leaves';
  const app = files.filter(f => f.startsWith('public/'));
  if (!app.length) return 'no-app';
  return app.every(f => f.startsWith('public/labs/')) ? 'labs' : 'site';
}

export const STAGES = {
  leaves: s => `🎓 ${s.join(', ')} leaves the lab: full usability pass over the whole game —all its screens, the four languages, 320 px, its cover page and its place on the main cover page— and documentation with the README and the social card (D-304)`,
  labs: () => '🧪 Lab-only PR: the fast lane —no agents; the session looks at the changed screens at 320 px and runs the tests for what changed (D-413)',
  site: () => 'Site PR: usability and documentation, as always (D-132, D-204)',
  'no-app': () => 'The PR does not touch public/: usability has no screens to look at',
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, base = 'origin/main'] = process.argv.slice(2);
  if (cmd !== 'check') { console.error('Usage: node tools/agents/covers.mjs check [base]'); process.exit(1); }
  const files = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);
  const exits = labsExits(git('diff', `${base}...HEAD`, '--', ...LABS_PATHS), git('diff', '--name-status', '-M', `${base}...HEAD`));
  console.log(`Stage: ${STAGES[stage(files, exits)](exits)}`);
  const campaigns = splashChanges(git('diff', `${base}...HEAD`, '--', 'public/assets/js/splash.js'));
  if (campaigns.length) {
    const { CAMPAIGNS } = await import(join(ROOT, 'public/assets/js/splash.js'));
    for (const id of campaigns) {
      console.log(SPLASH(id));
      const c = CAMPAIGNS[id];
      if (!c) continue;
      for (const lang of ['es', 'en', 'pt']) {
        // A campaign limited to some languages (`langs`, D-430) shows the rest in English
        if (c.langs && !c.langs.includes(lang)) { console.log(`   ${lang}: in English`); continue; }
        console.log(`   ${lang}: ${[c.kicker, c.title, c.lead].filter(Boolean).map(t => t[lang] ?? '(missing)').join(' · ')}`);
      }
      console.log(`   items: ${(c.items ?? []).map(i => i.game ?? i.title?.es ?? (i.img ? `teaser ${i.img}` : '?')).join(', ')}`);
    }
  }
  const { labs, others } = touchedGames(files);
  if (!labs.length && !others.length) { console.log('✓ the PR touches no game: no cover pages to reread'); process.exit(0); }
  const index = existsSync(join(ROOT, 'public/labs/index.html')) ? readFileSync(join(ROOT, 'public/labs/index.html'), 'utf8') : '';
  for (const slug of labs) {
    const file = `public/labs/${slug}/game.js`;
    if (!existsSync(join(ROOT, file))) continue;
    const { tagline, steps } = coverOf(readFileSync(join(ROOT, file), 'utf8'));
    const diff = git('diff', `${base}...HEAD`, '--', file);
    const coverChanged = /^[+-]\s*(lema:|\['[^']+', [`'])/m.test(diff);
    const code = files.filter(f => f.startsWith(`public/labs/${slug}/`) && !f.endsWith('.css'));
    console.log(`\n🕹️  ${slug} — changed: ${code.join(', ') || '(styles only)'}`);
    console.log(`   tagline: ${tagline ?? '(no tagline)'}`);
    const engine = join(ROOT, `public/labs/${slug}/engine.js`);
    const { resolved, length } = resolvedSteps(steps, existsSync(engine) ? { ...(await import(engine)) } : {});
    resolved.forEach((p, k) => console.log(`   ${k + 1}. ${p}`));
    console.log(`   ${length <= 280 && steps.length <= 3 ? '✓' : '⚠️ '} ${steps.length} steps, ${length} characters (U-18: up to 3 and 280)`);
    const card = (index.match(new RegExp(`href="${slug}/"`)) && index.split(`href="${slug}/"`)[0].split('<section').pop().replace(/^[^>]*>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) || '';
    if (card) console.log(`   lab card: ${card.replace(/\s*<a class.*$/, '').slice(0, 400)}`);
    if (code.some(f => /(engine|game)\.js$/.test(f)) && !coverChanged) console.log('   ⚠️  the game changed and its cover page did not: reread that the tagline, the steps and the card say how it is played today (U-36)');
    else console.log('   ✓ the cover page changed in this PR: reread that it is complete and says how it is played today');
  }
  for (const id of others) console.log(`\n🕹️  ${id} (menu or La Copa): reread its intro and its rules (La Copa's in public/cup/rules.js) against what changed (U-36)`);
}
