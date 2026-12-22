/**
 * Cups with a date, ready to create from a link: `/cup/?create=<id>` opens the create screen filled in with
 * the name, the first day, the length and the games, and the admin only adds a name and a PIN and taps Crear la copa.
 * Everything can still be changed there. Made for a campaign (its splash and its messages carry the link):
 * without the link nobody meets it. Once its first day has passed the link opens La Copa's entrance.
 *
 * Pure, for node (`presets.test.mjs`).
 */
export const PRESETS = {
  // Three days that close with the year. The games are three that most people who start finish, one
  // of each kind (geography, logic, skill), so someone who never played here is not left out on day 1
  'new-year': {
    start: '2026-12-29',
    days: 3,
    games: ['donde', 'tango', 'stick'],
    name: { es: 'Copa de Año Nuevo', en: "New Year's Cup", pt: 'Copa de Ano Novo' },
    note: {
      es: '🥂 Del 29 al 31 de diciembre, un juego por día. Ya está todo elegido: baja, pon tus datos, crea la copa y manda el link a tu grupo.',
      en: '🥂 December 29 to 31, one game a day. Everything is set: scroll down, fill in your details, create the cup and send the link to your group.',
      pt: '🥂 De 29 a 31 de dezembro, um jogo por dia. Já está tudo escolhido: role para baixo, preencha seus dados, crie a copa e mande o link para o seu grupo.',
    },
  },
};

/** The preset `id` while it can still start on its day (`today`, 'YYYY-MM-DD' where the player is); null otherwise. */
export function presetOf(id, today, presets = PRESETS) {
  const p = id && Object.hasOwn(presets, id) ? presets[id] : null;
  return p && today <= p.start ? p : null;
}
