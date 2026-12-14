/**
 * Fotón (Photon): the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same keys (C-3);
 * the rules are in engine.js. See docs/games/photon.md.
 */
export const GAME_ID = 'photon';
/** The tiers of the pool (levels.js); which one each stage draws from is engine.js's `tierFor`. */
export const STAGE_TIERS = [1, 2, 3, 4, 5, 6, 7];

const comment = (titulo, lead, ph, nombre, enviar, enviando, vacio, gracias, guardado, error, cancelar, cerrar) =>
  ({ titulo, lead, ph, nombre, enviar, enviando, vacio, gracias, guardado, error, cancelar, cerrar });

const ES = {
  docTitle: 'Fotón 💫 · Juegos de Salón', title: 'Fotón', menu: '‹ Menú',
  tagline: 'Rebota la luz en los espejos y enciende todas las estrellas.',
  howTitle: '🧠 Cómo se juega',
  how: [
    ['🌟', 'Pon los espejos y toca Encender: la luz tiene que rebotar y pasar por todas las estrellas.'],
    ['🪞', 'Arrastra los espejos al tablero. Toca uno para girarlo y sácalo del tablero para quitarlo.'],
    ['⏱️', 'Empiezas con 2:30 en el reloj y cada etapa encendida te da más tiempo. ¿Hasta dónde llegas?'],
  ],
  play: '💫 Empezar', fire: '▶ Encender', undo: '↶ Deshacer', clearAll: '🧹 Borrar todo', hint: '💡 Pista', skip: '⏭️ Saltar', sure: '¿Seguro?', skipAsk: 'Saltar cuesta 0:30. Toca de nuevo.', noTimeHint: 'Te falta tiempo para la pista (0:20).', noTimeSkip: 'Te falta tiempo para saltar (0:30).',
  trayLabel: 'Espejos por poner: {n}',
  meet: ['', '', '', '', 'El prisma divide la luz en dos.', 'Entra al hoyo negro, sale por el blanco.', '', 'Dos prismas: la luz se divide dos veces.'],
  // the prism as a striped mirror, in the lab (flag photon-prism): stage 4's line and Leyenda's
  meetStriped: ['La luz rebota en las rayas y pasa.', 'Dos de rayas: se divide dos veces.'],
  mirror: 'Espejo', sayStart: 'Arrastra un espejo al tablero.', sayPlaced: 'Tócalo para girarlo.', sayTurned: 'Arrástralo para moverlo.',
  sayDrop: 'Suelta para ponerlo.', sayDropOff: 'Suelta para quitarlo.', sayToBoard: 'Llévalo al tablero.',
  sayRemoved: 'De vuelta a la bandeja.', sayNoneLeft: 'No quedan espejos: quita uno.', sayTaken: 'Ahí no cabe un espejo.',
  sayUndone: 'Deshecho.', sayCleared: 'Tablero vacío. Deshacer los trae de vuelta.', sayHint: 'Pon un espejo donde brilla (−0:20).', sayNoHint: 'Ya están todos: toca Encender.', saySkipped: 'Otro tablero, la misma etapa (−0:30).', otherBoard: 'Otro tablero',
  missed: ['Faltó 1 estrella. Mueve un espejo.', 'Faltaron {n} estrellas. Mueve un espejo.'],
  stage: 'Etapa {n}', cleared: '¡Etapa {n} iluminada!', tries: ['A la primera.', 'En {n} intentos.'], inTime: 'En {n}.',
  next: 'Siguiente etapa ›', again: 'Jugar otra vez',
  record: '🏆 ¡Nuevo récord!', timeUp: '⏱️ ¡Se acabó el tiempo!', passed: ['1 etapa iluminada', '{n} etapas iluminadas'],
  columns: ['Etapa', 'Dificultad', 'Tiempo', 'Reloj'], start: 'Empiezas con', out: 'Se acabó',
  legend: 'Empiezas con 2:30. Cada etapa encendida da +0:45, o +1:00 si fue al primer intento. Cada intento fallido quita 0:10, cada pista 0:20 y saltar una etapa 0:30.',
  yourBest: 'Tu récord: {n}', solutionTitle: 'Así se iluminaba la etapa {n}', solutionTab: 'Etapa {n}',
  resumeTitle: 'Tienes una partida sin terminar (etapa {n}).', resume: 'Continuar', discard: 'Empezar de nuevo',
  difficulty: ['', 'Fácil', 'Fácil +', 'Medio', 'Difícil', 'Experto', 'Maestro', 'Leyenda'],
  commentOpen: '💬 Sugerencias y comentarios',
  comment: comment('¿Qué te pareció?', 'Cuéntanos qué etapa te costó, si los espejos se ponían fácil y qué te gustaría ver.', 'Por ejemplo: la etapa 4 me costó mucho.', 'Nombre o apodo (opcional)', 'Enviar comentario', 'Enviando…', 'Escribe algo primero.', '¡Gracias! 🙌 Tu comentario llegó.', 'Ahora no hay internet: tu comentario quedó en el celular y se envía solo después.', 'No se pudo enviar. Prueba de nuevo en un rato.', 'Cancelar', 'Cerrar'),
};

