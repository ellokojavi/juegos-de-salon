/**
 * Mirrors: the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same keys (C-3);
 * the rules are in engine.js. See docs/games/mirrors.md.
 */
export const GAME_ID = 'mirrors';
/** The tier of the pool (levels.js) each of the five stages draws from. */
export const STAGE_TIERS = [1, 2, 3, 4, 5];

const comment = (titulo, lead, ph, nombre, enviar, enviando, vacio, gracias, guardado, error, cancelar, cerrar) =>
  ({ titulo, lead, ph, nombre, enviar, enviando, vacio, gracias, guardado, error, cancelar, cerrar });

export const LOCALES = {
  es: {
    docTitle: 'Espejos 🪞 · Juegos de Salón', title: 'Espejos', lab: '‹ Laboratorio',
    tagline: 'Rebota la luz y enciende todas las estrellas.',
    howTitle: '🧠 Cómo se juega',
    how: [
      ['🌟', 'Pon los espejos para que la luz rebote y pase por todas las estrellas.'],
      ['🪞', 'Toca una casilla para poner un espejo. Tócalo otra vez para girarlo y una más para quitarlo.'],
      ['⏱️', '5 etapas, cada una más difícil, contra un reloj de 6 minutos. Enciende a la primera para ganar ★★★.'],
    ],
    play: '🪞 Jugar', fire: '▶ Encender', undo: '↶ Deshacer', hint: '💡 Pista', giveUp: '🏳️ Rendirse', sure: '¿Seguro?',
    trayLabel: 'Espejos por poner: {n}',
    meet: ['', '', 'Los asteroides detienen la luz.', '', 'El prisma divide la luz en dos.', 'Un portal lleva la luz al otro.'],
    sayStart: 'Toca una casilla para poner un espejo.', sayPlaced: 'Tócalo para girarlo.', sayTurned: 'Tócalo otra vez para quitarlo.',
    sayRemoved: 'De vuelta a la bandeja.', sayNoneLeft: 'No quedan espejos: quita uno.', sayTaken: 'Ahí no cabe un espejo.',
    sayUndone: 'Deshecho.', sayHint: 'Pon un espejo donde brilla (−1 ★).', sayNoHint: 'Ya están todos: toca Encender.', saySkipped: 'Etapa saltada.',
    missed: ['Faltó 1 estrella. Mueve un espejo.', 'Faltaron {n} estrellas. Mueve un espejo.'],
    stage: 'Etapa {n} de 5', cleared: '¡Etapa {n} iluminada!', tries: ['A la primera.', 'En {n} intentos.'], inTime: 'En {n}.',
    next: 'Siguiente etapa ›', seeResult: 'Ver el resultado ›', again: 'Jugar otra vez',
    best: '🏆 Récord: {n}', record: '🏆 ¡Nuevo récord!', timeUp: '⏱️ ¡Se acabó el tiempo!', done: '¡Listo!', passed: '{n} de 5 etapas iluminadas.',
    columns: ['Etapa', 'Dificultad', 'Estrellas', 'Tiempo', 'Puntos'], speed: '⚡ Rapidez (usaste {n})', total: 'Total',
    legend: 'Cada etapa vale 10, más 5 / 3 / 1 por encender en pocos intentos (★★★ / ★★ / ★), más hasta 10 por rapidez.',
    yourBest: 'Tu récord: {n}', solutionTitle: 'Así se iluminaba la etapa {n}', solutionTab: 'Etapa {n}',
    resumeTitle: 'Tienes una partida sin terminar (etapa {n} de 5).', resume: 'Continuar', discard: 'Empezar de nuevo',
    difficulty: ['', 'Fácil', 'Fácil +', 'Medio', 'Difícil', 'Experto'],
    commentOpen: '💬 Sugerencias y comentarios',
    comment: comment('¿Qué te pareció?', 'Cuéntanos qué etapa te costó, si los espejos se ponían fácil y qué te gustaría ver.', 'Por ejemplo: la etapa 4 me costó mucho.', 'Nombre o apodo (opcional)', 'Enviar comentario', 'Enviando…', 'Escribe algo primero.', '¡Gracias! 🙌 Tu comentario llegó.', 'Ahora no hay internet: tu comentario quedó en el celular y se envía solo después.', 'No se pudo enviar. Prueba de nuevo en un rato.', 'Cancelar', 'Cerrar'),
  },
  en: {
    docTitle: 'Mirrors 🪞 · Parlor Games', title: 'Mirrors', lab: '‹ Lab',
    tagline: 'Bounce the light and switch on every star.',
    howTitle: '🧠 How to play',
    how: [
      ['🌟', 'Place the mirrors so the light bounces and goes through every star.'],
      ['🪞', 'Tap a cell to place a mirror. Tap it again to turn it, and once more to remove it.'],
      ['⏱️', '5 stages, each one harder, against a 6-minute clock. Light them on the first try to win ★★★.'],
    ],
    play: '🪞 Play', fire: '▶ Light up', undo: '↶ Undo', hint: '💡 Hint', giveUp: '🏳️ Give up', sure: 'Sure?',
    trayLabel: 'Mirrors left to place: {n}',
    meet: ['', '', 'Asteroids stop the light.', '', 'The prism splits the light in two.', 'Light in one portal, out the other.'],
    sayStart: 'Tap a cell to place a mirror.', sayPlaced: 'Tap it to turn it.', sayTurned: 'Tap it again to remove it.',
    sayRemoved: 'Back in the tray.', sayNoneLeft: 'No mirrors left: remove one.', sayTaken: 'A mirror does not fit there.',
    sayUndone: 'Undone.', sayHint: 'Put a mirror where it glows (−1 ★).', sayNoHint: 'They are all placed: tap Light up.', saySkipped: 'Stage skipped.',
    missed: ['1 star was left dark. Move a mirror.', '{n} stars were left dark. Move a mirror.'],
    stage: 'Stage {n} of 5', cleared: 'Stage {n} lit!', tries: ['On the first try.', 'In {n} tries.'], inTime: 'In {n}.',
    next: 'Next stage ›', seeResult: 'See the result ›', again: 'Play again',
    best: '🏆 Best: {n}', record: '🏆 New best!', timeUp: '⏱️ Time is up!', done: 'Done!', passed: '{n} of 5 stages lit.',
    columns: ['Stage', 'Difficulty', 'Stars', 'Time', 'Points'], speed: '⚡ Speed (you used {n})', total: 'Total',
    legend: 'Each stage is worth 10, plus 5 / 3 / 1 for lighting it in few tries (★★★ / ★★ / ★), plus up to 10 for speed.',
    yourBest: 'Your best: {n}', solutionTitle: 'How stage {n} lit up', solutionTab: 'Stage {n}',
    resumeTitle: 'You have a game in progress (stage {n} of 5).', resume: 'Continue', discard: 'Start over',
    difficulty: ['', 'Easy', 'Easy +', 'Medium', 'Hard', 'Expert'],
    commentOpen: '💬 Suggestions and comments',
    comment: comment('What did you think?', 'Tell us which stage was hard, if placing mirrors was easy and what you would like to see.', 'For example: stage 4 was very hard.', 'Name or nickname (optional)', 'Send comment', 'Sending…', 'Write something first.', 'Thanks! 🙌 Your comment arrived.', 'There is no internet right now: your comment is saved on this phone and will be sent later.', 'It could not be sent. Try again in a while.', 'Cancel', 'Close'),
  },
  pt: {
    docTitle: 'Espelhos 🪞 · Jogos de Salão', title: 'Espelhos', lab: '‹ Laboratório',
    tagline: 'Rebata a luz e acenda todas as estrelas.',
    howTitle: '🧠 Como se joga',
    how: [
      ['🌟', 'Ponha os espelhos para que a luz rebata e passe por todas as estrelas.'],
      ['🪞', 'Toque numa casa para pôr um espelho. Toque de novo para girar e mais uma vez para tirar.'],
      ['⏱️', '5 etapas, cada uma mais difícil, contra um relógio de 6 minutos. Acenda de primeira para ganhar ★★★.'],
    ],
    play: '🪞 Jogar', fire: '▶ Acender', undo: '↶ Desfazer', hint: '💡 Dica', giveUp: '🏳️ Desistir', sure: 'Certeza?',
    trayLabel: 'Espelhos para pôr: {n}',
    meet: ['', '', 'Os asteroides param a luz.', '', 'O prisma divide a luz em dois.', 'Um portal leva a luz ao outro.'],
    sayStart: 'Toque numa casa para pôr um espelho.', sayPlaced: 'Toque nele para girar.', sayTurned: 'Toque de novo para tirar.',
    sayRemoved: 'De volta à bandeja.', sayNoneLeft: 'Acabaram os espelhos: tire um.', sayTaken: 'Aí não cabe um espelho.',
    sayUndone: 'Desfeito.', sayHint: 'Ponha um espelho onde brilha (−1 ★).', sayNoHint: 'Já estão todos: toque Acender.', saySkipped: 'Etapa pulada.',
    missed: ['Faltou 1 estrela. Mova um espelho.', 'Faltaram {n} estrelas. Mova um espelho.'],
    stage: 'Etapa {n} de 5', cleared: 'Etapa {n} iluminada!', tries: ['De primeira.', 'Em {n} tentativas.'], inTime: 'Em {n}.',
    next: 'Próxima etapa ›', seeResult: 'Ver o resultado ›', again: 'Jogar de novo',
    best: '🏆 Recorde: {n}', record: '🏆 Novo recorde!', timeUp: '⏱️ Acabou o tempo!', done: 'Pronto!', passed: '{n} de 5 etapas iluminadas.',
    columns: ['Etapa', 'Dificuldade', 'Estrelas', 'Tempo', 'Pontos'], speed: '⚡ Rapidez (você usou {n})', total: 'Total',
    legend: 'Cada etapa vale 10, mais 5 / 3 / 1 por acender em poucas tentativas (★★★ / ★★ / ★), mais até 10 por rapidez.',
    yourBest: 'Seu recorde: {n}', solutionTitle: 'Como a etapa {n} se iluminava', solutionTab: 'Etapa {n}',
    resumeTitle: 'Você tem um jogo em andamento (etapa {n} de 5).', resume: 'Continuar', discard: 'Recomeçar',
    difficulty: ['', 'Fácil', 'Fácil +', 'Médio', 'Difícil', 'Expert'],
    commentOpen: '💬 Sugestões e comentários',
    comment: comment('O que achou?', 'Conte qual etapa foi difícil, se era fácil pôr os espelhos e o que você gostaria de ver.', 'Por exemplo: a etapa 4 foi muito difícil.', 'Nome ou apelido (opcional)', 'Enviar comentário', 'Enviando…', 'Escreva algo primeiro.', 'Obrigado! 🙌 Seu comentário chegou.', 'Agora não há internet: seu comentário ficou no celular e será enviado depois.', 'Não foi possível enviar. Tente de novo daqui a pouco.', 'Cancelar', 'Fechar'),
  },
};
