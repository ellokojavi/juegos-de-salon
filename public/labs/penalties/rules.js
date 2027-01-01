/**
 * Penalties: the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same keys (C-3);
 * the rules are in engine.js, the ball and the goalkeeper in flight.js. See docs/games/penalties.md.
 */

export const GAME_ID = 'penalties';

/** What each team wears: who kicks and who keeps goal. Team 0 is the player, or the first of two. */
export const KITS = [
  {
    kicker: { shirt: '#d3202f', trim: '#f5f5f5', shorts: '#1c3f94', sock: '#f5f5f5', boot: '#ffd23f', skin: '#c98f66', hair: '#1d1611', number: '10', seed: 0.7 },
    guard: { shirt: '#9dff3a', trim: '#12062a', shorts: '#12062a', sock: '#9dff3a', boot: '#ff2e88', skin: '#e3b08a', hair: '#2f2118', glove: '#ff7a1a', number: '1', seed: 0.3 },
  },
  {
    kicker: { shirt: '#f2c21b', trim: '#1b2340', shorts: '#1b2340', sock: '#f2c21b', boot: '#2ee6d6', skin: '#7f5236', hair: '#15130f', number: '9', seed: 0.5 },
    guard: { shirt: '#ff7a1a', trim: '#12062a', shorts: '#2a1020', sock: '#ff7a1a', boot: '#f5f5f5', skin: '#a56f4a', hair: '#1d1611', glove: '#2ee6d6', number: '1', seed: 0.2 },
  },
];
/** The crowd's two colours, each team's shirt. */
export const CROWD = KITS.map(k => k.kicker.shirt);

const ES = {
  ui: {
    docTitle: 'Penales ⚽ · Juegos de Salón', gameChip: '⚽ Penales', menu: '‹ Laboratorio',
    title: 'Penales', lead: 'Cinco tiros para meterla y cinco para atajar.',
    howTitle: '⚽ Cómo se juega',
    modeCpu: 'Contra el celular', modeCpuHint: 'Pateas 5 y atajas 5', modeLocal: 'Un celular', modeLocalHint: 'De a 2, pasándolo', startOver: 'Hay una tanda a medias. Toca otra vez para empezar de nuevo',
    whoPlays: '¿Quiénes juegan?', playerPlaceholder: 'Jugador {n}', start: '¡A patear!', formError: 'Faltan nombres',
    resumeTitle: '⏯ Hay una tanda a medias', resume: 'Continuar', delete: 'Borrar', building: '🏟️ Armando el estadio…', no3d: 'No pudimos armar el estadio en este celular.', retry: 'Reintentar', why3d: '🔧 Qué falló',
    you: 'Tú', phone: 'Celular', board: '{a} {x}, {b} {y}',
    hintShoot: 'Desliza desde la pelota hasta donde la quieres', hintKeep: 'Desliza hacia donde vaya la pelota', hintWeak: 'Desliza hacia el arco',
    kicks: 'Patea {name}', keeps: 'Ataja {name}', yourKick: 'Te toca patear', yourSave: 'Te toca atajar', sudden: '¡Muerte súbita!', lastKick: '¡Último tiro!',
    goal: '¡Gol!', great: '¡Golazo!', save: '¡Atajada!', post: '¡Al palo!', wide: '¡Afuera!', over: '¡A las nubes!', kicked: '¡Pateado!',
    passTo: 'Pásale el celular a', passSave: 'para que ataje tu tiro', iSave: 'Listo para atajar',
    won: '¡Ganaste {x} a {y}!', lost: 'Perdiste {x} a {y}', winner: '¡Ganó {name}!', score: '{x} a {y}', summary: '⚽ {g} · 🧤 {s}', summaryGreat: '⚽ {g} · 🧤 {s} · 🚀 {t}',
    summaryAlt: '{g} goles, {s} atajadas y {t} golazos', newBest: '¡Tu mejor puntaje!', again: 'Otra tanda', changeMode: 'Cambiar modo', shareRotulo: '📤 Compartir', shareContext: 'En un celular',
  },
  como: ['🎯 Mete más goles que tu rival en cinco tiros. Contra el celular, cada gol vale 7 puntos, al ángulo 10 y cada atajada 10.', '⚽ Patea deslizando de la pelota al arco: si es rápido va más fuerte y si es curvo dobla.', '🧤 Ataja deslizando hacia donde va la pelota.'],
};

