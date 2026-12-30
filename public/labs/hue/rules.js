/**
 * Matiz (Hue): the game's data, no logic (C-2). Texts in LOCALES = { es, en, pt } with the same keys (C-3);
 * the rules are in engine.js. A colour's name is built here from engine.js's indexes (`nameKey`), so it reads the
 * same idea in every language, with Spanish and Portuguese agreeing in gender. See docs/games/hue.md.
 */

export const GAME_ID = 'hue';

const ES = {
  ui: {
    docTitle: 'Matiz 🎨 · Juegos de Salón', gameChip: '🎨 Matiz', menu: '‹ Laboratorio',
    title: 'Matiz', lead: 'Mezcla pintura de verdad hasta calcar el color.',
    creditBefore: 'Inspirado en ', creditAfter: ', de Spencer Hollister y Alison Steinmetz.',
    howTitle: '🎨 Cómo se juega',
    modeDaily: 'Color del día', modeDailyHint: 'Tres colores iguales para todos, una mezcla cada uno',
    modeDailyDone: 'Ver el de hoy', modeDailyDoneHint: 'Hiciste {s} de 300. Mañana hay otro.',
    modePractice: 'Práctica', modePracticeHint: 'Colores sin fin. Encadena colores con 85 o más para hacer una racha.',
    startOver: 'Toca otra vez para empezar de nuevo',
    resumeTitle: '⏯ Hay una mezcla a medias', resume: 'Continuar', delete: 'Borrar',
    target: 'Objetivo', yours: 'Tu mezcla', boardLabel: 'El bol con la pintura',
    subDaily: 'Color {n} de 3 · una sola mezcla', subPracticeStart: 'Color {n} · saca 85 o más para empezar una racha', subPracticeKeep: 'Color {n} · saca 85 o más para seguir tu racha de {s}', subRetry: 'Reintento · no cuenta para la racha',
    paintAria: '{paint}: mantén apretado para verter, toca para una gota', drop1: '1 gota', dropN: '{n} gotas',
    mix: 'Mezclar', bin: 'Vaciar el bol', full: '¡Bol lleno!', fullHint: 'Mezcla o vacíalo',
    spot: '¡Calcado!', spotHint: 'Idéntico a simple vista', streakToast: '¡Racha de {n}!', streakToastHint: 'Sigue así',
    mixedAs: 'Tu mezcla quedó', identical: 'Idéntica a simple vista', compassAria: 'Brújula del color: tu mezcla frente al objetivo', lightness: 'Claridad',
    running: 'Llevas {run} de 300', left1: 'Queda 1 color', leftN: 'Quedan {n} colores', next: 'Siguiente color',
    dailyTitle: 'Color del día #{n}', days1: '🔥 1 día seguido', daysN: '🔥 {n} días seguidos', practiceBtn: '🎨 Practicar',
    byColor: 'Color por color', recipeRow: 'Receta', yourRow: 'Tu mezcla', recipeOf: '{paint} {t}% · tú {y}%',
    streakN: '🔥 Racha de {n}: {n} colores seguidos con 85 o más', streak1: '🔥 Racha de 1: tu primer color con 85 o más', streakBest: '🔥 Racha de {n}: ¡tu mejor marca!', streakLost: 'Se cortó tu racha de {n}: este color quedó bajo 85', streakStart: 'Con 85 o más empiezas una racha de colores seguidos', retryLine: 'Reintento: no cuenta para la racha',
    changeMode: 'Cambiar modo', pictureAlt: 'Tus colores, cada objetivo sobre tu mezcla',
    another: 'Otro color', retry: 'Reintentar', recipeFold: 'Ver la receta (ya no podrás reintentar)', rankHint: 'Se juega en el color del día', streakChip: 'Racha', daysChip1: '1 día', daysChipN: '{n} días',
    streakWhat: 'Tu racha cuenta los colores seguidos con 85 o más al primer intento. Llevas {n}; tu mejor es {b}.', daysWhat: 'Cuenta los días seguidos que juegas el color del día. Llevas {n}; tu mejor es {b}.',
  },
  como: [
    '🎯 Calca el color del objetivo mezclando pinturas en el bol.',
    '👆 Mantén apretada una pintura para verter; un toque echa una gota. Luego toca Mezclar.',
    '🏅 Cada mezcla vale de 1 a 100. El color del día son tres colores; en Práctica, cada color seguido con 85 o más alarga tu racha.',
  ],
  paints: ['Rojo', 'Amarillo', 'Azul', 'Blanco', 'Negro'],
  tiers: ['Sigue probando', 'Vas bien', 'Cerca', '¡Muy bien!', '¡Excelente!', '¡Calcado!'],
  tags: {
    light: ['Un poco clara', 'Clara', 'Muy clara'], dark: ['Un poco oscura', 'Oscura', 'Muy oscura'],
    vivid: ['Algo chillona', 'Muy chillona'], dull: ['Algo apagada', 'Apagada'],
    lean: 'Tira a {c}', leans: { red: 'rojo', yellow: 'amarillo', green: 'verde', blue: 'azul', violet: 'violeta' },
  },
  hints: {
    perfect: 'Perfecta: no hay nada que corregir.', hair: 'A un pelo: la diferencia casi no se ve.',
    close: 'Muy cerca. Lo que falta es fino: mira la brújula.', compass: 'Mira la brújula: la flecha dice hacia dónde mover el color.',
    add: 'Le faltó <b>{mag} {paint}</b>', addMag: ['un toque de', 'un poco de', 'bastante', 'mucho'],
    excess: 'Te pasaste <b>{mag}</b> con el <b>{paint}</b>', excessMag: ['', 'un poco', 'bastante', 'mucho'],
  },
  // Noun then adjective; the adjective agrees with the noun (m, f)
  names: {
    order: 'noun-adj',
    nouns: {
      red: [['Frambuesa', 'f'], ['Rubí', 'm'], ['Cereza', 'f'], ['Granate', 'm']],
      pink: [['Chicle', 'm'], ['Flamenco', 'm'], ['Rosa', 'f'], ['Malvavisco', 'm']],
      orange: [['Mandarina', 'f'], ['Calabaza', 'f'], ['Ámbar', 'm'], ['Papaya', 'f']],
      peach: [['Durazno', 'm'], ['Salmón', 'm'], ['Coral', 'm'], ['Melón', 'm']],
      yellow: [['Limón', 'm'], ['Mostaza', 'f'], ['Maíz', 'm'], ['Miel', 'f']],
      lime: [['Pistacho', 'm'], ['Lima', 'f'], ['Kiwi', 'm'], ['Brote', 'm']],
      green: [['Musgo', 'm'], ['Jade', 'm'], ['Albahaca', 'f'], ['Helecho', 'm']],
      teal: [['Laguna', 'f'], ['Menta', 'f'], ['Turquesa', 'f'], ['Eucalipto', 'm']],
      blue: [['Océano', 'm'], ['Cielo', 'm'], ['Tinta', 'f'], ['Glaciar', 'm']],
      violet: [['Lavanda', 'f'], ['Berenjena', 'f'], ['Ciruela', 'f'], ['Amatista', 'f']],
      brown: [['Canela', 'f'], ['Cacao', 'm'], ['Terracota', 'f'], ['Café', 'm']],
      grey: [['Ceniza', 'f'], ['Grafito', 'm'], ['Niebla', 'f'], ['Pizarra', 'f']],
    },
    adj: {
      light: [['pálido', 'pálida'], ['de nube', 'de nube'], ['suave', 'suave'], ['lechoso', 'lechosa']],
      vivid: [['eléctrico', 'eléctrica'], ['intenso', 'intensa'], ['de neón', 'de neón'], ['salvaje', 'salvaje']],
      muted: [['ahumado', 'ahumada'], ['gastado', 'gastada'], ['de piedra', 'de piedra'], ['empolvado', 'empolvada']],
      dark: [['nocturno', 'nocturna'], ['profundo', 'profunda'], ['quemado', 'quemada'], ['de medianoche', 'de medianoche']],
      mid: [['de verano', 'de verano'], ['tostado', 'tostada'], ['dulce', 'dulce'], ['de feria', 'de feria']],
    },
  },
};

