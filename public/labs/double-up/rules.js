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
    start: 'Empezar', startToday: 'Jugar hoy', sharedSeed: '🔗 Todos juegan este mismo tablero.',
    dayNote: '📅 El tablero de hoy, el mismo para todos. Llegar a 64, 128, 256… te da más jugadas.',
    dayDone: '✅ Hoy llegaste a {tile}. Mañana hay otro tablero.', another: 'Otra partida',
    movesLeft: 'Quedan', goal: 'Con {n}: +{m}', granted: '{n}: ¡+{m} jugadas!',
    score: 'Puntos',
    swipeHint: 'Desliza el dedo en cualquier dirección.', keysHint: 'Usa las flechas del teclado, o arrastra en la pantalla.',
    reached: '🎉 ¡Llegaste a 2048!', reachedMore: 'Sigue jugando para sumar más.',
    giveUp: '🏳️ Terminar', undo: '↩️ Deshacer · {n}', giveUpSure: '🏳️ ¿Terminar aquí?',
    resumeTitle: '⏯ Hay una partida a medias', resume: 'Continuar', delete: 'Borrar',
    over: { stuck: 'Tablero lleno.', ended: 'Partida terminada.', limit: 'Se acabaron las jugadas.' }, verdict: '¡Llegaste a {n}!', short: '🔥 A {n} puntos de tu récord.', almost: '🔥 Te faltó otra ficha de {half} para llegar a {n}.', week: 'Tu semana: {tiles}', weekToday: 'hoy {n}', bestLine: 'Récord: {n}', beaten: 'Nuevo récord', ladder: 'Fichas de esta partida hasta {top}; la próxima es {next}.', movesTime: ['1 jugada en {t}.', '{n} jugadas en {t}.'], newBest: '🏅 ¡Nuevo récord!', combo: 'Combo ×{n}', calls: ['¡Dos de un tiro!', '¡Tres de un tiro!', '¡Cuatro de un tiro!'],
    again: '🔁 Otra partida', startOver: '¿Empezar otra partida?', firstMerge: '✨ ¡Eso! Dos iguales se vuelven una.',
  },
  como: [
    '🎯 Dobla fichas sin parar. ¿Llegarás a 2048?',
    '👆 Desliza: todas las fichas van hacia ese lado y dos iguales que chocan se vuelven una (2 y 2 hacen 4).',
    '⏱ Partes con 60 jugadas. Llegar a 64, 128, 256, 512 y 1024 te da más. Cada ficha formada suma sus puntos.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Double Up 🔢 · Parlor Games', gameChip: 'Double Up', menu: '‹ Lab',
    title: 'Double Up', lead: 'Merge matching tiles to double them. How far can you go?',
    credit: 'Inspired by {game}, by {author}.',
    howTitle: '📖 How to play',
    start: 'Start', startToday: 'Play today', sharedSeed: '🔗 Everyone plays this same board.',
    dayNote: '📅 Today\'s board, the same for everyone. Reaching 64, 128, 256… gives you more moves.',
    dayDone: '✅ Today you reached {tile}. Tomorrow brings a new board.', another: 'Another game',
    movesLeft: 'Moves left', goal: 'At {n}: +{m}', granted: '{n}: +{m} moves!',
    score: 'Points',
    swipeHint: 'Swipe your finger in any direction.', keysHint: 'Use the arrow keys, or drag across the screen.',
    reached: '🎉 You reached 2048!', reachedMore: 'Keep playing to score more.',
    giveUp: '🏳️ End game', undo: '↩️ Undo · {n}', giveUpSure: '🏳️ End it here?',
    resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete',
    over: { stuck: 'The board is full.', ended: 'Game ended.', limit: 'You ran out of moves.' }, verdict: 'You reached {n}!', short: '🔥 {n} points short of your best.', almost: '🔥 One more {half} tile and you had {n}.', week: 'Your week: {tiles}', weekToday: 'today {n}', bestLine: 'Best: {n}', beaten: 'New best', ladder: 'Tiles this game up to {top}; the next one is {next}.', movesTime: ['1 move in {t}.', '{n} moves in {t}.'], newBest: '🏅 New best!', combo: 'Combo ×{n}', calls: ['Two in one go!', 'Three in one go!', 'Four in one go!'],
    again: '🔁 Another game', startOver: 'Start a new game?', firstMerge: '✨ That\'s it! Two of a kind become one.',
  },
  como: [
    '🎯 Keep doubling tiles. Can you reach 2048?',
    '👆 Swipe: every tile slides that way, and two matching tiles that meet merge into one (2 and 2 make 4).',
    '⏱ You start with 60 moves. Reaching 64, 128, 256, 512 and 1024 gives you more. Each tile made adds its points.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Dobradinha 🔢 · Jogos de Salão', gameChip: 'Dobradinha', menu: '‹ Laboratório',
    title: 'Dobradinha', lead: 'Junte peças iguais para dobrá-las. Até onde você chega?',
    credit: 'Inspirado em {game}, de {author}.',
    howTitle: '📖 Como se joga',
    start: 'Começar', startToday: 'Jogar hoje', sharedSeed: '🔗 Todos jogam este mesmo tabuleiro.',
    dayNote: '📅 O tabuleiro de hoje, o mesmo para todos. Chegar a 64, 128, 256… dá mais jogadas.',
    dayDone: '✅ Hoje você chegou a {tile}. Amanhã tem outro tabuleiro.', another: 'Outra partida',
    movesLeft: 'Restam', goal: 'Com {n}: +{m}', granted: '{n}: +{m} jogadas!',
    score: 'Pontos',
    swipeHint: 'Deslize o dedo em qualquer direção.', keysHint: 'Use as setas do teclado, ou arraste na tela.',
    reached: '🎉 Você chegou a 2048!', reachedMore: 'Continue jogando para somar mais.',
    giveUp: '🏳️ Encerrar', undo: '↩️ Desfazer · {n}', giveUpSure: '🏳️ Encerrar aqui?',
    resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar',
    over: { stuck: 'Tabuleiro cheio.', ended: 'Partida encerrada.', limit: 'Acabaram as jogadas.' }, verdict: 'Você chegou a {n}!', short: '🔥 A {n} pontos do seu recorde.', almost: '🔥 Faltou outra peça de {half} para chegar a {n}.', week: 'Sua semana: {tiles}', weekToday: 'hoje {n}', bestLine: 'Recorde: {n}', beaten: 'Novo recorde', ladder: 'Peças desta partida até {top}; a próxima é {next}.', movesTime: ['1 jogada em {t}.', '{n} jogadas em {t}.'], newBest: '🏅 Novo recorde!', combo: 'Combo ×{n}', calls: ['Duas de uma vez!', 'Três de uma vez!', 'Quatro de uma vez!'],
    again: '🔁 Outra partida', startOver: 'Começar outra partida?', firstMerge: '✨ Isso! Duas iguais viram uma.',
  },
  como: [
    '🎯 Dobre peças sem parar. Você chega a 2048?',
    '👆 Deslize: todas as peças vão para esse lado, e duas iguais que se encontram viram uma (2 e 2 dão 4).',
    '⏱ Você começa com 60 jogadas. Chegar a 64, 128, 256, 512 e 1024 dá mais. Cada peça formada soma seus pontos.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
