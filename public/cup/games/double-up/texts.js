/**
 * 🔢 Doblete in La Copa: its texts in the three languages (C-3), merged into rules.js (D-331).
 * `juego` is its entry in `juegos`; `ui`, the keys its screen reads from T, all prefixed `du`.
 */
const ES = {
  juego: {
    nombre: 'Doblete', habilidad: 'lógica',
    como: [
      'Junta fichas iguales para doblarlas y llega a la más alta que puedas.',
      'Desliza: todas las fichas van hacia ese lado, y dos iguales que chocan se vuelven una.',
      'Partes con 60 jugadas. Llegar a 64, 128, 256, 512 y 1024 te da más.',
    ],
    puntaje: 'De 0 a 100 según los puntos que juntes en el tablero: unos 65 si llegas a 256 y casi 100 si llegas a 2048.',
    puntajeFinal: 'En la final cuentan tus puntos tal cual.',
    desempate: 'Si empatas, gana quien juntó más puntos en el tablero.',
  },
  ui: {
    duLoading: 'Preparando el tablero…',
    duPoints: 'Juntaste {n} puntos en el tablero y llegaste a {tile}.',
    duMoves: ['Hiciste 1 jugada.', 'Hiciste {n} jugadas.'],
  },
};

const EN = {
  juego: {
    nombre: 'Double Up', habilidad: 'logic',
    como: [
      'Merge matching tiles to double them, and reach the highest one you can.',
      'Swipe: every tile slides that way, and two matching tiles that meet become one.',
      'You start with 60 moves. Reaching 64, 128, 256, 512 and 1024 gives you more.',
    ],
    puntaje: 'From 0 to 100 by the points you make on the board: about 65 if you reach 256 and almost 100 if you reach 2048.',
    puntajeFinal: 'In the final your points count as they are.',
    desempate: 'In a tie, whoever made more points on the board wins.',
  },
  ui: {
    duLoading: 'Getting the board ready…',
    duPoints: 'You made {n} points on the board and reached {tile}.',
    duMoves: ['You made 1 move.', 'You made {n} moves.'],
  },
};

const PT = {
  juego: {
    nombre: 'Dobradinha', habilidad: 'lógica',
    como: [
      'Junte peças iguais para dobrá-las e chegue à mais alta que puder.',
      'Deslize: todas as peças vão para esse lado, e duas iguais que se encontram viram uma.',
      'Você começa com 60 jogadas. Chegar a 64, 128, 256, 512 e 1024 dá mais.',
    ],
    puntaje: 'De 0 a 100 pelos pontos que você fizer no tabuleiro: uns 65 se chegar a 256 e quase 100 se chegar a 2048.',
    puntajeFinal: 'Na final contam seus pontos como estão.',
    desempate: 'Em caso de empate, ganha quem fez mais pontos no tabuleiro.',
  },
  ui: {
    duLoading: 'Preparando o tabuleiro…',
    duPoints: 'Você fez {n} pontos no tabuleiro e chegou a {tile}.',
    duMoves: ['Você fez 1 jogada.', 'Você fez {n} jogadas.'],
  },
};

export default { es: ES, en: EN, pt: PT };
