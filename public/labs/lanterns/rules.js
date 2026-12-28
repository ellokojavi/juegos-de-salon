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
    modeNight: '🏮 La noche de hoy', modeNightHint: 'Cuatro colgantes, los mismos para todos', modeOther: '🏮 Otra noche', modeOtherHint: 'Ya jugaste la de hoy: esta es nueva',
    modeCpu: '🤖 Duelo contra el celular', modeCpuHint: 'Pierde quien haga caer el colgante', modeLocal: '📱 Duelo de a dos', modeLocalHint: 'Por turnos, en un solo celular',
    boardLabel: 'El colgante de farolitos y los que faltan por colgar',
    stage: 'Colgante {n} de 4', points: '{n} puntos', lastOne: 'El último enciende la torre', lit: '¡Encendiste todo el pueblo!',
    undo: '↩️ Deshacer', hint: '💡 Pista −{n}', hintSure: '💡 ¿Gastar {n} puntos?',
    rule: 'Los dos lados de cada barra deben pesar lo mismo.',
    // The night's only new idea: its line over the board, and its card, under a drawing that shows it
    specials: {
      distance: { rule: 'Mientras más lejos del centro cuelga, más pesa.', title: 'Más lejos, pesa más', text: 'Un 2 colgado en la marca 3 equilibra a un 6 en la marca 1, porque 2 × 3 = 6.' },
      hidden: { rule: '«+4»: a ese lado le sobran 4 para igualar al otro.', title: 'Un peso secreto', text: 'No sabes cuánto pesa el «?». Pero si un lado dice «+4», le sobran 4: cuelga ese peso en el otro lado.' },
    },
    go: 'Vamos',
    burnt: '−{n} puntos', hinted: 'El {v} va en esa cuerda', returned: 'Bajé los que no iban ahí', notYet: 'Aún no está en equilibrio: mueve un farolito',
    duelRule: 'Cuelguen uno por turno. Pierde quien haga caer el colgante.',
    yourTurn: 'Te toca (rosados)', phoneTurn: 'Celular (celestes)', nowYou: 'Ahora tú: arrastra los demás', pinkTurn: 'Juega Rosado', cyanTurn: 'Juega Celeste', falls: 'Con +{n} se cae', pink: 'Rosado', cyan: 'Celeste',
    youWin: '¡Ganaste!', phoneWins: 'Ganó el celular', pinkWins: '¡Ganó Rosado!', cyanWins: '¡Ganó Celeste!', draw: '¡Empate!',
    fellYours: 'Tu {v} hizo caer el colgante.', fellPhone: 'El {v} del celular hizo caer el colgante.', fellBy: 'El {v} de {who} hizo caer el colgante.', shareWon: 'Le gané al celular', shareLost: 'Me ganó el celular', fellMine: 'Mi {v} hizo caer el colgante.', drawLine: 'El colgante aguantó todos los farolitos.',
    verdict: ['¡El pueblo está encendido!', '¡Qué linda noche!', '¡Noche brillante!', '¡Noche inolvidable!'],
    summary: 'Tiempo: {t} · Cambios: {moved} · Pistas: {hints}', newBest: '🏆 ¡Tu mejor noche!', short: '🔥 A {n} puntos de tu mejor noche.',
    again: '🏮 Otra noche', rematch: '⚔️ Revancha', changeMode: 'Cambiar modo', pictureAlt: 'El pueblo iluminado', shareLabel: '📣 Compartir', shareDuel: 'Duelo',
    detail: '🏮 Tu noche, colgante por colgante', part: 'Parte', time: 'Tiempo', moved: 'Cambios', hints: 'Pistas', partN: 'Colgante {n}',
  },
  como: [
    '🎯 Arrastra los farolitos a los espacios vacíos: los dos lados de cada barra deben pesar lo mismo.',
    '🏮 El número es su peso. Cada lado carga con todo lo que cuelga de él.',
    '💯 Partes con 100 puntos. Mover un farolito ya colgado te quita 5, y una pista, 10.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Lanterns 🏮 · Parlor Games', gameChip: '🏮 Lanterns', menu: '‹ Lab',
    title: 'Lanterns', lead: 'Balance the lanterns and light up the village.',
    howTitle: '📖 How to play', resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete', startOver: 'Leave the game in progress?',
    modeNight: '🏮 Tonight', modeNightHint: 'Four chandeliers, the same for everyone', modeOther: '🏮 Another night', modeOtherHint: 'You played today\'s: this one is new',
    modeCpu: '🤖 Duel against the phone', modeCpuHint: 'Whoever brings the chandelier down loses', modeLocal: '📱 Duel for two', modeLocalHint: 'Take turns on one phone',
    boardLabel: 'The chandelier of lanterns and the ones left to hang',
    stage: 'Chandelier {n} of 4', points: '{n} points', lastOne: 'The last one lights the tower', lit: 'You lit up the whole village!',
    undo: '↩️ Undo', hint: '💡 Hint −{n}', hintSure: '💡 Spend {n} points?',
    rule: 'Both sides of every bar must weigh the same.',
    // The night's only new idea: its line over the board, and its card, under a drawing that shows it
    specials: {
      distance: { rule: 'The farther from the center it hangs, the more it weighs.', title: 'Farther out, it weighs more', text: 'A 2 hung at mark 3 balances a 6 at mark 1, because 2 × 3 = 6.' },
      hidden: { rule: '“+4”: that side weighs 4 too much to match the other.', title: 'A secret weight', text: 'You do not know what the “?” weighs. But if a side says “+4”, it weighs 4 too much: hang that weight on the other side.' },
    },
    go: 'Let\'s go',
    burnt: '−{n} points', hinted: 'The {v} goes on that string', returned: 'I took down the misplaced ones', notYet: 'Not balanced yet: move a lantern',
    duelRule: 'Hang one each turn. Whoever brings the chandelier down loses.',
    yourTurn: 'Your turn (pink)', phoneTurn: 'Phone (blue)', nowYou: 'Your turn: drag the others', pinkTurn: 'Pink\'s turn', cyanTurn: 'Blue\'s turn', falls: 'At +{n} it falls', pink: 'Pink', cyan: 'Blue',
    youWin: 'You win!', phoneWins: 'The phone wins', pinkWins: 'Pink wins!', cyanWins: 'Blue wins!', draw: 'It\'s a draw!',
    fellYours: 'Your {v} brought the chandelier down.', fellPhone: 'The phone\'s {v} brought the chandelier down.', fellBy: '{who}\'s {v} brought the chandelier down.', shareWon: 'I beat the phone', shareLost: 'The phone beat me', fellMine: 'My {v} brought the chandelier down.', drawLine: 'The chandelier held every lantern.',
    verdict: ['The village is lit!', 'What a lovely night!', 'A brilliant night!', 'An unforgettable night!'],
    summary: 'Time: {t} · Changes: {moved} · Hints: {hints}', newBest: '🏆 Your best night!', short: '🔥 {n} points short of your best night.',
    again: '🏮 Another night', rematch: '⚔️ Rematch', changeMode: 'Change mode', pictureAlt: 'The village lit up', shareLabel: '📣 Share', shareDuel: 'Duel',
    detail: '🏮 Your night, chandelier by chandelier', part: 'Part', time: 'Time', moved: 'Changes', hints: 'Hints', partN: 'Chandelier {n}',
  },
  como: [
    '🎯 Drag the lanterns to the empty places: both sides of every bar must weigh the same.',
    '🏮 The number is its weight. Each side carries everything that hangs from it.',
    '💯 You start with 100 points. Moving a lantern you already hung costs 5, and a hint, 10.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Lanternas 🏮 · Jogos de Salão', gameChip: '🏮 Lanternas', menu: '‹ Laboratório',
    title: 'Lanternas', lead: 'Equilibre as lanternas e ilumine a vila.',
    howTitle: '📖 Como se joga', resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar', startOver: 'Deixar a partida pela metade?',
    modeNight: '🏮 A noite de hoje', modeNightHint: 'Quatro móbiles, os mesmos para todos', modeOther: '🏮 Outra noite', modeOtherHint: 'Você já jogou a de hoje: esta é nova',
    modeCpu: '🤖 Duelo contra o celular', modeCpuHint: 'Perde quem derrubar o móbile', modeLocal: '📱 Duelo para dois', modeLocalHint: 'Um de cada vez, no mesmo celular',
    boardLabel: 'O móbile de lanternas e as que faltam pendurar',
    stage: 'Móbile {n} de 4', points: '{n} pontos', lastOne: 'O último acende a torre', lit: 'Você iluminou a vila inteira!',
    undo: '↩️ Desfazer', hint: '💡 Dica −{n}', hintSure: '💡 Gastar {n} pontos?',
    rule: 'Os dois lados de cada barra devem pesar o mesmo.',
    // The night's only new idea: its line over the board, and its card, under a drawing that shows it
    specials: {
      distance: { rule: 'Quanto mais longe do centro fica, mais a lanterna pesa.', title: 'Mais longe, pesa mais', text: 'Um 2 pendurado na marca 3 equilibra um 6 na marca 1, porque 2 × 3 = 6.' },
      hidden: { rule: '«+4»: nesse lado sobram 4 para igualar o outro.', title: 'Um peso secreto', text: 'Você não sabe quanto pesa o «?». Mas se um lado diz «+4», sobram 4 nele: pendure esse peso do outro lado.' },
    },
    go: 'Vamos',
    burnt: '−{n} pontos', hinted: 'O {v} vai nessa corda', returned: 'Tirei as que não iam ali', notYet: 'Ainda não está em equilíbrio: mova uma lanterna',
    duelRule: 'Cada um pendura uma por vez. Perde quem derrubar o móbile.',
    yourTurn: 'Sua vez (rosas)', phoneTurn: 'Celular (azuis)', nowYou: 'Agora você: arraste as outras', pinkTurn: 'Vez do Rosa', cyanTurn: 'Vez do Azul', falls: 'Com +{n} cai', pink: 'Rosa', cyan: 'Azul',
    youWin: 'Você ganhou!', phoneWins: 'O celular ganhou', pinkWins: 'O Rosa ganhou!', cyanWins: 'O Azul ganhou!', draw: 'Empate!',
    fellYours: 'Seu {v} derrubou o móbile.', fellPhone: 'O {v} do celular derrubou o móbile.', fellBy: 'O {v} do {who} derrubou o móbile.', shareWon: 'Ganhei do celular', shareLost: 'O celular ganhou de mim', fellMine: 'Meu {v} derrubou o móbile.', drawLine: 'O móbile aguentou todas as lanternas.',
    verdict: ['A vila está iluminada!', 'Que linda noite!', 'Noite brilhante!', 'Noite inesquecível!'],
    summary: 'Tempo: {t} · Trocas: {moved} · Dicas: {hints}', newBest: '🏆 Sua melhor noite!', short: '🔥 A {n} pontos da sua melhor noite.',
    again: '🏮 Outra noite', rematch: '⚔️ Revanche', changeMode: 'Mudar modo', pictureAlt: 'A vila iluminada', shareLabel: '📣 Compartilhar', shareDuel: 'Duelo',
    detail: '🏮 Sua noite, móbile por móbile', part: 'Parte', time: 'Tempo', moved: 'Trocas', hints: 'Dicas', partN: 'Móbile {n}',
  },
  como: [
    '🎯 Arraste as lanternas para os espaços vazios: os dois lados de cada barra devem pesar o mesmo.',
    '🏮 O número é o peso dela. Cada lado carrega tudo o que está pendurado nele.',
    '💯 Você começa com 100 pontos. Mover uma lanterna já pendurada tira 5, e uma dica, 10.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