const EN = {
  ui: {
    docTitle: 'Hue 🎨 · Parlor Games', gameChip: '🎨 Hue', menu: '‹ Lab',
    title: 'Hue', lead: 'Mix real paint until you match the color.',
    creditBefore: 'Inspired by ', creditAfter: ', by Spencer Hollister and Alison Steinmetz.',
    howTitle: '🎨 How to play',
    modeDaily: 'Daily color', modeDailyHint: 'Three colors, the same for everyone, one mix each',
    modeDailyDone: 'See today\'s', modeDailyDoneHint: 'You scored {s} of 300. A new one comes tomorrow.',
    modePractice: 'Practice', modePracticeHint: 'Endless colors. Chain colors scoring 85 or more into a streak.',
    startOver: 'Tap again to start over',
    resumeTitle: '⏯ A mix is half done', resume: 'Continue', delete: 'Delete',
    target: 'Target', yours: 'Your mix', boardLabel: 'The bowl with the paint',
    subDaily: 'Color {n} of 3 · one mix only', subPracticeStart: 'Color {n} · score 85 or more to start a streak', subPracticeKeep: 'Color {n} · score 85 or more to keep your streak of {s}', subRetry: 'Retry · it does not count for the streak',
    paintAria: '{paint}: hold to pour, tap for one drop', drop1: '1 drop', dropN: '{n} drops',
    mix: 'Mix', bin: 'Empty the bowl', full: 'Bowl full!', fullHint: 'Mix it or empty it',
    spot: 'Spot on!', spotHint: 'The same to the eye', streakToast: 'Streak of {n}!', streakToastHint: 'Keep it up',
    mixedAs: 'Your mix is', identical: 'The same to the eye', compassAria: 'Color compass: your mix against the target', lightness: 'Lightness',
    running: '{run} of 300 so far', left1: '1 color left', leftN: '{n} colors left', next: 'Next color',
    dailyTitle: 'Daily color #{n}', days1: '🔥 1 day in a row', daysN: '🔥 {n} days in a row', practiceBtn: '🎨 Practice',
    byColor: 'Color by color', recipeRow: 'Recipe', yourRow: 'Your mix', recipeOf: '{paint} {t}% · you {y}%',
    streakN: '🔥 Streak of {n}: {n} colors in a row with 85 or more', streak1: '🔥 Streak of 1: your first color with 85 or more', streakBest: '🔥 Streak of {n}: your best!', streakLost: 'Your streak of {n} ended: this color scored under 85', streakStart: 'Score 85 or more to start a streak of colors in a row', retryLine: 'Retry: it does not count for the streak',
    changeMode: 'Change mode', pictureAlt: 'Your colors, each target over your mix',
    another: 'Another color', retry: 'Retry', recipeFold: 'See the recipe (no retry after)', rankHint: 'Played in the daily color', streakChip: 'Streak', daysChip1: '1 day', daysChipN: '{n} days',
    streakWhat: 'Your streak counts colors in a row scoring 85 or more on the first try. You have {n}; your best is {b}.', daysWhat: 'It counts the days in a row you play the daily color. You have {n}; your best is {b}.',
  },
  como: [
    '🎯 Match the target color by mixing paint in the bowl.',
    '👆 Hold a paint to pour it; a tap adds one drop. Then tap Mix.',
    '🏅 Each mix scores 1 to 100. The daily color is three colors; in Practice, each color in a row with 85 or more grows your streak.',
  ],
  paints: ['Red', 'Yellow', 'Blue', 'White', 'Black'],
  tiers: ['Keep trying', 'Getting there', 'Close', 'Very good!', 'Excellent!', 'Spot on!'],
  tags: {
    light: ['A bit light', 'Light', 'Too light'], dark: ['A bit dark', 'Dark', 'Too dark'],
    vivid: ['A bit loud', 'Too loud'], dull: ['A bit dull', 'Dull'],
    lean: 'Leans {c}', leans: { red: 'red', yellow: 'yellow', green: 'green', blue: 'blue', violet: 'violet' },
  },
  hints: {
    perfect: 'Perfect: nothing to fix.', hair: 'A hair off: the difference barely shows.',
    close: 'Very close. What is left is fine: check the compass.', compass: 'Check the compass: the arrow shows which way to move the color.',
    add: 'It needed <b>{mag} {paint}</b>', addMag: ['a touch more', 'a little more', 'quite a bit more', 'a lot more'],
    excess: 'You overdid the <b>{paint}</b> <b>{mag}</b>', excessMag: ['', 'a little', 'quite a bit', 'a lot'],
  },
  // Adjective then noun, no gender
  names: {
    order: 'adj-noun',
    nouns: {
      red: [['Raspberry'], ['Ruby'], ['Cherry'], ['Garnet']],
      pink: [['Bubblegum'], ['Flamingo'], ['Rose'], ['Marshmallow']],
      orange: [['Tangerine'], ['Pumpkin'], ['Amber'], ['Papaya']],
      peach: [['Peach'], ['Salmon'], ['Coral'], ['Melon']],
      yellow: [['Lemon'], ['Mustard'], ['Corn'], ['Honey']],
      lime: [['Pistachio'], ['Lime'], ['Kiwi'], ['Sprout']],
      green: [['Moss'], ['Jade'], ['Basil'], ['Fern']],
      teal: [['Lagoon'], ['Mint'], ['Turquoise'], ['Eucalyptus']],
      blue: [['Ocean'], ['Sky'], ['Ink'], ['Glacier']],
      violet: [['Lavender'], ['Eggplant'], ['Plum'], ['Amethyst']],
      brown: [['Cinnamon'], ['Cocoa'], ['Terracotta'], ['Coffee']],
      grey: [['Ash'], ['Graphite'], ['Fog'], ['Slate']],
    },
    adj: {
      light: [['Pale'], ['Cloud'], ['Soft'], ['Milky']],
      vivid: [['Electric'], ['Bold'], ['Neon'], ['Wild']],
      muted: [['Smoky'], ['Faded'], ['Stone'], ['Dusty']],
      dark: [['Night'], ['Deep'], ['Burnt'], ['Midnight']],
      mid: [['Summer'], ['Toasted'], ['Sweet'], ['Carnival']],
    },
  },
};

