// Drift in every offered language (D-199): each screen in paths.mjs, in each one, against
// Spanish. Usage: node tools/e2e/drift/languages.mjs <output-folder>. Born from tools/generators/new-game.mjs.
import { checkLanguages } from '../languages-common.mjs';
import { LOCALES } from '../../../public/drift/rules.js';
// A course's name is a place's, the same in every language (tracks.js): the 🔧 panel lists them all
import { COURSE_NAMES } from '../../../public/drift/tracks.js';

await checkLanguages('drift', { dicts: [LOCALES], allowed: Object.values(COURSE_NAMES) });