const EN = {
  ui: {
    docTitle: 'Penalties ⚽ · Parlor Games', gameChip: '⚽ Penalties', menu: '‹ Lab',
    title: 'Penalties', lead: 'Five kicks to score and five to save.',
    howTitle: '⚽ How to play',
    modeCpu: 'Against the phone', modeCpuHint: 'Take 5 kicks, save 5', modeLocal: 'One phone', modeLocalHint: 'For 2, passing it', startOver: 'There is a shootout in progress. Tap again to start over',
    whoPlays: 'Who is playing?', playerPlaceholder: 'Player {n}', start: 'Kick off!', formError: 'Names are missing',
    resumeTitle: '⏯ There is a shootout in progress', resume: 'Continue', delete: 'Delete', building: '🏟️ Building the stadium…', no3d: 'We could not build the stadium on this phone.', retry: 'Try again', why3d: '🔧 What failed',
    you: 'You', phone: 'Phone', board: '{a} {x}, {b} {y}',
    hintShoot: 'Swipe from the ball to where you want it', hintKeep: 'Swipe toward where the ball goes', hintWeak: 'Swipe toward the goal',
    kicks: '{name} kicks', keeps: '{name} in goal', yourKick: 'Your kick', yourSave: 'You are in goal', sudden: 'Sudden death!', lastKick: 'Last kick!',
    goal: 'Goal!', great: 'What a goal!', save: 'Saved!', post: 'Off the post!', wide: 'Wide!', over: 'Over the bar!', kicked: 'Kicked!',
    passTo: 'Pass the phone to', passSave: 'to save your shot', iSave: 'Ready to save',
    won: 'You won {x} to {y}!', lost: 'You lost {x} to {y}', winner: '{name} wins!', score: '{x} to {y}', summary: '⚽ {g} · 🧤 {s}', summaryGreat: '⚽ {g} · 🧤 {s} · 🚀 {t}',
    summaryAlt: '{g} goals, {s} saves and {t} top corners', newBest: 'Your best score!', again: 'Another shootout', changeMode: 'Change mode', shareRotulo: '📤 Share', shareContext: 'On one phone',
  },
  como: ['🎯 Score more goals than your rival in five kicks. Against the phone, a goal is 7 points, a top corner 10 and a save 10.', '⚽ Kick by swiping from the ball to the goal: a fast swipe kicks harder and a curved one bends.', '🧤 Save by swiping toward where the ball goes.'],
};

const PT = {
  ui: {
    docTitle: 'Pênaltis ⚽ · Jogos de Salão', gameChip: '⚽ Pênaltis', menu: '‹ Laboratório',
    title: 'Pênaltis', lead: 'Cinco chutes para marcar e cinco para defender.',
    howTitle: '⚽ Como se joga',
    modeCpu: 'Contra o celular', modeCpuHint: 'Chute 5 e defenda 5', modeLocal: 'Um celular', modeLocalHint: 'Para 2, passando', startOver: 'Há uma disputa pela metade. Toque de novo para recomeçar',
    whoPlays: 'Quem joga?', playerPlaceholder: 'Jogador {n}', start: 'Bora chutar!', formError: 'Faltam nomes',
    resumeTitle: '⏯ Há uma disputa pela metade', resume: 'Continuar', delete: 'Apagar', building: '🏟️ Montando o estádio…', no3d: 'Não conseguimos montar o estádio neste celular.', retry: 'Tentar de novo', why3d: '🔧 O que falhou',
    you: 'Você', phone: 'Celular', board: '{a} {x}, {b} {y}',
    hintShoot: 'Deslize da bola até onde você quer', hintKeep: 'Deslize para onde a bola for', hintWeak: 'Deslize em direção ao gol',
    kicks: '{name} chuta', keeps: '{name} no gol', yourKick: 'Sua vez de chutar', yourSave: 'Sua vez de defender', sudden: 'Morte súbita!', lastKick: 'Último chute!',
    goal: 'Gol!', great: 'Golaço!', save: 'Defendeu!', post: 'Na trave!', wide: 'Para fora!', over: 'Por cima!', kicked: 'Chutou!',
    passTo: 'Passe o celular para', passSave: 'para defender seu chute', iSave: 'Pronto para defender',
    won: 'Você ganhou de {x} a {y}!', lost: 'Você perdeu de {x} a {y}', winner: '{name} ganhou!', score: '{x} a {y}', summary: '⚽ {g} · 🧤 {s}', summaryGreat: '⚽ {g} · 🧤 {s} · 🚀 {t}',
    summaryAlt: '{g} gols, {s} defesas e {t} golaços', newBest: 'Sua melhor pontuação!', again: 'Outra disputa', changeMode: 'Mudar modo', shareRotulo: '📤 Compartilhar', shareContext: 'Num celular',
  },
  como: ['🎯 Faça mais gols que seu rival em cinco chutes. Contra o celular, cada gol vale 7 pontos, no ângulo 10 e cada defesa 10.', '⚽ Chute deslizando da bola até o gol: se for rápido sai mais forte e se for curvo faz efeito.', '🧤 Defenda deslizando para onde a bola vai.'],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
