/**
 * 🎨 Matiz in La Copa: its texts in the three languages (C-3), merged into rules.js (D-331).
 * `juego` is its entry in `juegos`; `ui`, the keys its screen reads from T, all prefixed `hu`.
 */
const ES = {
  juego: {
    nombre: 'Matiz', habilidad: 'buen ojo',
    como: [
      'Calca tres colores mezclando pinturas, con una sola mezcla para cada uno.',
      'Mantén apretada una pintura para verter; un toque echa una gota.',
      'Toca Mezclar cuando creas que es el color: no se puede corregir.',
    ],
    puntaje: 'De 0 a 100: el promedio de tus tres mezclas. Cada una vale 100 si el color es idéntico a simple vista.',
    desempate: 'Si empatas, gana quien sumó más puntos entre sus tres mezclas.',
  },
  ui: {
    huLoading: 'Preparando las pinturas…',
    huScores: 'Tus tres mezclas sacaron {a}, {b} y {c}. El promedio es {s}.',
  },
};

const EN = {
  juego: {
    nombre: 'Hue', habilidad: 'a good eye',
    como: [
      'Match three colors by mixing paint, with a single mix for each.',
      'Hold a paint to pour it; a tap adds one drop.',
      'Tap Mix when you think you have the color: there is no fixing it after.',
    ],
    puntaje: 'From 0 to 100: the average of your three mixes. Each is worth 100 if the color looks the same to the eye.',
    desempate: 'In a tie, whoever made more points across the three mixes wins.',
  },
  ui: {
    huLoading: 'Getting the paints ready…',
    huScores: 'Your three mixes scored {a}, {b} and {c}. The average is {s}.',
  },
};

const PT = {
  juego: {
    nombre: 'Matiz', habilidad: 'bom olho',
    como: [
      'Acerte três cores misturando tintas, com uma mistura só para cada uma.',
      'Segure uma tinta para despejar; um toque solta uma gota.',
      'Toque em Misturar quando achar que é a cor: não dá para corrigir depois.',
    ],
    puntaje: 'De 0 a 100: a média das suas três misturas. Cada uma vale 100 se a cor ficar idêntica a olho nu.',
    desempate: 'Em caso de empate, ganha quem somou mais pontos nas três misturas.',
  },
  ui: {
    huLoading: 'Preparando as tintas…',
    huScores: 'Suas três misturas tiraram {a}, {b} e {c}. A média é {s}.',
  },
};

export default { es: ES, en: EN, pt: PT };
