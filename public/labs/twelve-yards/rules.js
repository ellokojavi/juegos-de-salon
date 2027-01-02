/**
 * Twelve Yards: the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same keys (C-3);
 * the rules are in engine.js, the ball and the goalkeeper in flight.js. See docs/games/twelve-yards.md.
 */

export const GAME_ID = 'twelve-yards';

/** What each team wears: who kicks and who keeps goal. Team 0 is the player, or the first of two. */
export const KITS = [
  {
    kicker: { shirt: '#d3202f', trim: '#f5f5f5', shorts: '#1c3f94', sock: '#f5f5f5', boot: '#ffd23f', who: 0, hair: '#1d1611', number: '10' },
    guard: { shirt: '#9dff3a', trim: '#12062a', shorts: '#12062a', sock: '#9dff3a', boot: '#ff2e88', who: 1, hair: '#2f2118', glove: '#ff7a1a', number: '1' },
  },
  {
    kicker: { shirt: '#f2c21b', trim: '#1b2340', shorts: '#1b2340', sock: '#f2c21b', boot: '#2ee6d6', who: 1, hair: '#15130f', number: '9' },
    guard: { shirt: '#ff7a1a', trim: '#12062a', shorts: '#2a1020', sock: '#ff7a1a', boot: '#f5f5f5', who: 0, hair: '#4a3020', glove: '#2ee6d6', number: '1' },
  },
];
/** The crowd's two colours, each team's shirt. */
export const CROWD = KITS.map(k => k.kicker.shirt);

const ES = {
  ui: {
    docTitle: 'Once pasos ⚽ · Juegos de Salón', gameChip: '⚽ Once pasos', menu: '‹ Laboratorio',
    title: 'Once pasos', lead: 'Tanda de penales: pateas cinco y atajas cinco.',
    howTitle: '⚽ Cómo se juega',
    modeCpu: 'Contra el celular', modeCpuHint: 'Pateas 5 y atajas 5', modeLocal: 'Un celular', modeLocalHint: 'De a 2, pasándolo', startOver: 'Hay una tanda a medias. Toca otra vez para empezar de nuevo',
    whoPlays: '¿Quiénes juegan?', playerPlaceholder: 'Jugador {n}', start: '¡A patear!', formError: 'Faltan nombres',
    resumeTitle: '⏯ Hay una tanda a medias', resume: 'Continuar', delete: 'Borrar', building: '🏟️ Armando el estadio…', no3d: 'No pudimos armar el estadio en este celular.', retry: 'Reintentar', why3d: '🔧 Qué falló',
    you: 'Tú', phone: 'Celular', board: '{a} {x}, {b} {y}',
    hintShoot: 'Mantén el dedo y arrastra para apuntar. Suelta antes del rojo', hintKeep: 'Mírale las caderas. Cuando patee, desliza hacia la pelota', hintHold: 'Mantén el dedo: la barra es la potencia', hintBeat: 'Toca cuando el anillo llegue a la pelota', hintSwitch: '¿El arquero se inclina a tu lado? Desliza al otro mientras corres', hintBait: 'Arrastra antes del tiro para dejarle un lado abierto', beatPerfect: '🎯 ¡Justo!', beatGood: '👌 Bien', beatEarly: '⏪ Muy pronto', beatLate: '⏩ Muy tarde', speed: '🚀 {v} km/h',
    kicks: 'Patea {name}', keeps: 'Ataja {name}', yourKick: 'Te toca patear', yourSave: 'Te toca atajar', sudden: '¡Muerte súbita!', lastKick: '¡Último tiro!',
    goal: '¡Gol!', great: '¡Golazo!', save: '¡Atajada!', post: '¡Al palo!', wide: '¡Afuera!', over: '¡A las nubes!', kicked: '¡Pateado!',
    passTo: 'Pásale el celular a', passSave: 'para que ataje tu tiro', iSave: 'Listo para atajar',
    won: '¡Ganaste {x} a {y}!', lost: 'Perdiste {x} a {y}', winner: '¡Ganó {name}!', score: '{x} a {y}', summary: '⚽ {g} · 🧤 {s}', summaryGreat: '⚽ {g} · 🧤 {s} · Golazos: {t}',
    summaryAlt: 'Goles: {g}. Atajadas: {s}. Golazos: {t}.', newBest: '¡Tu mejor puntaje!', again: 'Otra tanda', changeMode: 'Cambiar modo', shareRotulo: '📤 Compartir', shareContext: 'En un celular',
  },
  como: ['🎯 Mete más goles que tu rival en 5 tiros. Puntos contra el celular: gol 7, ángulo 10, atajada 10.', '⚽ Patea: mantén para dar potencia, arrastra para apuntar y suelta antes del rojo. Toca cuando el anillo llegue a la pelota.', '🧤 Ataja: mírale las caderas y desliza hacia la pelota.'],
};