const EN = {
  docTitle: 'Photon 💫 · Parlor Games', title: 'Photon', menu: '‹ Menu',
  tagline: 'Bounce the light off the mirrors and switch on every star.',
  howTitle: '🧠 How to play',
  how: [
    ['🌟', 'Place the mirrors and tap Light up: the light has to bounce and go through every star.'],
    ['🪞', 'Drag the mirrors onto the board. Tap one to turn it, and drag it off the board to remove it.'],
    ['⏱️', 'You start with 2:30 on the clock, and every stage you light gives you more time. How far can you go?'],
  ],
  play: '💫 Start', fire: '▶ Light up', undo: '↶ Undo', clearAll: '🧹 Clear all', hint: '💡 Hint', skip: '⏭️ Skip', sure: 'Sure?', skipAsk: 'Skipping costs 0:30. Tap again.', noTimeHint: 'Not enough time for a hint (0:20).', noTimeSkip: 'Not enough time to skip (0:30).',
  trayLabel: 'Mirrors left to place: {n}',
  meet: ['', '', '', '', 'The prism splits the light in two.', 'In the black hole, out the white one.', '', 'Two prisms: the light splits twice.'],
  meetStriped: ['Light bounces off stripes and goes on.', 'Two striped ones: it splits twice.'],
  mirror: 'Mirror', sayStart: 'Drag a mirror onto the board.', sayPlaced: 'Tap it to turn it.', sayTurned: 'Drag it to move it.',
  sayDrop: 'Let go to place it.', sayDropOff: 'Let go to remove it.', sayToBoard: 'Bring it onto the board.',
  sayRemoved: 'Back in the tray.', sayNoneLeft: 'No mirrors left: remove one.', sayTaken: 'A mirror does not fit there.',
  sayUndone: 'Undone.', sayCleared: 'Board cleared. Undo brings them back.', sayHint: 'Put a mirror where it glows (−0:20).', sayNoHint: 'They are all placed: tap Light up.', saySkipped: 'Another board, the same stage (−0:30).', otherBoard: 'Another board',
  missed: ['1 star was left dark. Move a mirror.', '{n} stars were left dark. Move a mirror.'],
  stage: 'Stage {n}', cleared: 'Stage {n} lit!', tries: ['On the first try.', 'In {n} tries.'], inTime: 'In {n}.',
  next: 'Next stage ›', again: 'Play again',
  record: '🏆 New best!', timeUp: '⏱️ Time is up!', passed: ['1 stage lit', '{n} stages lit'],
  columns: ['Stage', 'Difficulty', 'Time', 'Clock'], start: 'You start with', out: 'Time up',
  legend: 'You start with 2:30. Each stage lit gives +0:45, or +1:00 on the first try. Each miss takes 0:10, each hint 0:20 and skipping a stage 0:30.',
  yourBest: 'Your best: {n}', solutionTitle: 'How stage {n} lit up', solutionTab: 'Stage {n}',
  resumeTitle: 'You have an unfinished game (stage {n}).', resume: 'Continue', discard: 'Start over',
  difficulty: ['', 'Easy', 'Easy +', 'Medium', 'Hard', 'Expert', 'Master', 'Legend'],
  commentOpen: '💬 Suggestions and comments',
  comment: comment('What did you think?', 'Tell us which stage was hard, if placing mirrors was easy and what you would like to see.', 'For example: stage 4 was very hard.', 'Name or nickname (optional)', 'Send comment', 'Sending…', 'Write something first.', 'Thanks! 🙌 Your comment arrived.', 'There is no internet right now: your comment is saved on this phone and will be sent later.', 'It could not be sent. Try again in a while.', 'Cancel', 'Close'),
};

