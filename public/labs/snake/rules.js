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
    score: 'Puntos', lives: 'Vidas', next: 'Próxima muda', fruitsLeft: 'Faltan {n} frutas para la próxima muda', livesLeft: 'Te quedan {n} vidas',
    boardLabel: 'El jardín de Culebrita',
    goTouch: 'Desliza para partir', goKeys: 'Parte con una flecha', goSmall: 'Los bordes se cruzan.',
    lifeLost: '¡Ay! Te quedan {n} vidas', lifeLostOne: '¡Ay! Te queda una vida', againTouch: 'Desliza para seguir', againKeys: 'Sigue con una flecha',
    paused: '⏸ Pausa', pause: '⏸ Pausa', giveUp: '🏳️ Terminar', giveUpSure: '🏳️ ¿Terminar aquí?',
    tipFruit: '🍒 Come {n} frutas para mudar de piel.', tipSoft: '✨ La piel está blanda. ¡Sal ya!',
    tipHard: '🌸 Las pieles con flores no se cruzan.', tipGarden: '🌷 ¡Encerraste un rincón y floreció!', tipBug: '🦋 La mariposa borra tu piel más antigua.', tipNone: '👆 Desliza en la pantalla para doblar.',
    overCrash: 'Fin de la partida', overFull: '¡Llenaste el jardín!', overEnded: 'Partida terminada',
    verdict: ['Tu jardín recién empieza', 'Un jardín con futuro', '¡Qué lindo jardín!', '¡Jardín de campeonato!'],
    summary: 'Mudas: {skins} · Casillas encerradas: {garden} · Tiempo: {t}', newBest: '🏆 ¡Tu mejor puntaje!', short: '🔥 A {n} puntos de tu récord.',
    again: '🔁 Otra partida', pictureAlt: 'El jardín que dejaste',
  },
  como: [
    '🎯 Come frutas y arma el jardín más grande que puedas.',
    '🐍 Tras varias frutas mudas de piel. La piel florece y te cierra el paso: chocar con ella o contigo cuesta una de tus 3 vidas.',
    '🌸 Sumas 10 por fruta, 50 por muda y 5 por casilla encerrada. La mariposa da 30 y borra una piel.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Snake 🐍 · Parlor Games', gameChip: 'Snake', menu: '‹ Lab',
    title: 'Snake', lead: 'Shed your skin, make the garden bloom and don\'t run into yourself.',
    howTitle: '📖 How to play', start: 'Start', startOver: 'Start a new game?',
    resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete',
    score: 'Points', lives: 'Lives', next: 'Next shed', fruitsLeft: '{n} fruits until you shed again', livesLeft: 'You have {n} lives left',
    boardLabel: 'The snake\'s garden',
    goTouch: 'Swipe to start', goKeys: 'Press an arrow to start', goSmall: 'You can cross the edges.',
    lifeLost: 'Ouch! You have {n} lives left', lifeLostOne: 'Ouch! You have one life left', againTouch: 'Swipe to go on', againKeys: 'Press an arrow to go on',
    paused: '⏸ Paused', pause: '⏸ Pause', giveUp: '🏳️ End game', giveUpSure: '🏳️ End it here?',
    tipFruit: '🍒 Eat {n} fruits to shed your skin.', tipSoft: '✨ The skin is still soft. Get out now!',
    tipHard: '🌸 You cannot cross a skin in bloom.', tipGarden: '🌷 You closed a corner and it bloomed!', tipBug: '🦋 The butterfly clears your oldest skin.', tipNone: '👆 Swipe anywhere to turn.',
    overCrash: 'Game over', overFull: 'You filled the garden!', overEnded: 'Game ended',
    verdict: ['Your garden is just starting', 'A garden with a future', 'What a lovely garden!', 'A prize-winning garden!'],
    summary: 'Sheds: {skins} · Squares closed off: {garden} · Time: {t}', newBest: '🏆 Your best score!', short: '🔥 {n} points short of your best.',
    again: '🔁 Another game', pictureAlt: 'The garden you left',
  },
  como: [
    '🎯 Eat fruits and grow the biggest garden you can.',
    '🐍 After a few fruits you shed your skin. It blooms and blocks the way: running into it or into yourself costs one of your 3 lives.',
    '🌸 You score 10 per fruit, 50 per shed and 5 per square closed off. The butterfly gives 30 and clears a skin.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Cobrinha 🐍 · Jogos de Salão', gameChip: 'Cobrinha', menu: '‹ Laboratório',
    title: 'Cobrinha', lead: 'Troque de pele, faça o jardim florir e não bata em você.',
    howTitle: '📖 Como se joga', start: 'Começar', startOver: 'Começar outra partida?',
    resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar',
    score: 'Pontos', lives: 'Vidas', next: 'Próxima troca', fruitsLeft: 'Faltam {n} frutas para a próxima troca', livesLeft: 'Você tem {n} vidas',
    boardLabel: 'O jardim da Cobrinha',
    goTouch: 'Deslize para começar', goKeys: 'Comece com uma seta', goSmall: 'Dá para atravessar as bordas.',
    lifeLost: 'Ai! Restam {n} vidas', lifeLostOne: 'Ai! Resta uma vida', againTouch: 'Deslize para continuar', againKeys: 'Continue com uma seta',
    paused: '⏸ Pausa', pause: '⏸ Pausa', giveUp: '🏳️ Terminar', giveUpSure: '🏳️ Terminar aqui?',
    tipFruit: '🍒 Coma {n} frutas para trocar de pele.', tipSoft: '✨ A pele ainda está mole. Saia já!',
    tipHard: '🌸 Não dá para atravessar peles com flores.', tipGarden: '🌷 Você fechou um canto e ele floresceu!', tipBug: '🦋 A borboleta apaga sua pele mais antiga.', tipNone: '👆 Deslize na tela para virar.',
    overCrash: 'Fim da partida', overFull: 'Você encheu o jardim!', overEnded: 'Partida encerrada',
    verdict: ['Seu jardim está só começando', 'Um jardim com futuro', 'Que jardim lindo!', 'Jardim de campeonato!'],
    summary: 'Trocas de pele: {skins} · Casas fechadas: {garden} · Tempo: {t}', newBest: '🏆 Sua melhor pontuação!', short: '🔥 A {n} pontos do seu recorde.',
    again: '🔁 Outra partida', pictureAlt: 'O jardim que você deixou',
  },
  como: [
    '🎯 Coma frutas e faça o maior jardim que puder.',
    '🐍 Depois de algumas frutas você troca de pele. Ela floresce e fecha o caminho: bater nela ou em você custa uma das suas 3 vidas.',
    '🌸 São 10 por fruta, 50 por troca e 5 por casa fechada. A borboleta dá 30 e apaga uma pele.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
