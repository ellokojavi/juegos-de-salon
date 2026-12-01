# Guía de usabilidad

La guía que aplica el agente de usabilidad (D-132) en cada revisión. Reúne lo que el dueño ya
decidió. **Crece con cada dilema resuelto**: la respuesta del dueño se anota aquí con su número de
issue, para no volver a preguntarla.

Cada regla tiene un ID (U-n) para citarla en los PR y en los issues. Los IDs van por bloques
(1–18 textos, pantallas y botones; 20–23 interacciones; 30–35 compartir y marketing; la U-36,
la portada al día, va con los textos, and U-39, the start button above the fold, with the screens, and U-40, promotional material looks like the app, with marketing, and U-41, visual proposals as images, with the owner's answers): U-9 y U-19 nunca se usaron, y no se renumera.

**Checked or judged (D-520):** each rule is marked 🤖 when a program checks it and fails loudly, 👁
when it needs judgment, and 🤖👁 when a program checks the measurable part and the agent judges the
rest. The checks:
- `node tools/agents/usability-lint.mjs` (run by `tests` through `usability-lint.test.mjs`) over the
  player's texts in es/en/pt: U-2 emoji mid-sentence, U-4 article before a proper name, U-5 the
  glossary's banned synonyms (`docs/usability-glossary.json`, which also holds the no-minigames
  rule), U-6 a "1" before a plural or a plural in a singular slot, U-17 button labels over the
  320 px budget, U-18 steps and length of the lab and menu games (La Copa's: `juegos.test.mjs`).
  An exception goes in `docs/usability-allowlist.json` with its reason; none is silent.
- Every screenshot of the e2e scripts (`b.shot()`): U-11 the board's spacing and U-12 no two
  buttons on top of each other (`tools/e2e/spacing-common.mjs`); `revisarPantalla`/`checkScreen` and
  `languages-common.mjs` U-10; `landing-fold.mjs` U-39; `covers.mjs check` U-36; `marketing.mjs check` U-34.

The usability agent runs the lint first, never re-reports what it covers, and spends its review on 👁.

## Textos

- 👁 **U-1 · Frases completas y explícitas.** Sin comas que fragmentan ni abreviaciones de la jerga de
  la app. Los modos y pantallas se nombran completos. Más largo pero inequívoco vale más que breve.
  En los botones no: ver U-17.
- 🤖 **U-2 · Emojis al inicio de línea o en botones y títulos**, no en medio de una frase.
- 👁 **U-3 · Los textos nuevos salen con la mejor propuesta** y se anotan en el PR para que el dueño
  los vea; si algo no le gusta, lo corrige después (D-213, como "Dilemas sin backlog"). Corregir
  ortografía, gramática o concordancia no es un texto nuevo. La excepción es lo que una copa está
  jugando hoy: eso no cambia, ni siquiera el texto (U-21).
- 🤖 **U-4 · Nombres propios sin artículo:** "La Copa: Valdenenas", nunca "la Valdenenas".
- 🤖👁 **U-5 · Un mismo concepto, una misma palabra** en toda la app (día de gracia, inscripción,
  jugadores, link, PIN, administrador, el celular, tachar, vidas, sorbos, "cada intento después
  del primero", cantidades en cifras; D-177).
- 🤖👁 **U-6 · El plural y el singular concuerdan con el número** ("1 jugador inscrito", "2 pistas").
- 👁 **U-7 · Los juegos por significado, no por juegos de palabras** (D-128): en Conexiones, lo que
  las cosas son; nada de "___ roja" o "esconden un animal".
- 👁 **U-8 · Cada regla, una vez por pantalla** (D-177): si ya la dice un botón, la pantalla de justo
  antes o una ayuda bajo el tablero, sale del texto de arriba. Sin frases que solo tranquilizan
  ("hay una sola solución") ni que describen lo que ya se ve. Corto no es telegrama (U-1).
- 🤖👁 **U-18 · Instrucciones concisas** (D-184). Al escribir "Cómo se juega" y "Puntaje" de un
  juego:
  - **La meta primero, en una frase con verbo:** qué hace el jugador ("Arrastra los nudos hasta
    que ningún hilo se cruce"), no qué hay en pantalla ("Hay nudos unidos por hilos").
  - **A lo más 3 puntos**, cada uno una sola idea en una o dos frases cortas. Solo lo que cambia
    cómo se juega: la meta, la regla que no es obvia y el límite (tiempo, intentos, niveles).
  - **Lo que el dibujo de ejemplo ya muestra no se escribe**, ni en el texto ni en su pie: si el
    dibujo pinta en rojo lo que se cruza, el texto no dice "se ven en rojo".
  - **Los colores, los gestos finos y los mensajes de la pantalla no se anuncian:** se descubren
    jugando, y ya los dice la ayuda bajo el tablero.
  - **El puntaje en una frase**, sin topes que salen solos de la regla ("10 niveles, 10 puntos
    cada uno" ya dice que son 100).
  - **Tope que vigila una prueba** (`public/cup/games/juegos.test.mjs`), en los tres idiomas: a
    lo más 3 puntos y 280 caracteres para "Cómo se juega", y 170 para el puntaje. Además frena un
    primer punto que describe la pantalla ("Hay…", "There is…", "Há…", "Es gibt…"). Es un techo, no una meta: la mitad de los juegos queda bajo 210.
  - **One block explains the game** (the owner's call, #887): the cover has "Cómo se juega" and
    no separate ❓ FAQ beside it; a FAQ on a game page is overkill. Search engines get the same text
    as a one-question FAQPage (`tools/release/og.mjs`), never a second block for players. Who plays,
    how and what it costs go inside it, as its first line (`how-to-play-facts.js`, for everyone since 2026-10-28), not
    as questions (D-488).
- 🤖👁 **U-36 · La portada al día:** si un PR cambia las reglas, los controles, el puntaje, los modos o
  los tiempos de un juego, el mismo PR relee y corrige lo que el jugador lee antes de jugar: el lema,
  los pasos de «Cómo se juega» (U-18) y su tarjeta en el laboratorio o el menú. Pasó con Pintaminas:
  sumó un modo de dos colores, la ayuda y rendirse, y su portada siguió diciendo lo del primer día.
  `node tools/agents/covers.mjs check` muestra, por cada juego que toca el PR, su portada, y avisa
  ⚠️ si el juego cambió y su portada no.

## Pantallas y botones

- 🤖 **U-10 · Botones de 44 px o más** y sin scroll horizontal (C-8). Lo verifica `revisarPantalla`.
- 🤖 **U-11 · Botones con aire:** separados de lo que tienen arriba y centrados en su caja cuando van
  solos. Entre un tablero (o lo que resume la partida) y sus botones, el aire común de C-8
  (`data-tablero`, D-309), que miden las pruebas. El botón que cierra un tablero va debajo de lo
  que resume, no encima (La Gran Final).
- 🤖👁 **U-12 · Nada se encima:** nombres largos parten línea; etiquetas de empatados se apilan.
- 👁 **U-13 · Lo que se muestra es lo que se juega:** el laboratorio tiene la misma UX que producción.
- 👁 **U-14 · Cada cosa en su momento de la copa** (D-116): la invitación mientras se pueda
  entrar (en Administrar, D-176), la tabla parcial mientras se juega, el resumen al terminar,
  "sacar" nunca con la copa terminada.
- 🤖👁 **U-15 · Las acciones que no se deshacen piden confirmación** (rendirse, eliminar la copa,
  cerrar la inscripción, mover el inicio). Eliminar pide escribir el nombre.
  In a game, a button that asks for a second tap (Clear all, Give up, a paid hint) goes through
  `createConfirm` (`public/assets/js/confirm-tap.js`): the first tap arms it, a second within 3 s acts,
  and it lapses on its own. No game writes that state machine by hand (`confirm-tap.test.mjs`, R-6).

- 👁 **U-16 · Las reglas están a mano sin estorbar:** plegadas debajo del tablero en cada juego
  (D-133), con las mismas palabras de los botones.
- 🤖 **U-39 · The start button is seen without scrolling** (D-344, #464). On every game's landing
  page the main action —Empezar, or the first mode of the picker— shows whole in the first screen
  of a small phone (320×568) and a common one (375×667), in the three languages. The order is
  cover, title, language, the button, and then «Cómo se juega», always a `<details>` collapsed by default (the owner's rule, 2026-10-28), and the rest; a cover that does not
  fit shrinks on a short screen. `node tools/e2e/landing-fold.mjs` checks it on every PR over the
  `intro` path of each game in `tools/e2e/paths.mjs`: a new game is checked as soon as it has one.
  The same holds wherever a game is entered: from Uno al día (its `?today` link, every game in
  `JUEGOS_DIA`) and from inside a cup (the day's cover, before «Empezar»), which the script checks too.
- 🤖👁 **U-17 · El botón dice la acción, nada más:** verbo y objeto, en una sola línea a 320 px (unos
  18 caracteres). Lo que haya que explicar va en el texto de arriba. Si dos botones se parecen,
  se distinguen en la palabra principal y no con una cola ("Jugar de nuevo" / "Repetir esta
  partida", no "Jugar otra vez con otro contenido"). Lo secundario o técnico va en botón chico.
  Si un botón igual parte línea, el texto va centrado.

## Interacciones

- 👁 **U-20 · El reloj corre solo mientras se juega:** parte con la pantalla de juego a la vista (después
  de la cuenta regresiva y de la entrada del juego, si la tiene), se pausa con la pantalla oculta y se
  detiene al terminar el tablero (D-105, D-130, D-258). Inside a cup it does not show while playing, only at the end; a game's own ⏳ countdown does (D-379), and so does the ⏱ elapsed time of a game whose speed scores and that has no countdown (Loteo, Reinas; D-384).
- 👁 **U-21 · Nada cambia a mitad de un día:** contenido, grilla o reglas nuevas entran para los días
  que todavía no empiezan (D-128).
- 👁 **U-22 · Un reintento nunca traba:** si algo llegó aunque el celular mostró error, el segundo
  intento sigue normal (D-123).
- 👁 **U-23 · Lo que se escribe no se pierde** con una actualización de la pantalla (campos enfocados,
  reportes guardados).
- 👁 **U-37 · Waiting on the network shows, and a room that doesn't open has a way out** (D-319):
  while creating or joining a room the button says what it is doing ("Abriendo sala…") and the old
  error goes away; if the room can't be reached, a "📱 Jugar en un celular" button goes under the
  message. The create/join button is the retry; no reload link. The rematch button follows the
  same rule: the room text under it and the button back as the retry, without the one-phone button,
  since "Cambiar modo" is already next to it (D-322).
- 👁 **U-38 · The inbox sits at the end of the experience and never interrupts** (D-341): "💬
  Sugerencias y comentarios" is a quiet underlined link, the last thing on a result screen, after
  the result and after the main buttons (play again, share) and the rankings. Tapping it unfolds the
  form in place; it is never a popup, never shown during a game, and it never pushes the main
  buttons down. It shows at most once a day per device, not in a device's first 2 games, and rests
  14 days after the player sends something. The home footer has it always, opening the overlay.
  One quiet link per ending: "☕ Buy me a coffee" (D-448, for every player since it left the lab) follows the same manners —after
  everything, never a popup on its own, its own rule on the device— and never shows on an ending that
  already has the inbox link; in the home footer it sits beside the inbox: with two or more options
  the footer shows them as a quiet two-column grid of outlined, unfilled buttons under a thin rule
  with a 🎲 (an odd last one spans the row), so they read as the site's corner and not as more game
  cards; a single option stays the plain link. The footer wears the "violet sunset", chosen by the
  owner from the twelve variants in `/labs/footer/`: the page ends in a purple-to-pink glow, the rotating phrase in white, and the grid's options become
  frosted buttons with no rule, each with its emoji in a color circle above the label. Only a tap on it opens its
  card, a sheet from the bottom like the share sheet that "Ahora no" or a tap outside closes (D-449).
  The same footer closes the screens
  outside a game, from one component (`public/assets/js/site-footer.js`, its CSS in `base.css`, shared with
  the home page): Rankings and Uno al día with the funny phrase, each game's cover (the one-player games' too, on their own page) and La Copa's entrance
  without it. Never while playing and never on a result screen, which keeps its one quiet link (the owner's call).
  A screen's own links become tiles of that footer (`options`): in the lab (flag `cup-footer`) La Copa's
  board ends with it, its report and leave-the-cup links as tiles and no general inbox (`inbox: false`),
  since the board brings its own report.
  While the inbox overlay is open the page behind it stays put, as under the share and support sheets: only the card scrolls, and
  closing it returns to the same place (`fijarFondo` in `buzon-form.js`).

## Compartir

- 👁 **U-30 · Formato de los mensajes:** cabecera `{emoji} *{título}* · {contexto}` (en la copa,
  "La Copa: {nombre}"), una idea por línea con su emoji al inicio, y el link solo en la última
  línea ("🔗 …"). Vale para todo lo que se comparte, también las salas (D-165). 🤖 Each text is built by its
  template in `share-templates.js`, checked by `share-templates.test.mjs` (D-620, docs/SHARING.md).
- 👁 **U-33 · La imagen dice lo mismo que el texto:** arriba la misma cabecera (título y contexto),
  abajo el mismo link. Un resultado o una tabla se comparten siempre con imagen y texto juntos,
  desde cualquier botón; una invitación, solo con texto (la imagen la pone la tarjeta del link).
  La app, desde la portada ("Invitar a jugar"), va con esa tarjeta como imagen, la de su idioma
  (D-226); el video de la portada (the Short of the tab on show, D-410), solo con texto: la vista previa la arma
  el chat con la miniatura de YouTube (D-253).
- 👁 **U-31 · Completo:** el resultado dice copa, día, juego, jugador y puntaje; la tabla dice quién
  falta y marca "(-1J)" a quien lleva menos juegos. Excepción: el resultado de Uno al día no
  nombra el juego de hoy (#215).
- 👁 **U-32 · Sin spoilers:** lo que se comparte no revela respuestas ni los juegos que vienen.
- 👁 **U-35 · La app se presenta entera:** el mensaje de compartir la app nombra todo lo principal
  (`LO_PRINCIPAL` en `compartir.js`: La Copa, Uno al día, jugar en grupo, jugar solo, rankings, sin
  cuenta, la app instalable con sus avisos y los tres idiomas), una línea cada cosa y en los tres idiomas; el del video y la bajada de la tarjeta del
  link no dicen menos de lo que hay. Lo que entra a la app como algo principal se suma ahí en el mismo
  PR, y el agente de documentación lo revisa en cada ronda y en cada PR (D-271, D-272).

## Marketing

- 🤖👁 **U-34 · El marketing muestra la app de hoy:** cada asset de `marketing/` (el video y lo que
  venga) y las tarjetas sociales enseñan los juegos que hay, con sus nombres, emojis, textos y
  pantallas actuales. Un juego nuevo que no sale, uno que ya no está, un nombre o un texto viejo o
  una pantalla que cambió se anotan como pendiente del asset (`node tools/agents/marketing.mjs record`).
  Rehacerlo lo decide el dueño: el revisor anota, no rehace. Un asset que muestra a propósito
  solo algunos juegos (`"seleccion": true` en `marketing/log.json`; el video desde la v6, que
  el dueño pidió corto y con pocos juegos) no queda atrás porque falte uno nuevo, pero sí si sale
  uno que ya no está o una pantalla que cambió. Un juego que sale a propósito sin estar en la
  portada, porque todavía está en el laboratorio (`"laboratorio": ["caso"]`; el teaser de El caso),
  tampoco cuenta como "uno que ya no está".
- 👁 **U-40 · Promotional material looks like the app (D-380):** every promotional item uses the
  app's colors, fonts (Bangers for titles and game names, Nunito for text; see `--font-display`
  and `--font-body` in `public/assets/css/base.css`), emojis and look. A missing font is
  downloaded, never swapped for a look-alike.

## Resuelto con el dueño

Las respuestas a dilemas (issues con la etiqueta `usability`) se anotan aquí:

- **Loteo: four buttons in two rows of two** (#441, option A; the owner's Yes in #607): ↩️ Deshacer ·
  🧹 Borrar todo on top, 💡 Ayuda · 🏳️ Rendirse below, all the same size, instead of the row of three with
  the hint apart: no label wraps at 320 px in any language (U-17), and Rendirse sits farthest from Deshacer.
- **No clock at the top while playing** (#442, D-379; the owner replaced the recommended option A): none of La Copa's
  games shows the ⏱ that counted up, in the cup or in practice; the time shows at the end, and each game's own ⏳ stays.
  Corrected by D-384 (a player's request, #563): a game whose speed scores and that has no ⏳ of its own (Loteo,
  Reinas) shows the ⏱ elapsed time, because the player cannot pace a score they cannot see.
- **New games on top of the home page** (#443, D-335): while a game carries its "New" label it goes
  right after La Copa; when the label goes, back to its place by popularity.
- **Rutas en un celular chico** (#360, opción B): sin el título mientras se juega (la barra de arriba ya
  muestra 🚇), y Reiniciar y Rendirse en una fila: a 320×568 los dos se ven sin bajar.
- **Pintaminas: la 💡 Ayuda pide confirmar** (#351, opción A): como en El caso, el primer toque arma el
  botón («Toca de nuevo para usar la ayuda (−10)») y el segundo la cobra; una ayuda pagada se vuelve a
  ver gratis mientras su casilla siga sin pintar.
- **Pintaminas difícil: trama en el segundo color** (#349, opción A): rayas finas en las casillas del
  segundo color y en su pincel, solo durante la partida, para quien no distingue bien los colores.
- **El caso: las pistas usadas se tachan solas** (#302, opción A, D-282; reporte 🐞 #320): una pista
  se tacha sola cuando ya están marcados todos los que abarca, y se ve igual que una tachada a mano.
  El ✓ sigue para tachar antes y para destachar. No se tacha la que "ya no aporta" según el motor:
  sería una ayuda gratis.
- **El caso, comparaciones en dos colores** (#282, D-259): en "Hay más criminales A que B", A se
  ilumina en amarillo y B en rosado, en la grilla y en la frase; quien está en los dos lleva los dos.
  Desde D-264, en la grilla se iluminan solo las personas que cada grupo nombra por su nombre
  ("junto a Omar": Omar, en el color de su grupo; "en la columna A": nadie); la frase sigue igual.
- **El caso (laboratorio, D-256):** tocar a alguien ya marcado muestra su pista bajo la grilla
  (#271); "número par de criminales" no sale cuando son cero, porque ahí ya está "No hay
  criminales" (#272); el link del caso del día lleva su fecha (`?day=`), así un amigo que lo abre al
  día siguiente juega el mismo (#273). Las tres con la recomendación del agente, en el PR #270.
- **Reinas sin bordes gruesos entre zonas** (D-134): decisión del dueño, sabiendo lo de C-8. No
  marcarlo.
- **Textos del dibujo de Reinas:** "Así: una reina por fila, por columna y por color." y "Así no:
  se tocan." (aprobados por el dueño).
- **Leyenda de "(-1J)"** (#54, D-141): "(-1J), (-2J)… = uno, dos o más juegos por jugar", en la
  imagen de la tabla y en el tablero (aprobada por el dueño).
- **El número de día del título de la tabla** (#67, D-147): es el último día que la tabla muestra,
  no el de hoy. Quien todavía no juega hoy comparte "· día 4" con "⏳ ¡Día 5 en curso!" debajo.
- **"Ver todos" en la portada** (#71, D-149): con un solo filtro posible, el enlace bajo las fichas
  dice "Ver todos" (EN "Show all", PT "Ver todos") y no "Quitar filtros". El aviso de lista vacía
  se borró: solo se ofrecen tipos con algún juego.
- **Sin empates fuera de una copa** (#72): en el juego suelto, la práctica y la sesión de
  prueba, el puntaje no dice "Si empatas…" y el resultado dice solo "Tu tiempo fue 0:42.". El
  desempate vive aparte (`desempate` en `JUEGOS_COPA`) y solo se suma dentro de una copa.
- **¿Dónde queda? se juega en un globo** (D-156, reemplaza la decisión de #85): cada ciudad parte
  con el globo entero a la vista, mirando al Atlántico; arrastrar lo gira sin fin. Los botones + y
  − van abajo a la derecha. La portada es el globo girando solo.
- **Pista de girar el globo** (#88, opción B): en la primera ciudad de cada partida, "↔ Arrastra
  para girar" arriba al centro, sobre el Ártico (abajo chocaba con + y − en 320 px); se va con el primer arrastre y no vuelve.
- **Los niveles de las ciudades chilenas quedan como están** (#90, opción B): Los Ángeles, Pucón y
  Puerto Natales siguen en nivel 3; de vez en cuando la difícil es una "amable". No marcarlo.
- **Juego al azar no se cancela** (#139, opción A): tirar el dado es un compromiso. Sin ✕ ni
  Escape; tocar durante la tirada abre el juego de inmediato y "atrás" vuelve al menú limpio (D-188).
- **Dilemas sin backlog** (2026-10-03): el dueño pide que los dilemas no se acumulen. Se resuelven
  con la opción recomendada y se arreglan apenas se pueda; él corrige después si algo no le gusta.
- **El emoji del juego encabeza el recordatorio** (#114, opción B): "⏳ Hoy toca Línea
  Relámpago."; la línea de gracia queda con 🕐 y el nombre sin emoji.
- **Bienvenida del admin sin repetir** (#102, opción A): con link propio, el paso 3 dice "Cuando
  estén todos, cierra la inscripción: tu link es fácil de adivinar y así no se suma nadie más."
- **Botones de Administrar con verbo** (#65, opción A): "📤 Invitar al grupo" (el mismo del
  tablero), "📤 Recordar el juego de hoy" y "📤 Compartir la tabla".
- **El empate en puntos se explica donde se ve** (#79, opción B): bajo el podio y en el resumen,
  solo si 1.° y 2.° empatan, "⚖️ Empate en 68 puntos: desempató quien ganó más días." (o "…quien
  quedó mejor en la final"); y el desempate en "Cómo funciona".
- **Tango marca el choque al tocar otra casilla** (#135, opción B): sin espera de 500 ms. Lo rojo
  es lo que se cobra; el último toque del tablero lleno se pinta sin sonar ni contar. Amended
  by D-337: once the player moves on, the red, its sound and the counter wait
  1.5 s (`ROJO_MS`); the trigger is still tapping another cell.
- **Sol dado más intenso** (#61, opción A): ámbar al 84 % con borde propio.
- **La etiqueta del chat no se toca** (#48, opción B): deja pasar los toques; solo la burbuja abre
  el chat.
- **Batalla Naval baja a ¡Zarpar!** (#47, opción B): al completar la flota, si ¡Zarpar! no se ve,
  la pantalla baja hasta él. Una sola vez, al soltar.
- ~~**El 🐞 del laboratorio alemán puede achicar el nombre del juego en la barra**~~ (#159): ya no
  aplica: el alemán salió del laboratorio (D-197) y ya no muestra 🐞. Vuelve a valer para el
  próximo idioma que entre al laboratorio (D-191).
- **Uno al día: compartir sin el juego de hoy** (#215, D-230): ni el texto ni la imagen del
  resultado nombran el juego que tocó ("📅 *Uno al día n.° 12*" y "87 puntos"), porque quien lo lee
  en el grupo casi siempre todavía no juega y el juego se descubre en el dado, como con el aviso.
  Es una excepción a U-31.
- **Uno al día: sin revancha en los juegos de grupo** (#226, D-230): jugados como Uno al día, El
  Ahorcado, Batalla Naval y Dudo no muestran su botón de revancha; la tarjeta ya ofrece 🎲 Jugar
  otro y Repetir el de hoy. Bajo el resultado de los solitarios queda solo el ranking de Uno al día.
  The card also carries the screen's exit (📅 Back to One a Day; the header's ‹ goes to the menu) and goes
  right under the hero in every game; the game adds no buttons of its own (C-19, D-343).
- **Uno al día: sin recordatorio con los avisos activos** (#230, D-230): con los avisos activos, `/today/`
  no muestra "⏰ Agregar recordatorio" ni su línea, que repetirían el aviso. Reemplazado el mismo día
  por el dueño: el recordatorio es el aviso diario, y el del calendario se sacó.
- **El video promocional suma Uno al día** (#235, D-230): la v6 lleva un plano de 📅 Uno al día (el
  botón, el dado y la tarjeta con la racha) y cierra con "agrégala a tu inicio" (D-232). Anotado en
  "Pendiente: versión 6" de `marketing/promo-video/README.md`; la v6 se empieza cuando el dueño la pida.
- **Entrar va antes de "Empezar"** (#186, D-249): en la antesala de cada juego suelto, la invitación
  a entrar con nombre y PIN va justo bajo "Empezar" y "Volver al menú", plegada en una fila con su botón
  "Entrar" a la vista, porque el ingreso se ofrece antes de jugar. Lo mismo bajo el puntaje y, en
  Uno al día, antes de los botones del resultado y de la racha en `/today/`.
- **La fama es verde y el toque amarillo** (#196, opción B): como en Wordle, en todos los Toque y
  Fama (las letras de Palabra, las pistas de Número y del juego de sala) y en la tarjeta de Palabra
  (🟩 fama, 🟨 toque, ⬛ no está), que así habla igual que la de Número (🟢, 🟡, ⚪).
- **La final muestra las rondas de cada uno** (#259, opción A): en la tabla del día de 🏁 La Gran
  Final, bajo el puntaje y el tiempo de cada jugador, su tarjeta de rondas (una por juego de la semana, D-418), para comparar
  ronda a ronda. Solo en la final: en los otros días las tarjetas de varias líneas alargarían
  mucho la tabla (opción B, por si se echa de menos). A 320 px la línea se corta entre ronda y ronda.
- **The final's texts outside a cup say five rounds** (D-418 review, option A, the owner on 2026-10-22):
  the lab's practice of 🏁 La Gran Final and its trial have no week, so they play the five fixed
  rounds and say so ("Son 5 rondas cortas seguidas…", `comoSuelta` and `puntajeSuelto` in the final's
  texts); inside a cup the final says one round of each game of the cup (not "of the week": a cup can last 3 days, D-437).
- **One line for the rounds played whole** (D-418 review, option A, the owner on 2026-10-22): the
  final's folded rules say once, above the list, that games without a short version are played whole
  with new content (`finalWholeNote`); in the list only the short rounds carry their explanation and
  the others just their name. It used to repeat the same sentence once per whole game.
- **Portada bajo 375 px: las acciones bajan a una segunda línea** (#250, opción A): entre 320 y 374
  px el idioma queda arriba a la izquierda y sonido, rankings y compartir bajan a la derecha. Se
  acepta la escalera antes que achicar los botones de idioma bajo 44 px (C-8) o volver atrás D-231.
- **Los avisos de La Copa, en el próximo video y no en la portada** (#210, opciones C y A): la
  versión 7 del video promocional muestra la notificación del día que se abre (anotado en
  `marketing/promo-video/README.md`, "Pendiente: versión 7"; still not filmed in v7 or v8, it is under "Pendiente: versión 9" now). La bajada de La Copa en la portada
  queda como está, hasta ver en el panel si la gente activa los avisos.
- **Reinas: ↩️ Deshacer** (#301, opción A, reporte 🐞 #319; D-283): a la izquierda de 🧹 Borrar
  todo, sin confirmación, quita el último gesto (un arrastre entero es uno) hasta el comienzo; el
  reloj sigue. 🏳️ Rendirse baja a su propia línea. Tango y Zip pueden sumarlo con
  `public/cup/games/deshacer.js` para los días que todavía no empiezan (U-21).
- **Rutas: el tablero no marca los bordes que calzan** (#359, opción A): ni las piezas ni los bordes
  se iluminan al calzar con su vecina; las líneas ya muestran dónde se cortan, y una pista por borde
  le haría daño a la dinámica del juego (invita a tantear). Solo al unirlas todas el tablero brilla.
- **Toque y Fama's two Cup days follow one pattern** (#830, option A): the number day is "Toque y Fama:
  Número" (Number, Número, Zahl), like "Toque y Fama: Palabra" and the home page's Número / Palabra
  toggle; the rules under the name say what to guess. Renamed on a day no cup was playing either game (U-21).
- 👁 **U-41 · Visual proposals come as images:** when the owner asks for visual treatments, mock them up
  on the real page (serve `public/`, change the DOM with Playwright using the page's own CSS classes and
  tokens, screenshot) and send the image, not only text. A mockup with its own styles does not count:
  it must look like the card or screen it changes, next to what surrounds it.
  **It reaches the owner as a published Artifact page, readable on a phone** (the owner, 2026-11-24): the
  owner works mostly from the phone, where a PNG left on disk or a file card cannot be opened. Publish one
  page with the Artifact tool (the screenshots embedded, or the mockup itself, at phone width) and give
  its link; never only a file path or an attached image.
