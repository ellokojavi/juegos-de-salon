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
  // tap to understand and one to think (the owner put Aletazo first on creating the open cup), so someone who never played here is not left out on day 1
  'new-year': {
    start: '2026-12-29',
    days: 3,
    games: ['aletazo', 'tango', 'stick'],
    name: { es: 'Copa de Año Nuevo', en: "New Year's Cup", pt: 'Copa de Ano Novo' },
    note: {
      es: '🥂 Del 29 al 31 de diciembre, un juego por día. Ya está todo elegido: baja, pon tus datos, crea la copa y manda el link a tu grupo.',
      en: '🥂 December 29 to 31, one game a day. Everything is set: scroll down, fill in your details, create the cup and send the link to your group.',
      pt: '🥂 De 29 a 31 de dezembro, um jogo por dia. Já está tudo escolhido: role para baixo, preencha seus dados, crie a copa e mande o link para o seu grupo.',
    },
  },
  // The same three days, one cup for everyone (the owner, 2026-12-22): whoever wants joins at /cup/?new-year. The
  // owner creates it once from `?create=new-year-open`, and that makes them its admin
  'new-year-open': {
    open: true,
    alias: 'new-year',
    tz: 'America/Santiago',   // it closes at Chile's midnight, wherever its admin is
    aud: 'global',
    start: '2026-12-29',
    days: 3,
    games: ['aletazo', 'tango', 'stick'],
    name: { es: 'Copa abierta de Año Nuevo', en: "Open New Year's Cup", pt: 'Copa aberta de Ano Novo' },
    note: {
      es: '🥂 La copa abierta, del 29 al 31 de diciembre: entra quien quiera por juegosdesalon.cl/cup/?new-year. Quien la crea queda como administrador.',
      en: '🥂 The open cup, December 29 to 31: anyone can join at juegosdesalon.cl/cup/?new-year. Whoever creates it becomes its admin.',
      pt: '🥂 A copa aberta, de 29 a 31 de dezembro: entra quem quiser por juegosdesalon.cl/cup/?new-year. Quem cria fica como administrador.',
    },
  },
};

/** The preset `id` while it can still start on its day (`today`, 'YYYY-MM-DD' where the player is); null otherwise. */
export function presetOf(id, today, presets = PRESETS) {
  const p = id && Object.hasOwn(presets, id) ? presets[id] : null;
  return p && today <= p.start ? p : null;
}

/**
 * Is this an open cup: one for people who do not know each other, not a group's? Told by its link and its first
 * day together, so a later cup that takes the same link is an ordinary one. An open cup takes OPEN_MAX players,
 * hands out OPEN_POINTS, has no comments between players and names no last place (docs/games/cup.md).
 */
export const openCup = meta => !!meta?.alias && Object.values(PRESETS).some(p => p.open && p.alias === meta.alias && p.start === meta.start);
export const OPEN_MAX = 60;
/** The day's points in an open cup: with 10-8-6…1, everyone from the 8th down would tie. 50, 45, 41, 38, 36, then one less a place, to 1. */
export const OPEN_POINTS = [50, 45, 41, 38, ...Array.from({ length: 36 }, (_, i) => 36 - i)];
