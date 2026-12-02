/**
 * Drift (Derrape): the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same keys
 * (C-3); the physics and rules are in engine.js, the stages in tracks.js. See docs/games/drift.md and
 * the plan in docs/rally/.
 */

export const GAME_ID = 'drift';
/** The tuning panel's own memory on this phone (core section 12): never ranked, never sent. */
export const TUNING_KEY = 'juegos-de-salon:drift:tuning';

const ES = {
  ui: {
    docTitle: 'Derrape 🏁 · Juegos de Salón', gameChip: '🏁 Derrape', menu: '‹ Laboratorio',
    title: 'Derrape', lead: 'Corre contra tu fantasma y derrapa en cada curva para cargar el turbo.',
    liveryTitle: '🎨 Tu auto', liveryColour: 'Color', liveryNumber: 'Número', liveryLess: 'Bajar el número', liveryMore: 'Subir el número', liveryWho: 'En el costado va el nombre de tu perfil.', liveryNoProfile: 'Con un {perfil}, tu auto lleva tu nombre y tu bandera.', liveryProfile: 'perfil',
    colours: { pink: 'Rosado', red: 'Rojo', orange: 'Naranjo', green: 'Verde', blue: 'Azul', black: 'Negro' },
    howTitle: '🏁 Cómo se juega', play: '🏁 Empezar', go: '¡A jugar!',
    sceneLabel: 'Cómo ves la carrera', scene2d: '🗺️ Vista 2D', scene3d: '🚗 Vista 3D',
    gateOf: 'Puerta {n} de {total}', lapOf: 'Vuelta {n} de {total}', lapTime: 'Vuelta {n}: {clock}', lapBest: '⭐ Mejor vuelta: {clock}',
    turbo1: '¡Turbo!', turbo2: '¡Súper turbo!', turbo3: '¡Mega turbo!',
    padShort: '⚡ ¡Turbo!', padLong: '⚡ ¡Súper turbo!', arch: '¡Arco turbo!', streak: '🔥 Racha de {n} turbos', streakLost: '💥 Se cortó la racha',
    noteL: '{b} a la izquierda', noteR: '{b} a la derecha', bandSoft: 'Curva suave', bandMedium: 'Curva media', bandSharp: 'Curva cerrada', bandHairpin: 'Horquilla', noteTight: 'se cierra', noteThen: 'y luego', pauseLabel: 'Pausa', paused: 'En pausa', tapToGo: 'Toca para seguir', quit: 'Abandonar',
    resumeTitle: '⏯ Hay una partida a medias', resume: 'Continuar', delete: 'Borrar',
    boardYou: 'Tú', standTitle: 'Posiciones', finalTitle: '🏁 Llegada', standLeader: 'Líder', standYou: 'Tú', standRecord: 'Tu récord', standGhost: 'Fantasma', standGhostN: 'Fantasma {n}',
    ghostGap: '👻 {d} s', ghostRecord: '👻 ¡Nuevo récord! Tu fantasma correrá contigo la próxima vez.', ghostBest: '👻 Tu récord: {clock}.',
    resultTitle: 'Tu tiempo',
    ghostLabel: 'Contra quién corres', ghostMine: '👻 Mi récord', ghostRivals: '🏁 Los 3 de arriba', virtual: 'Virtual',
    rivalsLoading: 'Buscando a tus rivales…', rivalsList: 'Tus rivales: {list}.', mineBest: 'Compites contra tu mejor marca: {clock}', mineNone: 'Aún no tienes marca aquí: compites contra un piloto intermedio.', rivalsBots: ['un computador', 'dos computadores con niveles distintos', 'tres computadores con niveles distintos'], thisWeek: 'Esta semana: {name}', rivalsNone: 'Nadie es más rápido que tú aquí: corres contra tu récord.',
    rivalsPlace: '🏁 Contra tus rivales llegaste {n}.º de {of}.', boardRank: '🏆 Tu tiempo quedó {n}.º en el ranking.',
    medalGold: '🥇 Medalla de oro: le ganaste al piloto experto.', medalSilver: '🥈 Medalla de plata. El oro es {clock}.', medalBronze: '🥉 Medalla de bronce. La plata es {clock}.', medalNone: 'Sin medalla todavía. El bronce es {clock}.',
    pacerBeat: '👻 Le ganaste al fantasma del piloto intermedio por {s} s.', pacerLost: '👻 El fantasma del piloto intermedio llegó {s} s antes. ¡Alcánzalo!',
    again: '🏁 Jugar otra vez', shareRotulo: '📤 Compartir', shareContext: 'Contrarreloj', shareLine: '⏱️ Hice {time} en Derrape.',
    tuneOpen: 'Ajustes del auto', tuneTitle: '🔧 Ajustes del auto',
    tuneAhead: 'Camino a la vista en 2D (m)',
    tuneCopy: '📋 Copiar valores', tuneCopied: 'Copiados', tuneDefaults: 'Volver a los de fábrica',
    tuneFrame: 'Cuadro: {ms} ms', tuneClose: 'Cerrar',
    hint: '☝️ Deja un dedo en la pantalla: aceleras · a los lados: giras · abajo: frenas\n💨 Gira a fondo en la curva: derrapas',
    hintPoint: '☝️ Deja un dedo en la pantalla: aceleras · más a un lado, más giras · abajo: frenas\n💨 Gira a fondo en la curva: derrapas',
    controlLabel: 'Cómo giras', controlDrag: '👆 Deslizando el dedo', controlPoint: '📍 Según dónde está el dedo',
    tuneControls: 'Controles',
    tuneReach: 'Recorrido del pulgar (px)',
    tuneStage: 'Circuito (empieza de nuevo)', stageWeek: '📅 El de la semana', stageDay: '📆 El del día',
  },
  comoStage: '🚩 Corre la etapa de punta a punta en el menor tiempo: pasa sobre las placas del camino y te dan un turbo.',
  como: [
    '🏁 Da 2 vueltas en el menor tiempo: pasa sobre las placas del camino y te dan un turbo.',
    '☝️ Deja un dedo en la pantalla para acelerar y deslízalo a los lados para girar; hacia abajo frena.',
    '💨 Gira a fondo en una curva para derrapar: al enderezar sale el turbo.',
  ],
};

