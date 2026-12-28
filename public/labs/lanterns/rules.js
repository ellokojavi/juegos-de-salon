/**
 * Farolitos (Lanterns, Lanternas): the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same
 * keys (C-3); the rules are in engine.js. In Spanish what hangs is a «colgante», never a «móvil», which is also a phone.
 */
export const GAME_ID = 'lanterns';

const ES = {
  ui: {
    docTitle: 'Farolitos 🏮 · Juegos de Salón', gameChip: '🏮 Farolitos', menu: '‹ Laboratorio',
    title: 'Farolitos', lead: 'Equilibra los farolitos y enciende el pueblo.',
    howTitle: '📖 Cómo se juega', resumeTitle: '⏯ Hay una partida a medias', resume: 'Continuar', delete: 'Borrar', startOver: '¿Dejar la partida a medias?',
    modeNight: '🏮 La noche de hoy', modeNightHint: 'Tres colgantes, los mismos para todos', modeOther: '🏮 Otra noche', modeOtherHint: 'Ya jugaste la de hoy: esta es nueva',
    modeCpu: '🤖 Duelo contra el celular', modeCpuHint: 'Pierde quien haga caer el colgante', modeLocal: '📱 Duelo de a dos', modeLocalHint: 'Por turnos, en un solo celular',
    boardLabel: 'El colgante de farolitos y los que faltan por colgar',
    stage: 'Colgante {n} de 3', points: '{n} puntos', more: '{n} más',
    undo: '↩️ Deshacer', hint: '💡 Pista −{n}', hintSure: '💡 ¿Gastar {n} puntos?',
    rule: 'Los dos lados de cada barra deben pesar lo mismo.',
    // The night's only new idea: its line over the board, and its card, under a drawing that shows it
    specials: {
      distance: { rule: 'Mientras más lejos del centro cuelga, más pesa.', title: 'Más lejos, pesa más', text: 'Un 2 colgado en la marca 3 equilibra a un 6 en la marca 1.' },
      hidden: { rule: 'El «?» esconde su peso. La barra dice cuánto más pesa un lado.', title: 'Farolitos apagados', text: 'El «?» esconde su peso. La barra te dice cuánto más pesa un lado que el otro.' },
    },
    go: 'Vamos',
    burnt: '−{n} puntos', hinted: 'El {v} va en esa cuerda', returned: 'Bajé los que no iban ahí', notYet: 'Aún no está en equilibrio: mueve un farolito',
    duelRule: 'Cuelguen uno por turno. Pierde quien haga caer el colgante.',
    yourTurn: 'Te toca', phoneTurn: 'Juega el celular', pinkTurn: 'Juega Rosado', cyanTurn: 'Juega Celeste', most: 'Máx. {n} de diferencia', pink: 'Rosado', cyan: 'Celeste',
    youWin: '¡Ganaste!', phoneWins: 'Ganó el celular', pinkWins: '¡Ganó Rosado!', cyanWins: '¡Ganó Celeste!', draw: '¡Empate!',
    fellYours: 'Tu {v} hizo caer el colgante.', fellPhone: 'El {v} del celular hizo caer el colgante.', fellBy: 'El {v} de {who} hizo caer el colgante.', shareWon: 'Le gané al celular', shareLost: 'Me ganó el celular', fellMine: 'Mi {v} hizo caer el colgante.', drawLine: 'El colgante aguantó todos los farolitos.',
    verdict: ['¡El pueblo está encendido!', '¡Qué linda noche!', '¡Noche brillante!', '¡Noche inolvidable!'],
    summary: 'Tiempo: {t} · Movidos: {moved} · Pistas: {hints}', newBest: '🏆 ¡Tu mejor noche!', short: '🔥 A {n} puntos de tu mejor noche.',
    again: '🏮 Otra noche', rematch: '⚔️ Revancha', changeMode: 'Cambiar modo', pictureAlt: 'El pueblo iluminado', shareLabel: '📣 Compartir', shareDuel: 'Duelo',
    detail: '🏮 Tu noche, colgante por colgante', part: 'Parte', time: 'Tiempo', moved: 'Movidos', hints: 'Pistas', partN: 'Colgante {n}',
  },
  como: [
    '🎯 Cuelga todos los farolitos para que los dos lados de cada barra pesen lo mismo.',
    '🏮 El número de cada farolito es su peso. Lo que cuelga más abajo también cuenta.',
    '💯 Partes con 100 puntos. Mover un farolito ya colgado te quita 5, y una pista, 10.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Lanterns 🏮 · Parlor Games', gameChip: '🏮 Lanterns', menu: '‹ Lab',
    title: 'Lanterns', lead: 'Balance the lanterns and light up the village.',
    howTitle: '📖 How to play', resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete', startOver: 'Leave the game in progress?',
    modeNight: '🏮 Tonight', modeNightHint: 'Three chandeliers, the same for everyone', modeOther: '🏮 Another night', modeOtherHint: 'You played today\'s: this one is new',
    modeCpu: '🤖 Duel against the phone', modeCpuHint: 'Whoever brings the chandelier down loses', modeLocal: '📱 Duel for two', modeLocalHint: 'Take turns on one phone',
    boardLabel: 'The chandelier of lanterns and the ones left to hang',
    stage: 'Chandelier {n} of 3', points: '{n} points', more: '{n} more',
    undo: '↩️ Undo', hint: '💡 Hint −{n}', hintSure: '💡 Spend {n} points?',
    rule: 'Both sides of every bar must weigh the same.',
    // The night's only new idea: its line over the board, and its card, under a drawing that shows it
    specials: {
      distance: { rule: 'The farther from the center it hangs, the more it weighs.', title: 'Farther out, it weighs more', text: 'A 2 hung at mark 3 balances a 6 at mark 1.' },
      hidden: { rule: 'The “?” hides its weight. The bar says how much more one side weighs.', title: 'Unlit lanterns', text: 'The “?” hides its weight. The bar tells you how much more one side weighs than the other.' },
    },
    go: 'Let\'s go',
    burnt: '−{n} points', hinted: 'The {v} goes on that string', returned: 'I took down the misplaced ones', notYet: 'Not balanced yet: move a lantern',
    duelRule: 'Hang one each turn. Whoever brings the chandelier down loses.',
    yourTurn: 'Your turn', phoneTurn: 'The phone\'s turn', pinkTurn: 'Pink\'s turn', cyanTurn: 'Blue\'s turn', most: 'Max. difference {n}', pink: 'Pink', cyan: 'Blue',
    youWin: 'You win!', phoneWins: 'The phone wins', pinkWins: 'Pink wins!', cyanWins: 'Blue wins!', draw: 'It\'s a draw!',
    fellYours: 'Your {v} brought the chandelier down.', fellPhone: 'The phone\'s {v} brought the chandelier down.', fellBy: '{who}\'s {v} brought the chandelier down.', shareWon: 'I beat the phone', shareLost: 'The phone beat me', fellMine: 'My {v} brought the chandelier down.', drawLine: 'The chandelier held every lantern.',
    verdict: ['The village is lit!', 'What a lovely night!', 'A brilliant night!', 'An unforgettable night!'],
    summary: 'Time: {t} · Moved: {moved} · Hints: {hints}', newBest: '🏆 Your best night!', short: '🔥 {n} points short of your best night.',
    again: '🏮 Another night', rematch: '⚔️ Rematch', changeMode: 'Change mode', pictureAlt: 'The village lit up', shareLabel: '📣 Share', shareDuel: 'Duel',
    detail: '🏮 Your night, chandelier by chandelier', part: 'Part', time: 'Time', moved: 'Moved', hints: 'Hints', partN: 'Chandelier {n}',
  },
  como: [
    '🎯 Hang all the lanterns so that both sides of every bar weigh the same.',
    '🏮 The number on each lantern is its weight. What hangs lower down counts too.',
    '💯 You start with 100 points. Moving a lantern you already hung costs 5, and a hint, 10.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Lanternas 🏮 · Jogos de Salão', gameChip: '🏮 Lanternas', menu: '‹ Laboratório',
    title: 'Lanternas', lead: 'Equilibre as lanternas e ilumine a vila.',
    howTitle: '📖 Como se joga', resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar', startOver: 'Deixar a partida pela metade?',
    modeNight: '🏮 A noite de hoje', modeNightHint: 'Três móbiles, os mesmos para todos', modeOther: '🏮 Outra noite', modeOtherHint: 'Você já jogou a de hoje: esta é nova',
    modeCpu: '🤖 Duelo contra o celular', modeCpuHint: 'Perde quem derrubar o móbile', modeLocal: '📱 Duelo para dois', modeLocalHint: 'Um de cada vez, no mesmo celular',
    boardLabel: 'O móbile de lanternas e as que faltam pendurar',
    stage: 'Móbile {n} de 3', points: '{n} pontos', more: '{n} a mais',
    undo: '↩️ Desfazer', hint: '💡 Dica −{n}', hintSure: '💡 Gastar {n} pontos?',
    rule: 'Os dois lados de cada barra devem pesar o mesmo.',
    // The night's only new idea: its line over the board, and its card, under a drawing that shows it
    specials: {
      distance: { rule: 'Quanto mais longe do centro fica, mais a lanterna pesa.', title: 'Mais longe, pesa mais', text: 'Um 2 pendurado na marca 3 equilibra um 6 na marca 1.' },
      hidden: { rule: 'O «?» esconde o peso. A barra diz quanto um lado pesa a mais.', title: 'Lanternas apagadas', text: 'O «?» esconde o peso. A barra diz quanto um lado pesa a mais que o outro.' },
    },
    go: 'Vamos',
    burnt: '−{n} pontos', hinted: 'O {v} vai nessa corda', returned: 'Tirei as que não iam ali', notYet: 'Ainda não está em equilíbrio: mova uma lanterna',
    duelRule: 'Cada um pendura uma por vez. Perde quem derrubar o móbile.',
    yourTurn: 'Sua vez', phoneTurn: 'Vez do celular', pinkTurn: 'Vez do Rosa', cyanTurn: 'Vez do Azul', most: 'Máx. {n} de diferença', pink: 'Rosa', cyan: 'Azul',
    youWin: 'Você ganhou!', phoneWins: 'O celular ganhou', pinkWins: 'O Rosa ganhou!', cyanWins: 'O Azul ganhou!', draw: 'Empate!',
    fellYours: 'Seu {v} derrubou o móbile.', fellPhone: 'O {v} do celular derrubou o móbile.', fellBy: 'O {v} do {who} derrubou o móbile.', shareWon: 'Ganhei do celular', shareLost: 'O celular ganhou de mim', fellMine: 'Meu {v} derrubou o móbile.', drawLine: 'O móbile aguentou todas as lanternas.',
    verdict: ['A vila está iluminada!', 'Que linda noite!', 'Noite brilhante!', 'Noite inesquecível!'],
    summary: 'Tempo: {t} · Movidas: {moved} · Dicas: {hints}', newBest: '🏆 Sua melhor noite!', short: '🔥 A {n} pontos da sua melhor noite.',
    again: '🏮 Outra noite', rematch: '⚔️ Revanche', changeMode: 'Mudar modo', pictureAlt: 'A vila iluminada', shareLabel: '📣 Compartilhar', shareDuel: 'Duelo',
    detail: '🏮 Sua noite, móbile por móbile', part: 'Parte', time: 'Tempo', moved: 'Movidas', hints: 'Dicas', partN: 'Móbile {n}',
  },
  como: [
    '🎯 Pendure todas as lanternas para que os dois lados de cada barra pesem o mesmo.',
    '🏮 O número de cada lanterna é o peso dela. O que fica mais embaixo também conta.',
    '💯 Você começa com 100 pontos. Mover uma lanterna já pendurada tira 5, e uma dica, 10.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