const PT = {
  ui: {
    docTitle: 'Matiz 🎨 · Jogos de Salão', gameChip: '🎨 Matiz', menu: '‹ Laboratório',
    title: 'Matiz', lead: 'Misture tinta de verdade até acertar a cor.',
    creditBefore: 'Inspirado em ', creditAfter: ', de Spencer Hollister e Alison Steinmetz.',
    howTitle: '🎨 Como se joga',
    modeDaily: 'Cor do dia', modeDailyHint: 'Três cores iguais para todos, uma mistura para cada',
    modeDailyDone: 'Ver a de hoje', modeDailyDoneHint: 'Você fez {s} de 300. Amanhã tem outra.',
    modePractice: 'Prática', modePracticeHint: 'Cores sem fim. Encadeie cores com 85 ou mais numa sequência.',
    startOver: 'Toque de novo para recomeçar',
    resumeTitle: '⏯ Há uma mistura pela metade', resume: 'Continuar', delete: 'Apagar',
    target: 'Alvo', yours: 'Sua mistura', boardLabel: 'A tigela com a tinta',
    subDaily: 'Cor {n} de 3 · uma mistura só', subPracticeStart: 'Cor {n} · tire 85 ou mais para começar uma sequência', subPracticeKeep: 'Cor {n} · tire 85 ou mais para manter sua sequência de {s}', subRetry: 'Nova tentativa · não conta para a sequência',
    paintAria: '{paint}: segure para despejar, toque para uma gota', drop1: '1 gota', dropN: '{n} gotas',
    mix: 'Misturar', bin: 'Esvaziar a tigela', full: 'Tigela cheia!', fullHint: 'Misture ou esvazie',
    spot: 'Na mosca!', spotHint: 'Idêntica a olho nu', streakToast: 'Sequência de {n}!', streakToastHint: 'Continue assim',
    mixedAs: 'Sua mistura ficou', identical: 'Idêntica a olho nu', compassAria: 'Bússola da cor: sua mistura diante do alvo', lightness: 'Claridade',
    running: 'Você tem {run} de 300', left1: 'Falta 1 cor', leftN: 'Faltam {n} cores', next: 'Próxima cor',
    dailyTitle: 'Cor do dia #{n}', days1: '🔥 1 dia seguido', daysN: '🔥 {n} dias seguidos', practiceBtn: '🎨 Praticar',
    byColor: 'Cor por cor', recipeRow: 'Receita', yourRow: 'Sua mistura', recipeOf: '{paint} {t}% · você {y}%',
    streakN: '🔥 Sequência de {n}: {n} cores seguidas com 85 ou mais', streak1: '🔥 Sequência de 1: sua primeira cor com 85 ou mais', streakBest: '🔥 Sequência de {n}: sua melhor!', streakLost: 'Sua sequência de {n} acabou: esta cor ficou abaixo de 85', streakStart: 'Com 85 ou mais você começa uma sequência de cores seguidas', retryLine: 'Nova tentativa: não conta para a sequência',
    changeMode: 'Mudar modo', pictureAlt: 'Suas cores, cada alvo sobre sua mistura',
    another: 'Outra cor', retry: 'Tentar de novo', recipeFold: 'Ver a receita (sem nova tentativa depois)', rankHint: 'Joga-se na cor do dia', streakChip: 'Sequência', daysChip1: '1 dia', daysChipN: '{n} dias',
    streakWhat: 'Sua sequência conta as cores seguidas com 85 ou mais na primeira tentativa. Você tem {n}; sua melhor é {b}.', daysWhat: 'Conta os dias seguidos em que você joga a cor do dia. Você tem {n}; sua melhor é {b}.',
  },
  como: [
    '🎯 Acerte a cor do alvo misturando tintas na tigela.',
    '👆 Segure uma tinta para despejar; um toque solta uma gota. Depois toque em Misturar.',
    '🏅 Cada mistura vale de 1 a 100. A cor do dia são três cores; no modo Prática, cada cor seguida com 85 ou mais aumenta sua sequência.',
  ],
  paints: ['Vermelho', 'Amarelo', 'Azul', 'Branco', 'Preto'],
  tiers: ['Continue tentando', 'Vai bem', 'Perto', 'Muito bem!', 'Excelente!', 'Na mosca!'],
  tags: {
    light: ['Um pouco clara', 'Clara', 'Muito clara'], dark: ['Um pouco escura', 'Escura', 'Muito escura'],
    vivid: ['Um pouco berrante', 'Muito berrante'], dull: ['Um pouco apagada', 'Apagada'],
    lean: 'Puxa para o {c}', leans: { red: 'vermelho', yellow: 'amarelo', green: 'verde', blue: 'azul', violet: 'violeta' },
  },
  hints: {
    perfect: 'Perfeita: não há nada a corrigir.', hair: 'Por um fio: a diferença quase não se vê.',
    close: 'Muito perto. O que falta é fino: olhe a bússola.', compass: 'Olhe a bússola: a seta mostra para onde mover a cor.',
    add: 'Faltou <b>{mag} {paint}</b>', addMag: ['um toque de', 'um pouco de', 'bastante', 'muito'],
    excess: 'Você exagerou <b>{mag}</b> no <b>{paint}</b>', excessMag: ['', 'um pouco', 'bastante', 'muito'],
  },
  names: {
    order: 'noun-adj',
    nouns: {
      red: [['Framboesa', 'f'], ['Rubi', 'm'], ['Cereja', 'f'], ['Granada', 'f']],
      pink: [['Chiclete', 'm'], ['Flamingo', 'm'], ['Rosa', 'f'], ['Marshmallow', 'm']],
      orange: [['Tangerina', 'f'], ['Abóbora', 'f'], ['Âmbar', 'm'], ['Mamão', 'm']],
      peach: [['Pêssego', 'm'], ['Salmão', 'm'], ['Coral', 'm'], ['Melão', 'm']],
      yellow: [['Limão', 'm'], ['Mostarda', 'f'], ['Milho', 'm'], ['Mel', 'm']],
      lime: [['Pistache', 'm'], ['Lima', 'f'], ['Kiwi', 'm'], ['Broto', 'm']],
      green: [['Musgo', 'm'], ['Jade', 'm'], ['Manjericão', 'm'], ['Samambaia', 'f']],
      teal: [['Lagoa', 'f'], ['Menta', 'f'], ['Turquesa', 'f'], ['Eucalipto', 'm']],
      blue: [['Oceano', 'm'], ['Céu', 'm'], ['Tinta', 'f'], ['Geleira', 'f']],
      violet: [['Lavanda', 'f'], ['Berinjela', 'f'], ['Ameixa', 'f'], ['Ametista', 'f']],
      brown: [['Canela', 'f'], ['Cacau', 'm'], ['Terracota', 'f'], ['Café', 'm']],
      grey: [['Cinza', 'f'], ['Grafite', 'm'], ['Névoa', 'f'], ['Ardósia', 'f']],
    },
    adj: {
      light: [['pálido', 'pálida'], ['de nuvem', 'de nuvem'], ['suave', 'suave'], ['leitoso', 'leitosa']],
      vivid: [['elétrico', 'elétrica'], ['intenso', 'intensa'], ['neon', 'neon'], ['selvagem', 'selvagem']],
      muted: [['esfumado', 'esfumada'], ['gasto', 'gasta'], ['de pedra', 'de pedra'], ['empoeirado', 'empoeirada']],
      dark: [['noturno', 'noturna'], ['profundo', 'profunda'], ['queimado', 'queimada'], ['da meia-noite', 'da meia-noite']],
      mid: [['de verão', 'de verão'], ['tostado', 'tostada'], ['doce', 'doce'], ['de feira', 'de feira']],
    },
  },
};