const PT = {
  docTitle: 'Fóton 💫 · Jogos de Salão', title: 'Fóton', menu: '‹ Menu',
  tagline: 'Rebata a luz nos espelhos e acenda todas as estrelas.',
  howTitle: '🧠 Como se joga',
  how: [
    ['🌟', 'Ponha os espelhos e toque Acender: a luz tem que rebater e passar por todas as estrelas.'],
    ['🪞', 'Arraste os espelhos ao tabuleiro. Toque num para girar e arraste para fora para tirar.'],
    ['⏱️', 'Você começa com 2:30 no relógio, e cada etapa acesa te dá mais tempo. Até onde você chega?'],
  ],
  play: '💫 Começar', fire: '▶ Acender', undo: '↶ Desfazer', clearAll: '🧹 Apagar tudo', hint: '💡 Dica', skip: '⏭️ Pular', sure: 'Certeza?', skipAsk: 'Pular custa 0:30. Toque de novo.', noTimeHint: 'Falta tempo para a dica (0:20).', noTimeSkip: 'Falta tempo para pular (0:30).',
  trayLabel: 'Espelhos para pôr: {n}',
  meet: ['', '', '', '', 'O prisma divide a luz em dois.', 'Entra no buraco negro, sai pelo branco.', '', 'Dois prismas: a luz se divide duas vezes.'],
  meetStriped: ['A luz rebate nas listras e passa.', 'Dois listrados: se divide duas vezes.'],
  mirror: 'Espelho', sayStart: 'Arraste um espelho ao tabuleiro.', sayPlaced: 'Toque nele para girar.', sayTurned: 'Arraste para mover.',
  sayDrop: 'Solte para colocar.', sayDropOff: 'Solte para tirar.', sayToBoard: 'Leve ao tabuleiro.',
  sayRemoved: 'De volta à bandeja.', sayNoneLeft: 'Acabaram os espelhos: tire um.', sayTaken: 'Aí não cabe um espelho.',
  sayUndone: 'Desfeito.', sayCleared: 'Tabuleiro vazio. Desfazer traz de volta.', sayHint: 'Ponha um espelho onde brilha (−0:20).', sayNoHint: 'Já estão todos: toque Acender.', saySkipped: 'Outro tabuleiro, a mesma etapa (−0:30).', otherBoard: 'Outro tabuleiro',
  missed: ['Faltou 1 estrela. Mova um espelho.', 'Faltaram {n} estrelas. Mova um espelho.'],
  stage: 'Etapa {n}', cleared: 'Etapa {n} iluminada!', tries: ['De primeira.', 'Em {n} tentativas.'], inTime: 'Em {n}.',
  next: 'Próxima etapa ›', again: 'Jogar de novo',
  record: '🏆 Novo recorde!', timeUp: '⏱️ Acabou o tempo!', passed: ['1 etapa acesa', '{n} etapas acesas'],
  columns: ['Etapa', 'Dificuldade', 'Tempo', 'Relógio'], start: 'Você começa com', out: 'Acabou',
  legend: 'Você começa com 2:30. Cada etapa acesa dá +0:45, ou +1:00 se foi na primeira tentativa. Cada erro tira 0:10, cada dica 0:20 e pular uma etapa 0:30.',
  yourBest: 'Seu recorde: {n}', solutionTitle: 'Como a etapa {n} se iluminava', solutionTab: 'Etapa {n}',
  resumeTitle: 'Você tem uma partida sem terminar (etapa {n}).', resume: 'Continuar', discard: 'Recomeçar',
  difficulty: ['', 'Fácil', 'Fácil +', 'Médio', 'Difícil', 'Expert', 'Mestre', 'Lenda'],
  commentOpen: '💬 Sugestões e comentários',
  comment: comment('O que achou?', 'Conte qual etapa foi difícil, se era fácil pôr os espelhos e o que você gostaria de ver.', 'Por exemplo: a etapa 4 foi muito difícil.', 'Nome ou apelido (opcional)', 'Enviar comentário', 'Enviando…', 'Escreva algo primeiro.', 'Obrigado! 🙌 Seu comentário chegou.', 'Agora não há internet: seu comentário ficou no celular e será enviado depois.', 'Não foi possível enviar. Tente de novo daqui a pouco.', 'Cancelar', 'Fechar'),
};

export const LOCALES = { es: ES, en: EN, pt: PT };
