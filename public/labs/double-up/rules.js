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
    docTitle: 'Doblete 🔢 · Juegos de Salón', gameChip: 'Doblete', menu: '‹ Laboratorio',
    title: 'Doblete', lead: 'Junta fichas iguales para doblarlas. ¿Hasta dónde llegas?',
    credit: 'Inspirado en {game}, de {author}.',
    howTitle: '📖 Cómo se juega',
    start: 'Empezar', startToday: 'Jugar hoy', sharedSeed: '🔗 Todos juegan este mismo tablero, en 60 jugadas.',
    title60: 'Doblete en 60', modeFree: '♾ Partida libre', sixtyNote: '⏱ Doblete en 60: 60 jugadas en el tablero de hoy, el mismo para todos.',
    sixtyDone: '✅ Hoy hiciste {score} puntos en 60 jugadas. Mañana hay otro tablero.', sixtyOpen: '⏱ Tu Doblete en 60 de hoy sigue a medias.', movesLeft: 'Quedan',
    score: 'Puntos', best: 'Récord',
    swipeHint: 'Desliza el dedo en cualquier dirección.', keysHint: 'Usa las flechas del teclado, o arrastra en la pantalla.',
    reached: '🎉 ¡Llegaste a 2048!', reachedMore: 'Sigue jugando para sumar más.',
    giveUp: '🏳️ Terminar', undo: '↩️ Deshacer · {n}', giveUpSure: '🏳️ ¿Terminar aquí?',
    resumeTitle: '⏯ Hay una partida a medias', resume: 'Continuar', delete: 'Borrar',
    over: { stuck: 'Sin jugadas.', ended: 'Partida terminada.', limit: '60 jugadas.' }, verdict: '¡Llegaste a {n}!', short: '🔥 A {n} puntos de tu récord.', firstTile: '🌟 ¡Tu primera ficha de {n}!', toGo: 'faltan {n}', beaten: 'Nuevo récord', ladder: 'Fichas de esta partida hasta {top}; la próxima es {next}.', movesTime: ['1 jugada en {t}.', '{n} jugadas en {t}.'], newBest: '🏅 ¡Nuevo récord!', combo: 'Combo ×{n}', calls: ['¡Dos de un tiro!', '¡Tres de un tiro!', '¡Cuatro de un tiro!'],
    again: '🔁 Otra partida', startOver: '¿Empezar otra partida?', firstMerge: '✨ ¡Eso! Dos iguales se vuelven una.',
  },
  como: [
    '🎯 Dobla fichas sin parar. ¿Llegarás a 2048?',
    '👆 Desliza: todas las fichas van hacia ese lado y dos iguales que chocan se vuelven una (2 y 2 hacen 4).',
    '⏱ Cada jugada trae una ficha nueva. «Jugar hoy» da 60 jugadas; la libre sigue hasta llenar el tablero. Cada ficha formada suma sus puntos.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Double Up 🔢 · Parlor Games', gameChip: 'Double Up', menu: '‹ Lab',
    title: 'Double Up', lead: 'Merge matching tiles to double them. How far can you go?',
    credit: 'Inspired by {game}, by {author}.',
    howTitle: '📖 How to play',
    start: 'Start', startToday: 'Play today', sharedSeed: '🔗 Everyone plays this same board, in 60 moves.',
    title60: 'Double Up in 60', modeFree: '♾ Free game', sixtyNote: '⏱ Double Up in 60: 60 moves on today\'s board, the same for everyone.',
    sixtyDone: '✅ Today you made {score} points in 60 moves. Tomorrow brings a new board.', sixtyOpen: '⏱ Your Double Up in 60 for today is still half played.', movesLeft: 'Moves left',
    score: 'Points', best: 'Best',
    swipeHint: 'Swipe your finger in any direction.', keysHint: 'Use the arrow keys, or drag across the screen.',
    reached: '🎉 You reached 2048!', reachedMore: 'Keep playing to score more.',
    giveUp: '🏳️ End game', undo: '↩️ Undo · {n}', giveUpSure: '🏳️ End it here?',
    resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete',
    over: { stuck: 'No moves left.', ended: 'Game ended.', limit: '60 moves.' }, verdict: 'You reached {n}!', short: '🔥 {n} points short of your best.', firstTile: '🌟 Your first {n} tile!', toGo: '{n} to go', beaten: 'New best', ladder: 'Tiles this game up to {top}; the next one is {next}.', movesTime: ['1 move in {t}.', '{n} moves in {t}.'], newBest: '🏅 New best!', combo: 'Combo ×{n}', calls: ['Two in one go!', 'Three in one go!', 'Four in one go!'],
    again: '🔁 Another game', startOver: 'Start a new game?', firstMerge: '✨ That\'s it! Two of a kind become one.',
  },
  como: [
    '🎯 Keep doubling tiles. Can you reach 2048?',
    '👆 Swipe: every tile slides that way, and two matching tiles that meet merge into one (2 and 2 make 4).',
    '⏱ Every move brings a new tile. «Play today» gives 60 moves; a free game goes on until the board is full. Each tile made adds its points.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Dobradinha 🔢 · Jogos de Salão', gameChip: 'Dobradinha', menu: '‹ Laboratório',
    title: 'Dobradinha', lead: 'Junte peças iguais para dobrá-las. Até onde você chega?',
    credit: 'Inspirado em {game}, de {author}.',
    howTitle: '📖 Como se joga',
    start: 'Começar', startToday: 'Jogar hoje', sharedSeed: '🔗 Todos jogam este mesmo tabuleiro, em 60 jogadas.',
    title60: 'Dobradinha em 60', modeFree: '♾ Partida livre', sixtyNote: '⏱ Dobradinha em 60: 60 jogadas no tabuleiro de hoje, o mesmo para todos.',
    sixtyDone: '✅ Hoje você fez {score} pontos em 60 jogadas. Amanhã tem outro tabuleiro.', sixtyOpen: '⏱ Sua Dobradinha em 60 de hoje está pela metade.', movesLeft: 'Restam',
    score: 'Pontos', best: 'Recorde',
    swipeHint: 'Deslize o dedo em qualquer direção.', keysHint: 'Use as setas do teclado, ou arraste na tela.',
    reached: '🎉 Você chegou a 2048!', reachedMore: 'Continue jogando para somar mais.',
    giveUp: '🏳️ Encerrar', undo: '↩️ Desfazer · {n}', giveUpSure: '🏳️ Encerrar aqui?',
    resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar',
    over: { stuck: 'Sem jogadas.', ended: 'Partida encerrada.', limit: '60 jogadas.' }, verdict: 'Você chegou a {n}!', short: '🔥 A {n} pontos do seu recorde.', firstTile: '🌟 Sua primeira peça de {n}!', toGo: 'faltam {n}', beaten: 'Novo recorde', ladder: 'Peças desta partida até {top}; a próxima é {next}.', movesTime: ['1 jogada em {t}.', '{n} jogadas em {t}.'], newBest: '🏅 Novo recorde!', combo: 'Combo ×{n}', calls: ['Duas de uma vez!', 'Três de uma vez!', 'Quatro de uma vez!'],
    again: '🔁 Outra partida', startOver: 'Começar outra partida?', firstMerge: '✨ Isso! Duas iguais viram uma.',
  },
  como: [
    '🎯 Dobre peças sem parar. Você chega a 2048?',
    '👆 Deslize: todas as peças vão para esse lado, e duas iguais que se encontram viram uma (2 e 2 dão 4).',
    '⏱ Cada jogada traz uma peça nova. «Jogar hoje» dá 60 jogadas; a livre segue até encher o tabuleiro. Cada peça formada soma seus pontos.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