const EN = {
  ui: {
    docTitle: 'Twelve Yards ⚽ · Parlor Games', gameChip: '⚽ Twelve Yards', menu: '‹ Lab',
    title: 'Twelve Yards', lead: 'A penalty shootout: take five, save five.',
    howTitle: '⚽ How to play',
    modeCpu: 'Against the phone', modeCpuHint: 'Take 5 kicks, save 5', modeLocal: 'One phone', modeLocalHint: 'For 2, passing it', startOver: 'There is a shootout in progress. Tap again to start over',
    whoPlays: 'Who is playing?', playerPlaceholder: 'Player {n}', start: 'Kick off!', formError: 'Names are missing',
    resumeTitle: '⏯ There is a shootout in progress', resume: 'Continue', delete: 'Delete', building: '🏟️ Building the stadium…', no3d: 'We could not build the stadium on this phone.', retry: 'Try again', why3d: '🔧 What failed',
    you: 'You', phone: 'Phone', board: '{a} {x}, {b} {y}',
    hintShoot: 'Hold and drag to aim. Let go before the red', hintKeep: 'Watch the hips. When the kick comes, swipe to the ball', hintHold: 'Hold your finger: the bar is the power', hintBeat: 'Tap when the ring reaches the ball', hintSwitch: 'Keeper leaning to your side? Swipe the other way in the run-up', hintBait: 'Drag before the kick to leave one side open', beatPerfect: '🎯 Perfect!', beatGood: '👌 Good', beatEarly: '⏪ Too soon', beatLate: '⏩ Too late', speed: '🚀 {v} km/h',
    kicks: '{name} kicks', keeps: '{name} in goal', yourKick: 'Your kick', yourSave: 'You are in goal', sudden: 'Sudden death!', lastKick: 'Last kick!',
    goal: 'Goal!', great: 'What a goal!', save: 'Saved!', post: 'Off the post!', wide: 'Wide!', over: 'Over the bar!', kicked: 'Kicked!',
    passTo: 'Pass the phone to', passSave: 'to save your shot', iSave: 'Ready to save',
    won: 'You won {x} to {y}!', lost: 'You lost {x} to {y}', winner: '{name} wins!', score: '{x} to {y}', summary: '⚽ {g} · 🧤 {s}', summaryGreat: '⚽ {g} · 🧤 {s} · Top corners: {t}',
    summaryAlt: 'Goals: {g}. Saves: {s}. Top corners: {t}.', newBest: 'Your best score!', again: 'Another shootout', changeMode: 'Change mode', shareRotulo: '📤 Share', shareContext: 'On one phone',
  },
  como: ['🎯 Score more goals than your rival in five kicks. Against the phone, a goal is 7 points, a top corner 10 and a save 10.', '⚽ Kick: hold for power, drag to aim and let go before the red. Then tap when the ring reaches the ball.', '🧤 Save: watch the hips and swipe to the ball.'],
};

const PT = {
  ui: {
    docTitle: 'Onze metros ⚽ · Jogos de Salão', gameChip: '⚽ Onze metros', menu: '‹ Laboratório',
    title: 'Onze metros', lead: 'Disputa de pênaltis: chute cinco e defenda cinco.',
    howTitle: '⚽ Como se joga',
    modeCpu: 'Contra o celular', modeCpuHint: 'Chute 5 e defenda 5', modeLocal: 'Um celular', modeLocalHint: 'Para 2, passando', startOver: 'Há uma disputa pela metade. Toque de novo para recomeçar',
    whoPlays: 'Quem joga?', playerPlaceholder: 'Jogador {n}', start: 'Bora chutar!', formError: 'Faltam nomes',
    resumeTitle: '⏯ Há uma disputa pela metade', resume: 'Continuar', delete: 'Apagar', building: '🏟️ Montando o estádio…', no3d: 'Não conseguimos montar o estádio neste celular.', retry: 'Tentar de novo', why3d: '🔧 O que falhou',
    you: 'Você', phone: 'Celular', board: '{a} {x}, {b} {y}',
    hintShoot: 'Segure e arraste para mirar. Solte antes do vermelho', hintKeep: 'Olhe o quadril. Quando ele chutar, deslize até a bola', hintHold: 'Segure o dedo: a barra é a força', hintBeat: 'Toque quando o anel chegar à bola', hintSwitch: 'O goleiro pende para o seu lado? Deslize para o outro na corrida', hintBait: 'Arraste antes do chute para deixar um lado aberto', beatPerfect: '🎯 Na hora!', beatGood: '👌 Boa', beatEarly: '⏪ Cedo demais', beatLate: '⏩ Tarde demais', speed: '🚀 {v} km/h',
    kicks: '{name} chuta', keeps: '{name} no gol', yourKick: 'Sua vez de chutar', yourSave: 'Sua vez de defender', sudden: 'Morte súbita!', lastKick: 'Último chute!',
    goal: 'Gol!', great: 'Golaço!', save: 'Defendeu!', post: 'Na trave!', wide: 'Para fora!', over: 'Por cima!', kicked: 'Chutou!',
    passTo: 'Passe o celular para', passSave: 'para defender seu chute', iSave: 'Pronto para defender',
    won: 'Você ganhou de {x} a {y}!', lost: 'Você perdeu de {x} a {y}', winner: '{name} ganhou!', score: '{x} a {y}', summary: '⚽ {g} · 🧤 {s}', summaryGreat: '⚽ {g} · 🧤 {s} · Golaços: {t}',
    summaryAlt: 'Gols: {g}. Defesas: {s}. Golaços: {t}.', newBest: 'Sua melhor pontuação!', again: 'Outra disputa', changeMode: 'Mudar modo', shareRotulo: '📤 Compartilhar', shareContext: 'Num celular',
  },
  como: ['🎯 Faça mais gols que seu rival em cinco chutes. Contra o celular: gol, 7 pontos; no ângulo, 10; defesa, 10.', '⚽ Chute: segure para dar força, arraste para mirar e solte antes do vermelho. Toque quando o anel chegar à bola.', '🧤 Defenda: olhe o quadril e deslize até a bola.'],
};

export const LOCALES = { es: ES, en: EN, pt: PT };