const EN = {
  ui: {
    docTitle: 'Drift 🏁 · Parlor Games', gameChip: '🏁 Drift', menu: '‹ Lab',
    title: 'Drift', lead: 'Race your ghost and drift through every bend to charge the turbo.',
    liveryTitle: '🎨 Your car', liveryColour: 'Colour', liveryNumber: 'Number', liveryLess: 'Lower the number', liveryMore: 'Raise the number', liveryWho: 'The side carries your profile’s name.', liveryNoProfile: 'With a {perfil}, your car carries your name and flag.', liveryProfile: 'profile',
    colours: { pink: 'Pink', red: 'Red', orange: 'Orange', green: 'Green', blue: 'Blue', black: 'Black' },
    howTitle: '🏁 How to play', play: '🏁 Start', go: 'Let\'s go!',
    sceneLabel: 'How you see the race', scene2d: '🗺️ 2D view', scene3d: '🚗 3D view',
    gateOf: 'Gate {n} of {total}', lapOf: 'Lap {n} of {total}', lapTime: 'Lap {n}: {clock}', lapBest: '⭐ Best lap: {clock}',
    turbo1: 'Turbo!', turbo2: 'Super turbo!', turbo3: 'Mega turbo!',
    padShort: '⚡ Turbo!', padLong: '⚡ Super turbo!', arch: 'Turbo arch!', streak: '🔥 Streak of {n} turbos', streakLost: '💥 Streak broken',
    noteL: '{b} left', noteR: '{b} right', bandSoft: 'Easy bend', bandMedium: 'Medium bend', bandSharp: 'Sharp bend', bandHairpin: 'Hairpin', noteTight: 'tightens', noteThen: 'then', pauseLabel: 'Pause', paused: 'Paused', tapToGo: 'Tap to go on', quit: 'Quit',
    resumeTitle: '⏯ There is a game in progress', resume: 'Continue', delete: 'Delete',
    boardYou: 'You', standTitle: 'Standings', finalTitle: '🏁 Finish', standLeader: 'Leader', standYou: 'You', standRecord: 'Your record', standGhost: 'Ghost', standGhostN: 'Ghost {n}',
    ghostGap: '👻 {d} s', ghostRecord: '👻 New record! Your ghost will race you next time.', ghostBest: '👻 Your record: {clock}.',
    resultTitle: 'Your time',
    ghostLabel: 'Who you race', ghostMine: '👻 My record', ghostRivals: '🏁 Next 3 rivals', virtual: 'Virtual',
    rivalsLoading: 'Looking for your rivals…', rivalsList: 'Your rivals: {list}.', mineBest: 'You race your best time: {clock}', mineNone: 'No time of yours here yet: you race an intermediate driver.', rivalsBots: ['a computer', 'two computers at different levels', 'three computers at different levels'], thisWeek: 'This week: {name}', rivalsNone: 'Nobody is faster than you here: you race your record.',
    rivalsPlace: '🏁 Against your rivals you placed {n} of {of}.', boardRank: '🏆 Your time is number {n} on the ranking.',
    medalGold: '🥇 Gold medal: you beat the expert driver.', medalSilver: '🥈 Silver medal. Gold is {clock}.', medalBronze: '🥉 Bronze medal. Silver is {clock}.', medalNone: 'No medal yet. Bronze is {clock}.',
    pacerBeat: '👻 You beat the intermediate driver’s ghost by {s} s.', pacerLost: '👻 The intermediate driver’s ghost finished {s} s ahead. Catch it!',
    again: '🏁 Play again', shareRotulo: '📤 Share', shareContext: 'Time trial', shareLine: '⏱️ I clocked {time} in Drift.',
    tuneOpen: 'Car settings', tuneTitle: '🔧 Car settings',
    tuneAhead: 'Road in view in 2D (m)',
    tuneCopy: '📋 Copy values', tuneCopied: 'Copied', tuneDefaults: 'Back to the defaults',
    tuneFrame: 'Frame: {ms} ms', tuneClose: 'Close',
    hint: '☝️ Keep a finger on the screen: accelerate · sideways: steer · down: brake\n💨 Turn hard into the bend: drift',
    hintPoint: '☝️ Keep a finger on the screen: accelerate · further to a side: steer harder · down: brake\n💨 Turn hard into the bend: drift',
    controlLabel: 'How you steer', controlDrag: '👆 Sliding the finger', controlPoint: '📍 By where the finger is',
    tuneControls: 'Controls',
    tuneReach: 'Thumb travel (px)',
    tuneStage: 'Circuit (starts again)', stageWeek: '📅 This week’s', stageDay: '📆 Today’s',
  },
  comoStage: '🚩 Drive the stage from end to end in the shortest time: drive over the pads on the road for a turbo.',
  como: [
    '🏁 Drive 2 laps in the shortest time: drive over the pads on the road for a turbo.',
    '☝️ Keep a finger on the screen to accelerate and slide it sideways to steer; down brakes.',
    '💨 Turn hard into a bend to drift: the turbo fires as you straighten.',
  ],
};

