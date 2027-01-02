/**
 * The title of each page, for its tab and for search engines (D-655): the game's name first, then what it is in the words
 * someone types («Dudo online, el cacho chileno»), the emoji and the site. One place for every page: og.mjs writes the
 * Spanish one in each page's HTML, and the page sets it again in the player's language.
 * The card a chat shows keeps the plain name (`og:title`). A game with no phrase here keeps its name alone.
 */
import { COMMON, pickLang } from './i18n.js';

/** After the name, joined as written (` online`, `: …`): short, so the whole title stays under MAX. */
export const SEEK = {
  dudo: { es: ' online: el cacho chileno', en: ' online with friends', pt: ' online com amigos' },
  generala: { es: ' online gratis', en: ' online, like Yatzy', pt: ' online grátis' },
  'toque-y-fama': { es: ' online: números y palabras', en: ' online: numbers and words', pt: ' online: números e palavras' },
  ahorcado: { es: ' online con amigos', en: ' online with friends', pt: ' online com amigos' },
  'batalla-naval': { es: ' online para dos', en: ' online for two', pt: ' online para dois' },
  'linea-de-tiempo': { es: ': ordena la historia', en: ': put history in order', pt: ': ordene a história' },
  sudoku: { es: ' online gratis: 6×6 y 9×9', en: ' online, free: 6×6 and 9×9', pt: ' online grátis: 6×6 e 9×9' },
  memory: { es: ' online gratis', en: ' online, a free memory game', pt: ' online: jogo da memória' },
  letras: { es: ' de cinco letras', en: ' puzzle, five letters', pt: ' de cinco letras' },
  anio: { es: ' Trivia de historia', en: ' History trivia', pt: ' Quiz de história' },
  donde: { es: ' Trivia de geografía', en: ' Geography trivia', pt: ' Quiz de geografia' },
  reinas: { es: ': puzzle de lógica online', en: ': a free logic puzzle', pt: ': quebra-cabeça de lógica online' },
  tango: { es: ': puzzle de soles y lunas', en: ': a sun and moon puzzle', pt: ': quebra-cabeça de sóis e luas' },
  zip: { es: ': une los números en orden', en: ': connect the numbers', pt: ': ligue os números' },
  desenredo: { es: ': puzzle de nudos e hilos', en: ': a knot puzzle', pt: ': quebra-cabeça de nós e fios' },
  rutas: { es: ': puzzle del metro', en: ': a subway map puzzle', pt: ': ligue as linhas do metrô' },
  loteo: { es: ': Shikaku online gratis', en: ': free online Shikaku', pt: ': Shikaku online grátis' },
  pintaminas: { es: ': buscaminas con dibujos', en: ': minesweeper with pictures', pt: ': campo minado com desenhos' },
  agentes: { es: ': palabras y pistas', en: ': words and clues', pt: ': palavras e pistas' },
  puentes: { es: ': construye el puente', en: ': build the bridge', pt: ': construa a ponte' },
  dominorama: { es: ': puzzle de dominó', en: ': a domino puzzle', pt: ': quebra-cabeça de dominó' },
  photon: { es: ': puzzle de luz y espejos', en: ': a light and mirror puzzle', pt: ': quebra-cabeça de luz e espelhos' },
  'double-up': { es: ': junta números hasta 2048', en: ': merge numbers to 2048', pt: ': junte números até 2048' },
  hue: { es: ': mezcla colores', en: ': a color mixing game', pt: ': misture cores' },
  aletazo: { es: ': vuela entre los aros', en: ': fly through the rings', pt: ': voe entre os aros' },
  stick: { es: ': el ninja que cruza el abismo', en: ': a ninja crosses the gap', pt: ': o ninja que cruza o abismo' },
  stack: { es: ': apila la torre', en: ': stack the tower', pt: ': empilhe a torre' },
  croc: { es: ' Cruza la autopista', en: ' Cross the highway', pt: ' Atravesse a rodovia' },
  microgames: { es: ' Retos de 3 segundos', en: ' 3-second challenges', pt: ' Desafios de 3 segundos' },
  drift: { es: ': carreras con drift', en: ': a drift racing game', pt: ': corrida de drift' },
  wobbles: { es: ': equilibra las piezas', en: ': balance the pieces', pt: ': empilhe sem derrubar' },
  copa: { es: ': torneo online con amigos', en: ': online tournament with friends', pt: ': torneio online com amigos' },
};
/** The home page's: what the site is, after its name. */
export const HOME = { es: 'online gratis, solo o con amigos', en: 'free online, alone or with friends', pt: 'online grátis, sozinho ou com amigos' };
/** What a search result shows before it cuts a title. */
export const MAX = 66;

export const homeTitle = (lang = 'es') => `${(COMMON[lang] || COMMON.es).appTitle} ${pickLang(HOME, lang)} 🎲`;
/** `game`: its id, name (a text or one per language) and emoji. */
export function pageTitle({ id, name, emoji = '' }, lang = 'es') {
  const text = typeof name === 'string' ? name : pickLang(name, lang);
  return `${text}${SEEK[id] ? pickLang(SEEK[id], lang) : ''}${emoji ? ` ${emoji}` : ''} · ${(COMMON[lang] || COMMON.es).appTitle}`;
}
