/**
 * 🛞 Derrape in La Copa: its texts in the three languages (C-3), merged into rules.js (D-331).
 * `juego` is its entry in `juegos`; `ui`, the keys its screen reads from T, all prefixed `dr`.
 */
const ES = {
  juego: {
    nombre: 'Derrape', habilidad: 'pulso',
    como: [
      'Un circuito de rally: dos vueltas en el menor tiempo, contra el reloj.',
      'Mantén el dedo en la pantalla: el auto acelera solo. Desliza a los lados para doblar y hacia abajo para frenar.',
      'Derrapa en las curvas para cargar el turbo. Una sola carrera.',
    ],
    puntaje: 'De 0 a 100 según tu tiempo: 100 si igualas al piloto experto en ese circuito.',
    puntajeFinal: 'En la final cuentan tus puntos tal cual.',
    desempate: 'Si empatas, gana el tiempo más corto.',
  },
  ui: {
    drLoading: 'Preparando la pista…',
    drTime: 'Tu tiempo: {t}',
  },
};

const EN = {
  juego: {
    nombre: 'Drift', habilidad: 'reflexes',
    como: [
      'A rally circuit: two laps in the shortest time, against the clock.',
      'Keep your finger on the screen: the car speeds up on its own. Slide sideways to steer and down to brake.',
      'Drift through the bends to charge the turbo. One race only.',
    ],
    puntaje: 'From 0 to 100 by your time: 100 if you match the expert driver on that circuit.',
    puntajeFinal: 'In the final your points count as they are.',
    desempate: 'In a tie, the shorter time wins.',
  },
  ui: {
    drLoading: 'Getting the track ready…',
    drTime: 'Your time: {t}',
  },
};

const PT = {
  juego: {
    nombre: 'Derrapagem', habilidad: 'reflexos',
    como: [
      'Um circuito de rali: duas voltas no menor tempo, contra o relógio.',
      'Mantenha o dedo na tela: o carro acelera sozinho. Deslize para os lados para virar e para baixo para frear.',
      'Derrape nas curvas para carregar o turbo. Uma corrida só.',
    ],
    puntaje: 'De 0 a 100 pelo seu tempo: 100 se igualar o piloto experiente nesse circuito.',
    puntajeFinal: 'Na final contam seus pontos como estão.',
    desempate: 'Em caso de empate, ganha o menor tempo.',
  },
  ui: {
    drLoading: 'Preparando a pista…',
    drTime: 'Seu tempo: {t}',
  },
};

export default { es: ES, en: EN, pt: PT };
