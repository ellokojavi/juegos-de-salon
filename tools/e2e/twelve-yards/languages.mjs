// Twelve Yards in every offered language (D-199): each screen in paths.mjs, in each one, against
// Spanish. Usage: node tools/e2e/twelve-yards/languages.mjs <output-folder>. Born from tools/generators/new-game.mjs.
import { checkLanguages } from '../languages-common.mjs';
import { LOCALES } from '../../../public/labs/twelve-yards/rules.js';

await checkLanguages('twelve-yards', { dicts: [LOCALES] });