const PT = {
  ui: {
    docTitle: 'Derrapagem 🏁 · Jogos de Salão', gameChip: '🏁 Derrapagem', menu: '‹ Laboratório',
    title: 'Derrapagem', lead: 'Corra contra seu fantasma e derrape em cada curva para carregar o turbo.',
    liveryTitle: '🎨 Seu carro', liveryColour: 'Cor', liveryNumber: 'Número', liveryLess: 'Diminuir o número', liveryMore: 'Aumentar o número', liveryWho: 'Na lateral vai o nome do seu perfil.', liveryNoProfile: 'Com um {perfil}, seu carro leva seu nome e sua bandeira.', liveryProfile: 'perfil',
    colours: { pink: 'Rosa', red: 'Vermelho', orange: 'Laranja', green: 'Verde', blue: 'Azul', black: 'Preto' },
    howTitle: '🏁 Como se joga', play: '🏁 Começar', go: 'Bora jogar!',
    sceneLabel: 'Como você vê a corrida', scene2d: '🗺️ Visão 2D', scene3d: '🚗 Visão 3D',
    gateOf: 'Portão {n} de {total}', lapOf: 'Volta {n} de {total}', lapTime: 'Volta {n}: {clock}', lapBest: '⭐ Melhor volta: {clock}',
    turbo1: 'Turbo!', turbo2: 'Super turbo!', turbo3: 'Mega turbo!',
    padShort: '⚡ Turbo!', padLong: '⚡ Super turbo!', arch: 'Arco turbo!', streak: '🔥 Sequência de {n} turbos', streakLost: '💥 A sequência acabou',
    noteL: '{b} à esquerda', noteR: '{b} à direita', bandSoft: 'Curva suave', bandMedium: 'Curva média', bandSharp: 'Curva fechada', bandHairpin: 'Grampo', noteTight: 'fecha', noteThen: 'e depois', pauseLabel: 'Pausa', paused: 'Em pausa', tapToGo: 'Toque para seguir', quit: 'Abandonar',
    resumeTitle: '⏯ Há uma partida pela metade', resume: 'Continuar', delete: 'Apagar',
    boardYou: 'Você', standTitle: 'Posições', finalTitle: '🏁 Chegada', standLeader: 'Líder', standYou: 'Você', standRecord: 'Seu recorde', standGhost: 'Fantasma', standGhostN: 'Fantasma {n}',
    ghostGap: '👻 {d} s', ghostRecord: '👻 Novo recorde! Seu fantasma vai correr com você na próxima vez.', ghostBest: '👻 Seu recorde: {clock}.',
    resultTitle: 'Seu tempo',
    ghostLabel: 'Contra quem você corre', ghostMine: '👻 Recorde', ghostRivals: '🏁 Os 3 de cima', virtual: 'Virtual',
    rivalsLoading: 'Procurando seus rivais…', rivalsList: 'Seus rivais: {list}.', mineBest: 'Você corre contra sua melhor marca: {clock}', mineNone: 'Você ainda não tem marca aqui: corre contra um piloto intermediário.', rivalsBots: ['um computador', 'dois computadores de níveis diferentes', 'três computadores de níveis diferentes'], thisWeek: 'Esta semana: {name}', rivalsNone: 'Ninguém é mais rápido que você aqui: você corre contra seu recorde.',
    rivalsPlace: '🏁 Contra seus rivais você chegou em {n}.º de {of}.', boardRank: '🏆 Seu tempo ficou em {n}.º no ranking.',
    medalGold: '🥇 Medalha de ouro: você venceu o piloto experiente.', medalSilver: '🥈 Medalha de prata. O ouro é {clock}.', medalBronze: '🥉 Medalha de bronze. A prata é {clock}.', medalNone: 'Ainda sem medalha. O bronze é {clock}.',
    pacerBeat: '👻 Você venceu o fantasma do piloto intermediário por {s} s.', pacerLost: '👻 O fantasma do piloto intermediário chegou {s} s antes. Alcance-o!',
    again: '🏁 Jogar de novo', shareRotulo: '📤 Compartilhar', shareContext: 'Contra o relógio', shareLine: '⏱️ Fiz {time} em Derrapagem.',
    tuneOpen: 'Ajustes do carro', tuneTitle: '🔧 Ajustes do carro',
    tuneAhead: 'Estrada à vista em 2D (m)',
    tuneCopy: '📋 Copiar valores', tuneCopied: 'Copiados', tuneDefaults: 'Voltar aos de fábrica',
    tuneFrame: 'Quadro: {ms} ms', tuneClose: 'Fechar',
    hint: '☝️ Deixe um dedo na tela: acelera · para os lados: vira · para baixo: freia\n💨 Vire tudo na curva: derrapa',
    hintPoint: '☝️ Deixe um dedo na tela: acelera · mais para um lado, mais vira · para baixo: freia\n💨 Vire tudo na curva: derrapa',
    controlLabel: 'Como você vira', controlDrag: '👆 Deslizando o dedo', controlPoint: '📍 Pelo lugar do dedo',
    tuneControls: 'Controles',
    tuneReach: 'Curso do polegar (px)',
    tuneStage: 'Circuito (começa de novo)', stageWeek: '📅 O da semana', stageDay: '📆 O do dia',
  },
  comoStage: '🚩 Corra a etapa de ponta a ponta no menor tempo: passe sobre as placas do caminho e ganhe um turbo.',
  como: [
    '🏁 Dê 2 voltas no menor tempo: passe sobre as placas do caminho e ganhe um turbo.',
    '☝️ Deixe um dedo na tela para acelerar e deslize para os lados para virar; para baixo freia.',
    '💨 Vire tudo numa curva para derrapar: ao endireitar sai o turbo.',
  ],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
