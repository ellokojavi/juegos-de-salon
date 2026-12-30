// Hue in every offered language (D-199): each screen in paths.mjs, in each one, against
// Spanish. Usage: node tools/e2e/hue/languages.mjs <output-folder>. Born from tools/generators/new-game.mjs.
import { checkLanguages } from '../languages-common.mjs';
import { LOCALES } from '../../../public/labs/hue/rules.js';

await checkLanguages('hue', { dicts: [LOCALES] });
