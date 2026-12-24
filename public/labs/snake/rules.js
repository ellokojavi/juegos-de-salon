/**
 * Culebrita (Snake, Cobrinha): the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same keys
 * (C-3); the rules are in engine.js. Asked for by a player (#2380); see docs/games/snake.md.
 */
export const GAME_ID = 'snake';

const ES = {
  ui: {
    docTitle: 'Culebrita 🐍 · Juegos de Salón', gameChip: 'Culebrita', menu: '‹ Laboratorio',
    title: 'Culebrita', lead: 'Muda de piel, haz florecer el jardín y no choques contigo.',
    howTitle: '📖 Cómo se juega', start: 'Empezar', startOver: '¿Empezar otra partida?',
    resumeTitle: '⏯ Hay una partida a medias', resume: 'Continuar', delete: 'Borrar',
    score: 'Puntos', lives: 'Vidas', next: 'Próxima muda', fruitsLeft: 'Frutas para la próxima muda: {n}', livesLeft: 'Vidas: {n}',
    boardLabel: 'El jardín de Culebrita',
    goTouch: 'Desliza para partir', goKeys: 'Presiona una flecha para partir', goSmall: 'Sales por un borde y entras por el otro.',
    lifeLost: '¡Ay! Te quedan {n} vidas', lifeLostOne: '¡Ay! Te queda una vida', againTouch: 'Desliza para seguir', againKeys: 'Presiona una flecha para seguir',
    paused: '⏸ Pausa', pause: '⏸ Pausa', giveUp: '🏳️ Terminar', giveUpSure: '🏳️ ¿Terminar aquí?',
    tipFruit: '🍒 Come {n} frutas para mudar de piel.', tipFruitOne: '🍒 Come una fruta más para mudar de piel.', tipSoft: '✨ La piel está blanda: puedes cruzarla.',
    tipHard: '🌸 No puedes cruzar una piel con flores.', tipGarden: '🌷 ¡Encerraste casillas y florecieron!', tipRing: '🌱 Rodea casillas con tu piel y florecen.', tipBug: '🦋 La mariposa borra tu piel más antigua.', tipNone: '👆 Desliza en la pantalla para doblar.',
    overCrash: 'Fin de la partida', overFull: '¡Llenaste el jardín!', overEnded: 'Partida terminada',
    verdict: ['¡Recién brotando!', '¡Esto ya florece!', '¡Qué jardín!', '¡Jardín de campeonato!'],
    summaryPlain: 'Mudas:\u00a0{skins} · Tiempo:\u00a0{t}', summary: 'Mudas:\u00a0{skins} · Casillas\u00a0encerradas:\u00a0{garden} · Tiempo:\u00a0{t}', newBest: '🏆 ¡Tu mejor puntaje!', short: '🔥 A {n} puntos de tu récord.',
    again: '🔁 Otra partida', pictureAlt: 'El jardín que dejaste',
  },
  como: [
    '🎯 Come frutas y arma un jardín enorme.',
    '🐍 Cuando comes varias frutas, mudas de piel. La piel florece y te cierra el paso: chocar con ella o contigo cuesta una de tus 3 vidas.',
    '🌸 Sumas 10 por fruta, 50 por muda y 5 por casilla que encierren tus pieles. La mariposa da 30 y borra una piel.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Snake 🐍 · Parlor Games', gameChip: 'Snake', menu: '‹ Lab',
    title: 'Snake', lead: 'Shed your skin, make the garden bloom and don\'t run into yourself.',
    howTitle: '📖 How to play', start: 'Start', startOver: 'Start a new game?',
    resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete',
    score: 'Points', lives: 'Lives', next: 'Next skin', fruitsLeft: 'Fruits until the next skin: {n}', livesLeft: 'Lives: {n}',
    boardLabel: 'The snake\'s garden',
    goTouch: 'Swipe to start', goKeys: 'Press an arrow to start', goSmall: 'Leave by one edge, come in by the other.',
    lifeLost: 'Ouch! You have {n} lives left', lifeLostOne: 'Ouch! You have one life left', againTouch: 'Swipe to go on', againKeys: 'Press an arrow to go on',
    paused: '⏸ Paused', pause: '⏸ Pause', giveUp: '🏳️ End game', giveUpSure: '🏳️ End it here?',
    tipFruit: '🍒 Eat {n} fruits to shed your skin.', tipFruitOne: '🍒 Eat one more fruit to shed your skin.', tipSoft: '✨ The skin is soft: you can cross it.',
    tipHard: '🌸 You cannot cross a skin in bloom.', tipGarden: '🌷 You closed off squares and they bloomed!', tipRing: '🌱 Surround squares and they bloom.', tipBug: '🦋 The butterfly clears your oldest skin.', tipNone: '👆 Swipe anywhere to turn.',
    overCrash: 'Game over', overFull: 'You filled the garden!', overEnded: 'Game ended',
    verdict: ['Just sprouting!', 'Now it\'s blooming!', 'What a garden!', 'A prize-winning garden!'],
    summaryPlain: 'Skins\u00a0shed:\u00a0{skins} · Time:\u00a0{t}', summary: 'Skins\u00a0shed:\u00a0{skins} · Squares\u00a0closed\u00a0off:\u00a0{garden} · Time:\u00a0{t}', newBest: '🏆 Your best score!', short: '🔥 {n} points short of your best.',
    again: '🔁 Another game', pictureAlt: 'The garden you left',
  },
  como: [
    '🎯 Eat fruit and grow a huge garden.',
    '🐍 After a few fruits you shed your skin. It blooms and blocks the way: running into it or yourself costs one of your 3 lives.',
    '🌸 You score 10 per fruit, 50 per skin shed and 5 per square your skins close off. The butterfly gives 30 and clears a skin.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Cobrinha 🐍 · Jogos de Salão', gameChip: 'Cobrinha', menu: '‹ Laboratório',
    title: 'Cobrinha', lead: 'Troque de pele, faça o jardim florir e não bata no próprio corpo.',
    howTitle: '📖 Como se joga', start: 'Começar', startOver: 'Começar outra partida?',
    resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar',
    score: 'Pontos', lives: 'Vidas', next: 'Próxima troca', fruitsLeft: 'Frutas para a próxima troca: {n}', livesLeft: 'Vidas: {n}',
    boardLabel: 'O jardim da Cobrinha',
    goTouch: 'Deslize para começar', goKeys: 'Aperte uma seta para começar', goSmall: 'Você sai por uma borda e entra pela outra.',
    lifeLost: 'Ai! Restam {n} vidas', lifeLostOne: 'Ai! Resta uma vida', againTouch: 'Deslize para continuar', againKeys: 'Aperte uma seta para continuar',
    paused: '⏸ Pausa', pause: '⏸ Pausa', giveUp: '🏳️ Terminar', giveUpSure: '🏳️ Terminar aqui?',
    tipFruit: '🍒 Coma {n} frutas para trocar de pele.', tipFruitOne: '🍒 Coma mais uma fruta para trocar de pele.', tipSoft: '✨ A pele está mole: dá para atravessar.',
    tipHard: '🌸 Não dá para atravessar peles com flores.', tipGarden: '🌷 Você cercou casas e elas floresceram!', tipRing: '🌱 Cerque casas e elas florescem.', tipBug: '🦋 A borboleta apaga sua pele mais antiga.', tipNone: '👆 Deslize na tela para virar.',
    overCrash: 'Fim da partida', overFull: 'Você encheu o jardim!', overEnded: 'Partida encerrada',
    verdict: ['Começando a brotar!', 'Já está florindo!', 'Que jardim!', 'Jardim de campeonato!'],
    summaryPlain: 'Trocas:\u00a0{skins} · Tempo:\u00a0{t}', summary: 'Trocas:\u00a0{skins} · Casas\u00a0cercadas:\u00a0{garden} · Tempo:\u00a0{t}', newBest: '🏆 Sua melhor pontuação!', short: '🔥 A {n} pontos do seu recorde.',
    again: '🔁 Outra partida', pictureAlt: 'O jardim que você deixou',
  },
  como: [
    '🎯 Coma frutas e faça um jardim enorme.',
    '🐍 Depois de algumas frutas você troca de pele. Ela floresce e fecha o caminho: bater nela ou no próprio corpo custa uma das suas 3 vidas.',
    '🌸 São 10 por fruta, 50 por troca e 5 por casa que suas peles cercarem. A borboleta dá 30 e apaga uma pele.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
