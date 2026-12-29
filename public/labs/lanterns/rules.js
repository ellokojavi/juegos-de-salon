/**
 * Faroles (Lanterns, Lanternas): the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same
 * keys (C-3); the rules are in engine.js. In Spanish what hangs is a «colgante», never a «móvil», which is also a phone.
 */
export const GAME_ID = 'lanterns';

const ES = {
  ui: {
    docTitle: 'Faroles 🏮 · Juegos de Salón', gameChip: '🏮 Faroles', menu: '‹ Laboratorio',
    title: 'Faroles', lead: 'Equilibra los faroles y enciende el pueblo.',
    howTitle: '📖 Cómo se juega', resumeTitle: '⏯ Hay una partida a medias', resume: 'Continuar', delete: 'Borrar', startOver: '¿Dejar la partida a medias?',
    modeNight: '🏮 La noche de hoy', modeNightHint: '4 minutos, los mismos colgantes para todos', modeOther: '🏮 Otra noche', modeOtherHint: 'Ya jugaste la de hoy: esta es nueva',
    modeCpu: '🤖 Duelo contra el celular', modeCpuHint: 'Pierde quien haga caer el colgante', modeLocal: '📱 Duelo de a dos', modeLocalHint: 'Por turnos, en un solo celular',
    boardLabel: 'El colgante de faroles y los que faltan por colgar',
    stage: 'Colgante {n} de 8', points: '{n} puntos', allDone: '¡Resolviste los ocho!', timeUp: '¡Se acabó el tiempo!', gained: '+{n} puntos', halfway: 'Barras niveladas: +{n}',
    undo: '↩️ Deshacer', hint: '💡 Pista −{n} s', hintSure: '💡 ¿Gastar {n} s?',
    // Each way to play: its name, its line over the board and, for a new one, the words of its card
    ways: {
      easy: { title: 'Para empezar', rule: 'Los dos lados de cada barra deben pesar lo mismo.' },
      nested: { title: 'Barras bajo barras', rule: 'Cada lado carga con todo lo que cuelga de él.' },
      far: { title: 'Más lejos, pesa más', rule: 'Mientras más lejos del centro cuelga, más pesa.', text: 'Un 2 colgado en la marca 3 equilibra a un 6 en la marca 1, porque 2 × 3 = 6.' },
      spare: { title: 'Sobra uno', rule: 'Uno de los faroles no va en ninguna parte.', text: 'Hay un farol de más. Descubre cuál es y déjalo abajo.' },
      secret: { title: 'Un peso secreto', rule: '«+4»: a ese lado le sobran 4 para igualar al otro.', text: 'No sabes cuánto pesa el «?». Pero si un lado dice «+4», le sobran 4: cuelga ese peso en el otro lado.' },
      mixed: { title: 'Cambiados de lugar', rule: 'Arrastra un farol sobre otro para cambiarlos. La distancia cuenta.', text: 'Están todos colgados, pero en lugares equivocados. Arrastra uno sobre otro para cambiarlos.' },
      silent: { title: 'Sin totales', rule: 'Suma tú: las barras no dicen los totales. Y sobra un farol.', text: 'Las barras ya no dicen cuánto pesa cada lado. Suma tú, y mira hacia dónde se inclinan. Además, sobra un farol.' },
      great: { title: 'El gran colgante', rule: 'Sin totales: la distancia multiplica el peso, y sobra un farol.' },
    },
    go: 'Vamos',
    paused: '⏸ Pausa', pausedText: 'El reloj está detenido. Te quedan {t}.', keepGoing: 'Seguir',
    burnt: '−{n} segundos', hinted: 'El {v} va en esa cuerda', returned: 'Bajé los que no iban ahí', notYet: 'Aún no está en equilibrio: mueve un farol',
    duelRule: 'Cuelguen uno por turno. Pierde quien haga caer el colgante.',
    yourTurn: 'Te toca (rosados)', phoneTurn: 'Celular (celestes)', nowYou: 'Ahora tú: arrastra los demás', pinkTurn: 'Juega Rosado', cyanTurn: 'Juega Celeste', falls: 'Con +{n} se cae', pink: 'Rosado', cyan: 'Celeste',
    youWin: '¡Ganaste!', phoneWins: 'Ganó el celular', pinkWins: '¡Ganó Rosado!', cyanWins: '¡Ganó Celeste!', draw: '¡Empate!',
    fellYours: 'Tu {v} hizo caer el colgante.', fellPhone: 'El {v} del celular hizo caer el colgante.', fellBy: 'El {v} de {who} hizo caer el colgante.', shareWon: 'Le gané al celular', shareLost: 'Me ganó el celular', fellMine: 'Mi {v} hizo caer el colgante.', drawLine: 'El colgante aguantó todos los faroles.',
    verdict: ['¡Buen comienzo!', '¡Qué linda noche!', '¡Noche brillante!', '¡Noche inolvidable!'],
    summary: 'Colgantes: {n} de 8 · Pistas: {h} · Tiempo: {t}', newBest: '🏆 ¡Tu mejor noche!', short: '🔥 A {n} puntos de tu mejor noche.',
    again: '🏮 Otra noche', rematch: '⚔️ Revancha', changeMode: 'Cambiar modo', pictureAlt: 'El pueblo iluminado', shareLabel: '📣 Compartir', shareDuel: 'Duelo',
    detail: '🏮 Tu noche, colgante por colgante', part: 'Colgante', time: 'Tiempo', gotPoints: 'Puntos',
  },
  como: [
    '🎯 Equilibra los colgantes que puedas en 4 minutos: los dos lados de cada barra deben pesar lo mismo.',
    '🏮 Arrastra los faroles a los espacios vacíos. El número es su peso, y todo lo que cuelga de un lado suma.',
    '💯 Los ocho suman 100 puntos y cada uno vale más. Una pista quita 15 segundos.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Lanterns 🏮 · Parlor Games', gameChip: '🏮 Lanterns', menu: '‹ Lab',
    title: 'Lanterns', lead: 'Balance the lanterns and light up the village.',
    howTitle: '📖 How to play', resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete', startOver: 'Leave the game in progress?',
    modeNight: '🏮 Tonight', modeNightHint: '4 minutes, the same chandeliers for everyone', modeOther: '🏮 Another night', modeOtherHint: 'You played today\'s: this one is new',
    modeCpu: '🤖 Duel against the phone', modeCpuHint: 'Whoever brings the chandelier down loses', modeLocal: '📱 Duel for two', modeLocalHint: 'Take turns on one phone',
    boardLabel: 'The chandelier of lanterns and the ones left to hang',
    stage: 'Chandelier {n} of 8', points: '{n} points', allDone: 'You solved all eight!', timeUp: 'Time is up!', gained: '+{n} points', halfway: 'Even bars: +{n}',
    undo: '↩️ Undo', hint: '💡 Hint −{n} s', hintSure: '💡 Spend {n} s?',
    // Each way to play: its name, its line over the board and, for a new one, the words of its card
    ways: {
      easy: { title: 'To begin', rule: 'Both sides of every bar must weigh the same.' },
      nested: { title: 'Bars under bars', rule: 'Each side carries everything that hangs from it.' },
      far: { title: 'Farther out, it weighs more', rule: 'The farther from the center it hangs, the more it weighs.', text: 'A 2 hung at mark 3 balances a 6 at mark 1, because 2 × 3 = 6.' },
      spare: { title: 'One too many', rule: 'One of the lanterns belongs nowhere.', text: 'There is one lantern too many. Find out which and leave it below.' },
      secret: { title: 'A secret weight', rule: '“+4”: that side weighs 4 too much to match the other.', text: 'You do not know what the “?” weighs. But if a side says “+4”, it weighs 4 too much: hang that weight on the other side.' },
      mixed: { title: 'Mixed up', rule: 'Drag a lantern onto another to swap them. Distance counts.', text: 'They are all up, but in the wrong places. Drag one onto another to swap them.' },
      silent: { title: 'No totals', rule: 'Do the sums: the bars do not tell the totals. And one lantern is left over.', text: 'The bars no longer say what each side weighs. Do the sums, and see which way they tilt. One lantern is left over too.' },
      great: { title: 'The great chandelier', rule: 'No totals: distance multiplies the weight, and one lantern is left over.' },
    },
    go: 'Let\'s go',
    paused: '⏸ Paused', pausedText: 'The clock is stopped. You have {t} left.', keepGoing: 'Keep going',
    burnt: '−{n} seconds', hinted: 'The {v} goes on that string', returned: 'I took down the misplaced ones', notYet: 'Not balanced yet: move a lantern',
    duelRule: 'Hang one each turn. Whoever brings the chandelier down loses.',
    yourTurn: 'Your turn (pink)', phoneTurn: 'Phone (blue)', nowYou: 'Your turn: drag the others', pinkTurn: 'Pink\'s turn', cyanTurn: 'Blue\'s turn', falls: 'At +{n} it falls', pink: 'Pink', cyan: 'Blue',
    youWin: 'You win!', phoneWins: 'The phone wins', pinkWins: 'Pink wins!', cyanWins: 'Blue wins!', draw: 'It\'s a draw!',
    fellYours: 'Your {v} brought the chandelier down.', fellPhone: 'The phone\'s {v} brought the chandelier down.', fellBy: '{who}\'s {v} brought the chandelier down.', shareWon: 'I beat the phone', shareLost: 'The phone beat me', fellMine: 'My {v} brought the chandelier down.', drawLine: 'The chandelier held every lantern.',
    verdict: ['A good start!', 'What a lovely night!', 'A brilliant night!', 'An unforgettable night!'],
    summary: 'Chandeliers: {n} of 8 · Hints: {h} · Time: {t}', newBest: '🏆 Your best night!', short: '🔥 {n} points short of your best night.',
    again: '🏮 Another night', rematch: '⚔️ Rematch', changeMode: 'Change mode', pictureAlt: 'The village lit up', shareLabel: '📣 Share', shareDuel: 'Duel',
    detail: '🏮 Your night, chandelier by chandelier', part: 'Chandelier', time: 'Time', gotPoints: 'Points',
  },
  como: [
    '🎯 Balance as many chandeliers as you can in 4 minutes: both sides of every bar must weigh the same.',
    '🏮 Drag the lanterns to the empty places. The number is its weight, and all that hangs from a side counts.',
    '💯 The eight add up to 100 points, each worth more. A hint costs 15 seconds.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Lanternas 🏮 · Jogos de Salão', gameChip: '🏮 Lanternas', menu: '‹ Laboratório',
    title: 'Lanternas', lead: 'Equilibre as lanternas e ilumine a vila.',
    howTitle: '📖 Como se joga', resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar', startOver: 'Deixar a partida pela metade?',
    modeNight: '🏮 A noite de hoje', modeNightHint: '4 minutos, os mesmos móbiles para todos', modeOther: '🏮 Outra noite', modeOtherHint: 'Você já jogou a de hoje: esta é nova',
    modeCpu: '🤖 Duelo contra o celular', modeCpuHint: 'Perde quem derrubar o móbile', modeLocal: '📱 Duelo para dois', modeLocalHint: 'Um de cada vez, no mesmo celular',
    boardLabel: 'O móbile de lanternas e as que faltam pendurar',
    stage: 'Móbile {n} de 8', points: '{n} pontos', allDone: 'Você resolveu os oito!', timeUp: 'O tempo acabou!', gained: '+{n} pontos', halfway: 'Barras niveladas: +{n}',
    undo: '↩️ Desfazer', hint: '💡 Dica −{n} s', hintSure: '💡 Gastar {n} s?',
    // Each way to play: its name, its line over the board and, for a new one, the words of its card
    ways: {
      easy: { title: 'Para começar', rule: 'Os dois lados de cada barra devem pesar o mesmo.' },
      nested: { title: 'Barras sob barras', rule: 'Cada lado carrega tudo o que está pendurado nele.' },
      far: { title: 'Mais longe, pesa mais', rule: 'Quanto mais longe do centro fica, mais a lanterna pesa.', text: 'Um 2 pendurado na marca 3 equilibra um 6 na marca 1, porque 2 × 3 = 6.' },
      spare: { title: 'Sobra uma', rule: 'Uma das lanternas não vai em lugar nenhum.', text: 'Há uma lanterna a mais. Descubra qual é e deixe-a embaixo.' },
      secret: { title: 'Um peso secreto', rule: '«+4»: nesse lado sobram 4 para igualar o outro.', text: 'Você não sabe quanto pesa o «?». Mas se um lado diz «+4», sobram 4 nele: pendure esse peso do outro lado.' },
      mixed: { title: 'Fora do lugar', rule: 'Arraste uma lanterna sobre outra para trocá-las. A distância conta.', text: 'Estão todas penduradas, mas nos lugares errados. Arraste uma sobre outra para trocá-las.' },
      silent: { title: 'Sem totais', rule: 'Some você: as barras não dizem os totais. E sobra uma lanterna.', text: 'As barras não dizem mais quanto pesa cada lado. Some você, e veja para onde se inclinam. Além disso, sobra uma lanterna.' },
      great: { title: 'O grande móbile', rule: 'Sem totais: a distância multiplica o peso, e sobra uma lanterna.' },
    },
    go: 'Vamos',
    paused: '⏸ Pausa', pausedText: 'O relógio está parado. Restam {t}.', keepGoing: 'Continuar',
    burnt: '−{n} segundos', hinted: 'O {v} vai nessa corda', returned: 'Tirei as que não iam ali', notYet: 'Ainda não está em equilíbrio: mova uma lanterna',
    duelRule: 'Cada um pendura uma por vez. Perde quem derrubar o móbile.',
    yourTurn: 'Sua vez (rosas)', phoneTurn: 'Celular (azuis)', nowYou: 'Agora você: arraste as outras', pinkTurn: 'Vez do Rosa', cyanTurn: 'Vez do Azul', falls: 'Com +{n} cai', pink: 'Rosa', cyan: 'Azul',
    youWin: 'Você ganhou!', phoneWins: 'O celular ganhou', pinkWins: 'O Rosa ganhou!', cyanWins: 'O Azul ganhou!', draw: 'Empate!',
    fellYours: 'Seu {v} derrubou o móbile.', fellPhone: 'O {v} do celular derrubou o móbile.', fellBy: 'O {v} do {who} derrubou o móbile.', shareWon: 'Ganhei do celular', shareLost: 'O celular ganhou de mim', fellMine: 'Meu {v} derrubou o móbile.', drawLine: 'O móbile aguentou todas as lanternas.',
    verdict: ['Bom começo!', 'Que linda noite!', 'Noite brilhante!', 'Noite inesquecível!'],
    summary: 'Móbiles: {n} de 8 · Dicas: {h} · Tempo: {t}', newBest: '🏆 Sua melhor noite!', short: '🔥 A {n} pontos da sua melhor noite.',
    again: '🏮 Outra noite', rematch: '⚔️ Revanche', changeMode: 'Mudar modo', pictureAlt: 'A vila iluminada', shareLabel: '📣 Compartilhar', shareDuel: 'Duelo',
    detail: '🏮 Sua noite, móbile por móbile', part: 'Móbile', time: 'Tempo', gotPoints: 'Pontos',
  },
  como: [
    '🎯 Equilibre todos os móbiles que puder em 4 minutos: os dois lados de cada barra devem pesar o mesmo.',
    '🏮 Arraste as lanternas para os espaços vazios. O número é o peso, e tudo o que está de um lado soma.',
    '💯 Os oito somam 100 pontos e cada um vale mais. Uma dica tira 15 segundos.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
