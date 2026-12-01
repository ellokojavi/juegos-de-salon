// Artefactos in every offered language (D-199): each screen in paths.mjs, in each one, against Spanish.
import { checkLanguages } from '../languages-common.mjs';
import { LOCALES } from '../../../public/labs/artifacts/rules.js';

await checkLanguages('labs/artifacts', { dicts: [LOCALES], port: 9471 });
