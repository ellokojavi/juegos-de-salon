// Every splash campaign in every offered language (D-199, D-355): each one as `?splash=<id>` shows
// it, against Spanish. Usage: node tools/e2e/splash/languages.mjs <output-folder>
import { checkLanguages } from '../languages-common.mjs';
import { CAMPAIGNS } from '../../../public/assets/js/splash.js';

// The campaigns' texts as a dictionary per language, so nothing is left in Spanish
const LANGS = ['es', 'en', 'pt'];
// (a launch, D-637, also its words, its countdown's last word and its points)
const texts = Object.fromEntries(LANGS.map(l => [l, Object.fromEntries(Object.entries(CAMPAIGNS).flatMap(([id, c]) => [
  ...['kicker', 'title', 'lead', 'intro', 'ready', 'go'].filter(k => c[k]?.[l]).map(k => [`${id}.${k}`, c[k][l]]),
  ...(c.points || []).filter(p => p.text?.[l]).map((p, i) => [`${id}.point${i}`, p.text[l].replace(/\*/g, '')]),
]))]));

// The site's name is the same in every language (a launch says it arrived at Juegos de Salón)
await checkLanguages('splash', { dicts: [texts], port: 9497, allowed: ['Juegos de Salón'] });
