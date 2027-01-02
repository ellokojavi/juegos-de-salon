/**
 * Artefactos' rules, stages, and three-language texts (C-2, C-3), with no DOM so tests and tools load it in Node.
 */
export const GAME_ID = 'artifacts';
export const STAGE_TIERS = [1, 2, 3, 5, 6];

export const LOCALES = {
  es: {
    lema: 'Lleva la pelota a la canasta.',
    credito: ['Un juego de máquinas como ', ', de Sierra (1993).'], wiki: 'https://es.wikipedia.org/wiki/The_Incredible_Machine',
    comoSeJuega: '🧠 Cómo se juega',
    como: [
      ['🧩', 'Arrastra piezas de abajo al tablero; toca una rampa, ventilador o cañón para girarlo y suéltalo fuera para quitarlo.'],
      ['▶️', 'Toca Probar: la pelota tiene que quedar en la canasta 🧺.'],
      ['⏱️', '5 etapas, cada una más difícil, contra un reloj de 6 minutos.'],
    ],
    jugar: '⚙️ Empezar', nivel: 'Nivel {n}', objetivo: 'Lleva la pelota a la 🧺',
    piezas: { ramp: 'Rampa', plank: 'Tabla', spring: 'Cama elástica', fan: 'Ventilador', cannon: 'Cañón' },
    probar: '▶ Probar', parar: '■ Parar', girar: 'Girar', quitar: 'Quitar',
    elige: 'Arrastra una pieza al tablero.', toca: 'Toca dónde va la {p}.', noCabe: 'Ahí no cabe.',
    movida: 'Arrástrala para moverla.', suelta: 'Suelta para ponerla.', soltarQuitar: 'Suelta para quitarla.', soltarTablero: 'Llévala al tablero.', quitada: 'De vuelta a la bandeja.', deshecho: 'Deshecho.', deshacer: '↶ Deshacer', pista: '💡 Pista', pistaDice: 'Pon una {p} donde brilla (−1 ★).', sinPista: 'Ya tienes todo: prueba.', rendirse: '🏳️ Rendirse', rendirseSeguro: '¿Seguro?', rendida: 'Etapa saltada.',
    fallos: { spiked: '¡Pinchazo! 📌 Prueba otra cosa.', boom: '¡Bum! 💥 Tocó el fondo.', stuck: 'Se atascó. Prueba otra cosa.' },
    gano: '¡Funciona!', linea: ['Con 1 pieza.', 'Con {n} piezas.'], siguiente: 'Siguiente etapa ›', otraVez: 'Jugar otra vez', mejor: '🏆 Récord: {n}', etapa: 'Etapa {n} de 5', superada: '¡Etapa {n} superada!', enTiempo: 'En {n}.', verResultado: 'Ver el resultado ›', record: '🏆 ¡Nuevo récord!', sinTiempo: '⏱️ ¡Se acabó el tiempo!', finJuego: '¡Listo!', superadas: '{n} de 5 etapas superadas.', columnas: ['Etapa', 'Dificultad', 'Piezas', 'Tiempo', 'Puntos'], rapidez: '⚡ Rapidez (usaste {n})', total: 'Total', leyenda: 'Cada etapa vale 10, más 5 / 3 / 1 por usar pocas piezas (★★★ / ★★ / ★), más hasta 10 por rapidez.', tuMejor: 'Tu récord: {n}', solucionTitulo: 'Así se resolvía la etapa {n}', solucionTab: 'Etapa {n}', sinEngranaje: 'Sin ⚙️ (−1 ★).',
    compartir: '📤 Compartir resultado', resumenCompartir: '{pts}/85 pts · {passed}/5 etapas · {stars} · ⏱️ {time}',
    reanudarTitulo: 'Tienes una partida sin terminar (etapa {n} de 5).', reanudar: 'Continuar', descartar: 'Empezar de nuevo',
    fin: '¡Armaste todas las máquinas! 🏆', laboratorio: '‹ Laboratorio', otro: '🎲 Otro', dificultad: ['Aprendiendo', 'Fácil', 'Fácil +', 'Medio', 'Medio +', 'Difícil', 'Experto'],
    comentarAbrir: '💬 Sugerencias y comentarios',
    comentario: { titulo: '¿Qué te pareció?', lead: 'Cuéntanos qué nivel te costó, si las piezas se ponían fácil y qué pieza te gustaría.', ph: 'Por ejemplo: el nivel 3 me costó mucho.', nombre: 'Nombre o apodo (opcional)', enviar: 'Enviar comentario', enviando: 'Enviando…', vacio: 'Escribe algo primero.', gracias: '¡Gracias! 🙌 Tu comentario llegó.', guardado: 'Ahora no hay internet: tu comentario quedó en el celular y se envía solo después.', error: 'No se pudo enviar. Prueba de nuevo en un rato.', cancelar: 'Cancelar', cerrar: 'Cerrar' },
  },
  en: {
    lema: 'Get the ball into the basket.',
    credito: ['A machine game like ', ', by Sierra (1993).'], wiki: 'https://en.wikipedia.org/wiki/The_Incredible_Machine',
    comoSeJuega: '🧠 How to play',
    como: [
      ['🧩', 'Drag parts onto the board; tap a ramp, fan or cannon to turn it, and drop it outside to remove it.'],
      ['▶️', 'Tap Try: the ball has to end up in the basket 🧺.'],
      ['⏱️', '5 stages, each one harder, against a 6-minute clock.'],
    ],
    jugar: '⚙️ Start', nivel: 'Level {n}', objetivo: 'Get the ball to the 🧺',
    piezas: { ramp: 'Ramp', plank: 'Plank', spring: 'Trampoline', fan: 'Fan', cannon: 'Cannon' },
    probar: '▶ Try', parar: '■ Stop', girar: 'Turn', quitar: 'Remove',
    elige: 'Drag a part onto the board.', toca: 'Tap where the {p} goes.', noCabe: 'It does not fit there.',
    movida: 'Drag it to move it.', suelta: 'Let go to place it.', soltarQuitar: 'Let go to remove it.', soltarTablero: 'Bring it onto the board.', quitada: 'Back in the tray.', deshecho: 'Undone.', deshacer: '↶ Undo', pista: '💡 Hint', pistaDice: 'Put a {p} where it glows (−1 ★).', sinPista: 'You have it all: try it.', rendirse: '🏳️ Give up', rendirseSeguro: 'Sure?', rendida: 'Stage skipped.',
    fallos: { spiked: 'Popped! 📌 Try something else.', boom: 'Boom! 💥 It hit the bottom.', stuck: 'Stuck. Try something else.' },
    gano: 'It works!', linea: ['With 1 part.', 'With {n} parts.'], siguiente: 'Next stage ›', otraVez: 'Play again', mejor: '🏆 Best: {n}', etapa: 'Stage {n} of 5', superada: 'Stage {n} cleared!', enTiempo: 'In {n}.', verResultado: 'See the result ›', record: '🏆 New best!', sinTiempo: '⏱️ Time is up!', finJuego: 'Done!', superadas: '{n} of 5 stages cleared.', columnas: ['Stage', 'Difficulty', 'Parts', 'Time', 'Points'], rapidez: '⚡ Speed (you used {n})', total: 'Total', leyenda: 'Each stage is worth 10, plus 5 / 3 / 1 for using few parts (★★★ / ★★ / ★), plus up to 10 for speed.', tuMejor: 'Your best: {n}', solucionTitulo: 'How stage {n} worked', solucionTab: 'Stage {n}', sinEngranaje: 'No ⚙️ (−1 ★).',
    compartir: '📤 Share result', resumenCompartir: '{pts}/85 pts · {passed}/5 stages · {stars} · ⏱️ {time}',
    reanudarTitulo: 'You have a game in progress (stage {n} of 5).', reanudar: 'Continue', descartar: 'Start over',
    fin: 'You built every machine! 🏆', laboratorio: '‹ Lab', otro: '🎲 Another', dificultad: ['Learning', 'Easy', 'Easy +', 'Medium', 'Medium +', 'Hard', 'Expert'],
    comentarAbrir: '💬 Suggestions and comments',
    comentario: { titulo: 'What did you think?', lead: 'Tell us which level was hard, if placing parts was easy and what part you would like.', ph: 'For example: level 3 was very hard.', nombre: 'Name or nickname (optional)', enviar: 'Send comment', enviando: 'Sending…', vacio: 'Write something first.', gracias: 'Thanks! 🙌 Your comment arrived.', guardado: 'There is no internet right now: your comment is saved on this phone and will be sent later.', error: 'It could not be sent. Try again in a while.', cancelar: 'Cancel', cerrar: 'Close' },
  },
  pt: {
    lema: 'Leve a bola até a cesta.',
    credito: ['Um jogo de máquinas como ', ', da Sierra (1993).'], wiki: 'https://pt.wikipedia.org/wiki/The_Incredible_Machine',
    comoSeJuega: '🧠 Como se joga',
    como: [
      ['🧩', 'Arraste peças ao tabuleiro; toque numa rampa, ventilador ou canhão para girar e solte fora para tirar.'],
      ['▶️', 'Toque Testar: a bola tem que ficar na cesta 🧺.'],
      ['⏱️', '5 etapas, cada uma mais difícil, contra um relógio de 6 minutos.'],
    ],
    jugar: '⚙️ Começar', nivel: 'Nível {n}', objetivo: 'Leve a bola até a 🧺',
    piezas: { ramp: 'Rampa', plank: 'Tábua', spring: 'Cama elástica', fan: 'Ventilador', cannon: 'Canhão' },
    probar: '▶ Testar', parar: '■ Parar', girar: 'Girar', quitar: 'Tirar',
    elige: 'Arraste uma peça ao tabuleiro.', toca: 'Toque onde vai a {p}.', noCabe: 'Aí não cabe.',
    movida: 'Arraste para mover.', suelta: 'Solte para colocar.', soltarQuitar: 'Solte para tirar.', soltarTablero: 'Leve ao tabuleiro.', quitada: 'De volta à bandeja.', deshecho: 'Desfeito.', deshacer: '↶ Desfazer', pista: '💡 Dica', pistaDice: 'Ponha uma {p} onde brilha (−1 ★).', sinPista: 'Você já tem tudo: teste.', rendirse: '🏳️ Desistir', rendirseSeguro: 'Certeza?', rendida: 'Etapa pulada.',
    fallos: { spiked: 'Furou! 📌 Tente outra coisa.', boom: 'Bum! 💥 Bateu no fundo.', stuck: 'Presa. Tente outra coisa.' },
    gano: 'Funciona!', linea: ['Com 1 peça.', 'Com {n} peças.'], siguiente: 'Próxima etapa ›', otraVez: 'Jogar de novo', mejor: '🏆 Recorde: {n}', etapa: 'Etapa {n} de 5', superada: 'Etapa {n} superada!', enTiempo: 'Em {n}.', verResultado: 'Ver o resultado ›', record: '🏆 Novo recorde!', sinTiempo: '⏱️ Acabou o tempo!', finJuego: 'Pronto!', superadas: '{n} de 5 etapas superadas.', columnas: ['Etapa', 'Dificuldade', 'Peças', 'Tempo', 'Pontos'], rapidez: '⚡ Rapidez (você usou {n})', total: 'Total', leyenda: 'Cada etapa vale 10, mais 5 / 3 / 1 por usar poucas peças (★★★ / ★★ / ★), mais até 10 por rapidez.', tuMejor: 'Seu recorde: {n}', solucionTitulo: 'Como a etapa {n} funcionava', solucionTab: 'Etapa {n}', sinEngranaje: 'Sem ⚙️ (−1 ★).',
    compartir: '📤 Compartilhar resultado', resumenCompartir: '{pts}/85 pts · {passed}/5 etapas · {stars} · ⏱️ {time}',
    reanudarTitulo: 'Você tem um jogo em andamento (etapa {n} de 5).', reanudar: 'Continuar', descartar: 'Recomeçar',
    fin: 'Você montou todas as máquinas! 🏆', laboratorio: '‹ Laboratório', otro: '🎲 Outro', dificultad: ['Aprendendo', 'Fácil', 'Fácil +', 'Médio', 'Médio +', 'Difícil', 'Expert'],
    comentarAbrir: '💬 Sugestões e comentários',
    comentario: { titulo: 'O que achou?', lead: 'Conte qual nível foi difícil, se era fácil colocar as peças e que peça você gostaria.', ph: 'Por exemplo: o nível 3 foi muito difícil.', nombre: 'Nome ou apelido (opcional)', enviar: 'Enviar comentário', enviando: 'Enviando…', vacio: 'Escreva algo primeiro.', gracias: 'Obrigado! 🙌 Seu comentário chegou.', guardado: 'Agora não há internet: seu comentário ficou no celular e será enviado depois.', error: 'Não foi possível enviar. Tente de novo daqui a pouco.', cancelar: 'Cancelar', cerrar: 'Fechar' },
  },
};
