/**
 * Double Up: the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same keys (C-3);
 * the rules are in engine.js. Inspired by 2048, by Gabriele Cirulli. See docs/games/double-up.md.
 * The owner named it Doblete (Double Up, Dobradinha) on 2026-12-18, from a brainstorm.
 */

export const GAME_ID = 'double-up';
/** The game it comes from, credited on the cover and the result (the owner, 2026-12-18). */
export const ORIGINAL = { name: '2048', author: 'Gabriele Cirulli', url: 'https://play2048.co/' };

const ES = {
  ui: {
    docTitle: 'Doblete ⏫ · Juegos de Salón', gameChip: '⏫ Doblete', menu: '‹ Laboratorio',
    title: 'Doblete', lead: 'Desliza las fichas y junta las iguales hasta llegar a 2048.',
    credit: 'Inspirado en {game}, de {author}.',
    howTitle: '📖 Cómo se juega',
    modeToday: '📅 El tablero de hoy', modeTodayHint: 'El mismo para todos: cuenta en el ranking',
    modeFree: '🔁 Partida libre', modeFreeHint: 'Un tablero nuevo, las veces que quieras',
    score: 'Puntos', best: 'Récord',
    swipeHint: 'Desliza el dedo sobre el tablero, o usa las flechas.',
    reached: '🎉 ¡Llegaste a 2048!', reachedMore: 'Sigue jugando para sumar más.',
    giveUp: '🏳️ Terminar', giveUpSure: '🏳️ ¿Terminar aquí?',
    resumeTitle: '⏯ Hay una partida a medias', resume: 'Continuar', delete: 'Borrar',
    over: { stuck: 'Sin jugadas', ended: 'Partida terminada' },
    top: 'Ficha más alta: {n}.', movesTime: ['1 jugada en {t}.', '{n} jugadas en {t}.'], newBest: '🏅 ¡Nuevo récord!', combo: 'Combo ×{n}',
    again: '🔁 Otra partida', today: '📅 El tablero de hoy',
  },
  como: [
    '🎯 Junta fichas iguales hasta formar una de 2048.',
    '👆 Desliza: todas las fichas van hacia ese lado y dos iguales que chocan se vuelven una (2 y 2 hacen 4).',
    '🧱 Cada jugada trae una ficha nueva. La partida termina cuando el tablero se llena sin jugadas. Cada ficha que formas suma sus puntos.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Double Up ⏫ · Parlor Games', gameChip: '⏫ Double Up', menu: '‹ Lab',
    title: 'Double Up', lead: 'Slide the tiles and merge matching ones until you reach 2048.',
    credit: 'Inspired by {game}, by {author}.',
    howTitle: '📖 How to play',
    modeToday: '📅 Today\'s board', modeTodayHint: 'The same for everyone: it counts in the ranking',
    modeFree: '🔁 Free play', modeFreeHint: 'A new board, as many times as you like',
    score: 'Points', best: 'Best',
    swipeHint: 'Swipe across the board, or use the arrow keys.',
    reached: '🎉 You reached 2048!', reachedMore: 'Keep playing to score more.',
    giveUp: '🏳️ End game', giveUpSure: '🏳️ End it here?',
    resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete',
    over: { stuck: 'No moves left', ended: 'Game ended' },
    top: 'Highest tile: {n}.', movesTime: ['1 move in {t}.', '{n} moves in {t}.'], newBest: '🏅 New best!', combo: 'Combo ×{n}',
    again: '🔁 Another game', today: '📅 Today\'s board',
  },
  como: [
    '🎯 Merge matching tiles until you make a 2048.',
    '👆 Swipe: every tile slides that way, and two matching tiles that meet merge into one (2 and 2 make 4).',
    '🧱 Every move brings a new tile. The game ends when the board fills up with no moves left. Each tile you make adds its points.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Dobradinha ⏫ · Jogos de Salão', gameChip: '⏫ Dobradinha', menu: '‹ Laboratório',
    title: 'Dobradinha', lead: 'Deslize as peças e junte as iguais até chegar a 2048.',
    credit: 'Inspirado em {game}, de {author}.',
    howTitle: '📖 Como se joga',
    modeToday: '📅 O tabuleiro de hoje', modeTodayHint: 'O mesmo para todos: conta no ranking',
    modeFree: '🔁 Partida livre', modeFreeHint: 'Um tabuleiro novo, quantas vezes quiser',
    score: 'Pontos', best: 'Recorde',
    swipeHint: 'Deslize o dedo sobre o tabuleiro, ou use as setas.',
    reached: '🎉 Você chegou a 2048!', reachedMore: 'Continue jogando para somar mais.',
    giveUp: '🏳️ Encerrar', giveUpSure: '🏳️ Encerrar aqui?',
    resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar',
    over: { stuck: 'Sem jogadas', ended: 'Partida encerrada' },
    top: 'Peça mais alta: {n}.', movesTime: ['1 jogada em {t}.', '{n} jogadas em {t}.'], newBest: '🏅 Novo recorde!', combo: 'Combo ×{n}',
    again: '🔁 Outra partida', today: '📅 O tabuleiro de hoje',
  },
  como: [
    '🎯 Junte peças iguais até formar uma de 2048.',
    '👆 Deslize: todas as peças vão para esse lado, e duas iguais que se encontram viram uma (2 e 2 dão 4).',
    '🧱 Cada jogada traz uma peça nova. A partida termina quando o tabuleiro enche sem jogadas. Cada peça que você forma soma seus pontos.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