export const LOCALES = { es: ES, en: EN, pt: PT };
const pickL = lang => LOCALES[lang] || ES;

/** A colour's name in `lang` from engine.js's `nameKey`: «Helecho de feria», «Carnival Fern», «Samambaia de feira». */
export function colorName(lang, k) {
  const N = pickL(lang).names, [noun, g] = N.nouns[k.fam][k.noun], forms = N.adj[k.tone][k.adj];
  const adj = g === 'f' ? forms[1] : forms[0];
  return N.order === 'adj-noun' ? `${adj} ${noun}` : `${noun} ${adj}`;
}
/** A tag of engine.js's `diagnose`, in words. */
export function tagText(lang, t) {
  const T = pickL(lang).tags;
  return t.k === 'lean' ? T.lean.replace('{c}', T.leans[t.lean]) : T[t.k][t.m];
}
/** engine.js's `hint` as a sentence, with the paint and the amount in bold. */
export function hintText(lang, h) {
  const L = pickL(lang), H = L.hints;
  if (h.kind === 'add') return H.add.replace('{mag}', H.addMag[h.mag]).replace('{paint}', L.paints[h.paint].toLowerCase());
  if (h.kind === 'excess') return H.excess.replace('{mag}', H.excessMag[h.mag]).replace('{paint}', L.paints[h.paint].toLowerCase());
  return H[h.kind];
}
