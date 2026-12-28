/**
 * Farolitos (Lanterns, Lanternas): the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same
 * keys (C-3); the rules are in engine.js. In Spanish what hangs is a «colgante», never a «móvil», which is also a phone.
 */
export const GAME_ID = 'lanterns';

const ES = {
  ui: {
    docTitle: 'Farolitos 🏮 · Juegos de Salón', gameChip: '🏮 Farolitos', menu: '‹ Laboratorio',
    title: 'Farolitos', lead: 'Equilibra los farolitos y enciende el pueblo antes de que se acabe la vela.',
    howTitle: '📖 Cómo se juega', resumeTitle: '⏯ Hay una partida a medias', resume: 'Continuar', delete: 'Borrar', startOver: '¿Dejar la partida a medias?',
    modeNight: '🏮 La noche de hoy', modeNightHint: 'Cinco colgantes, los mismos para todos', modeOther: '🏮 Otra noche', modeOtherHint: 'Ya jugaste la de hoy: esta es nueva',
    modeCpu: '🤖 Duelo contra el celular', modeCpuHint: 'Pierde quien haga caer el colgante', modeLocal: '📱 Duelo de a dos', modeLocalHint: 'Por turnos, en un solo celular',
    boardLabel: 'El colgante de farolitos y los que faltan por colgar',
    stage: 'Colgante {n} de 5', candle: 'Vela: {n}', secondsLeft: 'Segundos: {n}', seconds: '{n} s',
    undo: '↩️ Deshacer', hint: '💡 Pista −{n}', hintSure: '💡 ¿Gastar {n}?',
    rules: [
      'Cuelga los farolitos: cada barra debe pesar lo mismo a ambos lados.',
      'Lo que cuelga abajo también pesa arriba. Mover un farolito colgado gasta la vela.',
      'El número de la barra es la distancia al centro, y multiplica el peso.',
      'Los farolitos con «?» esconden su peso. Cada punto sobre la barra es 1 de diferencia.',
      'El gran colgante: distancias y farolitos apagados a la vez.',
      'Iguala las barras de abajo para ganar luz. Si una se pone roja, está por caerse.',
    ],
    cards: {
      2: ['La distancia cuenta', 'Lejos del centro, un farolito tira más: un 2 colgado en el 3 pesa como un 6 colgado en el 1.'],
      3: ['Farolitos apagados', 'Algunos esconden su peso. Cuenta los puntos sobre la barra: dicen cuánto más pesa un lado que el otro. Llegan hasta 9.'],
      4: ['El gran colgante', 'Es el último, y trae distancias y farolitos apagados a la vez.'],
      5: ['Se levantó el viento', 'Tienes 60 segundos para ganar luz. Cada barra de abajo que iguales se vacía y te da luz. Si una se inclina demasiado, todo se cae y pierdes tiempo.'],
    },
    go: 'Vamos', blow: 'Que sople', paused: '⏸ Pausa', pausedText: 'El viento espera. Te quedan {n} s.', keepGoing: 'Seguir',
    candleOut: 'Se apagó la vela', candleOutText: 'Puedes encender otra, pero es más corta: dura la mitad.', lightAnother: 'Encender otra',
    burnt: '−{n} de vela', gained: '+{n} de luz', hinted: 'El {v} va en esa cuerda', returned: 'Bajé los que no iban ahí', notYet: 'Aún no está en equilibrio: mueve un farolito', fell: '¡Se cayó! Va otro colgante',
    duelRule: 'Cuelguen uno por turno. Si una barra queda con más de 5 de diferencia, todo se cae y pierde quien lo colgó.',
    yourTurn: 'Te toca', phoneTurn: 'Juega el celular', pinkTurn: 'Juega Rosado', cyanTurn: 'Juega Celeste', most: 'Máx. {n} de diferencia', pink: 'Rosado', cyan: 'Celeste',
    youWin: '¡Ganaste!', phoneWins: 'Ganó el celular', pinkWins: '¡Ganó Rosado!', cyanWins: '¡Ganó Celeste!', draw: '¡Empate!',
    fellYours: 'Tu {v} hizo caer el colgante.', fellPhone: 'El {v} del celular hizo caer el colgante.', fellBy: 'El {v} de {who} hizo caer el colgante.', shareWon: 'Le gané al celular', shareLost: 'Me ganó el celular', fellMine: 'Mi {v} hizo caer el colgante.', drawLine: 'El colgante aguantó todos los farolitos.',
    verdict: ['¡El pueblo está encendido!', '¡Qué linda noche!', '¡Noche brillante!', '¡Noche inolvidable!'],
    summary: 'Vela: {candle} · Viento: +{wind} · Tiempo: {t}', newBest: '🏆 ¡Tu mejor noche!', short: '🔥 A {n} de tu mejor noche.',
    again: '🏮 Otra noche', rematch: '⚔️ Revancha', changeMode: 'Cambiar modo', pictureAlt: 'El pueblo iluminado', shareLabel: '📣 Compartir', shareDuel: 'Duelo',
    detail: '🏮 Tu noche, colgante por colgante', part: 'Parte', time: 'Tiempo', moved: 'Movidos', hints: 'Pistas', partN: 'Colgante {n}', wind: 'Viento', windGot: '+{n} de luz',
  },
  como: [
    '🎯 Equilibra cinco colgantes: cada barra debe pesar lo mismo a ambos lados.',
    '🕯️ Colgar es gratis. Mover un farolito ya colgado gasta 4 de vela, y una pista gasta 10.',
    '🍃 Al final tienes 60 segundos de viento para ganar más luz. Tu puntaje es la vela que te quede más esa luz.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Lanterns 🏮 · Parlor Games', gameChip: '🏮 Lanterns', menu: '‹ Lab',
    title: 'Lanterns', lead: 'Balance the lanterns and light up the village before the candle runs out.',
    howTitle: '📖 How to play', resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete', startOver: 'Leave the game in progress?',
    modeNight: '🏮 Tonight', modeNightHint: 'Five chandeliers, the same for everyone', modeOther: '🏮 Another night', modeOtherHint: 'You played today\'s: this one is new',
    modeCpu: '🤖 Duel against the phone', modeCpuHint: 'Whoever brings the chandelier down loses', modeLocal: '📱 Duel for two', modeLocalHint: 'Take turns on one phone',
    boardLabel: 'The chandelier of lanterns and the ones left to hang',
    stage: 'Chandelier {n} of 5', candle: 'Candle: {n}', secondsLeft: 'Seconds left: {n}', seconds: '{n} s',
    undo: '↩️ Undo', hint: '💡 Hint −{n}', hintSure: '💡 Spend {n}?',
    rules: [
      'Hang the lanterns: every bar must weigh the same on both sides.',
      'What hangs below also weighs above. Moving a hung lantern burns the candle.',
      'The number on the bar is the distance from the center, and it multiplies the weight.',
      'Lanterns with a “?” hide their weight. Each dot over the bar is a difference of 1.',
      'The great chandelier: distances and unlit lanterns at once.',
      'Even out the lower bars to win light. If one turns red, it is about to fall.',
    ],
    cards: {
      2: ['Distance counts', 'Far from the center a lantern pulls harder: a 2 hung at 3 weighs like a 6 hung at 1.'],
      3: ['Unlit lanterns', 'Some hide their weight. Count the dots over the bar: they say how much more one side weighs than the other. They go up to 9.'],
      4: ['The great chandelier', 'It is the last one, with distances and unlit lanterns at once.'],
      5: ['The wind is up', 'You have 60 seconds to win light. Each lower bar you even out empties and gives you light. If one tilts too far, it all falls and you lose time.'],
    },
    go: 'Let\'s go', blow: 'Let it blow', paused: '⏸ Paused', pausedText: 'The wind is waiting. You have {n} s left.', keepGoing: 'Keep going',
    candleOut: 'The candle went out', candleOutText: 'You can light another one, but it is shorter: it lasts half as long.', lightAnother: 'Light another',
    burnt: '−{n} candle', gained: '+{n} light', hinted: 'The {v} goes on that string', returned: 'I took down the misplaced ones', notYet: 'Not balanced yet: move a lantern', fell: 'It fell! Here comes another',
    duelRule: 'Hang one each turn. If a bar is left with a difference of more than 5, it all falls and whoever hung it loses.',
    yourTurn: 'Your turn', phoneTurn: 'The phone\'s turn', pinkTurn: 'Pink\'s turn', cyanTurn: 'Blue\'s turn', most: 'Max. difference {n}', pink: 'Pink', cyan: 'Blue',
    youWin: 'You win!', phoneWins: 'The phone wins', pinkWins: 'Pink wins!', cyanWins: 'Blue wins!', draw: 'It\'s a draw!',
    fellYours: 'Your {v} brought the chandelier down.', fellPhone: 'The phone\'s {v} brought the chandelier down.', fellBy: '{who}\'s {v} brought the chandelier down.', shareWon: 'I beat the phone', shareLost: 'The phone beat me', fellMine: 'My {v} brought the chandelier down.', drawLine: 'The chandelier held every lantern.',
    verdict: ['The village is lit!', 'What a lovely night!', 'A brilliant night!', 'An unforgettable night!'],
    summary: 'Candle: {candle} · Wind: +{wind} · Time: {t}', newBest: '🏆 Your best night!', short: '🔥 {n} short of your best night.',
    again: '🏮 Another night', rematch: '⚔️ Rematch', changeMode: 'Change mode', pictureAlt: 'The village lit up', shareLabel: '📣 Share', shareDuel: 'Duel',
    detail: '🏮 Your night, chandelier by chandelier', part: 'Part', time: 'Time', moved: 'Moved', hints: 'Hints', partN: 'Chandelier {n}', wind: 'Wind', windGot: '+{n} light',
  },
  como: [
    '🎯 Balance five chandeliers: every bar must weigh the same on both sides.',
    '🕯️ Hanging is free. Moving a hung lantern burns 4 of the candle; a hint burns 10.',
    '🍃 At the end, 60 seconds of wind let you win more light. Your score is the candle left plus that light.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Lanternas 🏮 · Jogos de Salão', gameChip: '🏮 Lanternas', menu: '‹ Laboratório',
    title: 'Lanternas', lead: 'Equilibre as lanternas e ilumine a vila antes que a vela acabe.',
    howTitle: '📖 Como se joga', resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar', startOver: 'Deixar a partida pela metade?',
    modeNight: '🏮 A noite de hoje', modeNightHint: 'Cinco móbiles, os mesmos para todos', modeOther: '🏮 Outra noite', modeOtherHint: 'Você já jogou a de hoje: esta é nova',
    modeCpu: '🤖 Duelo contra o celular', modeCpuHint: 'Perde quem derrubar o móbile', modeLocal: '📱 Duelo para dois', modeLocalHint: 'Um de cada vez, no mesmo celular',
    boardLabel: 'O móbile de lanternas e as que faltam pendurar',
    stage: 'Móbile {n} de 5', candle: 'Vela: {n}', secondsLeft: 'Segundos: {n}', seconds: '{n} s',
    undo: '↩️ Desfazer', hint: '💡 Dica −{n}', hintSure: '💡 Gastar {n}?',
    rules: [
      'Pendure as lanternas: cada barra deve pesar o mesmo dos dois lados.',
      'O que está embaixo também pesa em cima. Mover uma lanterna pendurada gasta a vela.',
      'O número da barra é a distância até o centro, e multiplica o peso.',
      'As lanternas com «?» escondem o peso. Cada ponto sobre a barra é 1 de diferença.',
      'O grande móbile: distâncias e lanternas apagadas ao mesmo tempo.',
      'Iguale as barras de baixo para ganhar luz. Se uma ficar vermelha, está para cair.',
    ],
    cards: {
      2: ['A distância conta', 'Longe do centro, uma lanterna puxa mais: um 2 pendurado no 3 pesa como um 6 pendurado no 1.'],
      3: ['Lanternas apagadas', 'Algumas escondem o peso. Conte os pontos sobre a barra: eles dizem quanto um lado pesa mais que o outro. Vão até 9.'],
      4: ['O grande móbile', 'É o último, com distâncias e lanternas apagadas ao mesmo tempo.'],
      5: ['O vento chegou', 'Você tem 60 segundos para ganhar luz. Cada barra de baixo que você igualar se esvazia e rende luz. Se uma se inclinar demais, tudo cai e você perde tempo.'],
    },
    go: 'Vamos', blow: 'Pode soprar', paused: '⏸ Pausa', pausedText: 'O vento espera. Restam {n} s.', keepGoing: 'Continuar',
    candleOut: 'A vela se apagou', candleOutText: 'Você pode acender outra, mas ela é mais curta: dura a metade.', lightAnother: 'Acender outra',
    burnt: '−{n} de vela', gained: '+{n} de luz', hinted: 'O {v} vai nessa corda', returned: 'Tirei as que não iam ali', notYet: 'Ainda não está em equilíbrio: mova uma lanterna', fell: 'Caiu! Lá vem outro móbile',
    duelRule: 'Pendurem uma por vez. Se uma barra ficar com mais de 5 de diferença, tudo cai e perde quem pendurou.',
    yourTurn: 'Sua vez', phoneTurn: 'Vez do celular', pinkTurn: 'Vez do Rosa', cyanTurn: 'Vez do Azul', most: 'Máx. {n} de diferença', pink: 'Rosa', cyan: 'Azul',
    youWin: 'Você ganhou!', phoneWins: 'O celular ganhou', pinkWins: 'O Rosa ganhou!', cyanWins: 'O Azul ganhou!', draw: 'Empate!',
    fellYours: 'Seu {v} derrubou o móbile.', fellPhone: 'O {v} do celular derrubou o móbile.', fellBy: 'O {v} do {who} derrubou o móbile.', shareWon: 'Ganhei do celular', shareLost: 'O celular ganhou de mim', fellMine: 'Meu {v} derrubou o móbile.', drawLine: 'O móbile aguentou todas as lanternas.',
    verdict: ['A vila está iluminada!', 'Que linda noite!', 'Noite brilhante!', 'Noite inesquecível!'],
    summary: 'Vela: {candle} · Vento: +{wind} · Tempo: {t}', newBest: '🏆 Sua melhor noite!', short: '🔥 A {n} da sua melhor noite.',
    again: '🏮 Outra noite', rematch: '⚔️ Revanche', changeMode: 'Mudar modo', pictureAlt: 'A vila iluminada', shareLabel: '📣 Compartilhar', shareDuel: 'Duelo',
    detail: '🏮 Sua noite, móbile por móbile', part: 'Parte', time: 'Tempo', moved: 'Movidas', hints: 'Dicas', partN: 'Móbile {n}', wind: 'Vento', windGot: '+{n} de luz',
  },
  como: [
    '🎯 Equilibre cinco móbiles: cada barra deve pesar o mesmo dos dois lados.',
    '🕯️ Pendurar é grátis. Mover uma lanterna já pendurada gasta 4 da vela, e uma dica gasta 10.',
    '🍃 No fim você tem 60 segundos de vento para ganhar mais luz. Sua pontuação é a vela que sobrar mais essa luz.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
