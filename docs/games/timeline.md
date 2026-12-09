# Diseño: Línea de Tiempo ⏳

**Ruta:** `/timeline/` (id `linea-de-tiempo`) · **Jugadores:** 1 a 6 · **Desde:** v0.8 (2026-09-09) · **Estado:** publicado (v0.9, los tres modos) · **Idiomas:** es, en (“Timeline”), pt (“Linha do Tempo”) y de (“Zeitstrahl”, D-191, D-197)

## Resumen

Cuarto juego de la app y el primero **colectivo sin alcohol**: cada jugador recibe cartas con hitos
(sin año) y debe ubicarlas en el lugar correcto de una línea de tiempo común. Gana quien se queda
sin cartas. Se elige una **temática** al empezar; la primera versión trajo **Historia** y **Música** (hoy son seis, ver “Contenido”),
y el mazo es un archivo de datos, así que agregar temáticas es solo contenido.

Sigue los [cánones](../CANONS.md). Admite **hasta seis jugadores en todos los modos**, también en
varios celulares, lo que obligó a ampliar los roles de sala de A–B a A–F. Lo que no le aplica está en
“Excepciones a los cánones”.

## Reglas

| Regla | Decisión |
|---|---|
| Objetivo | Quedarse sin cartas colocándolas en el lugar correcto de la línea. |
| Mano inicial | 5 cartas. Configurable: corta 3, normal 5, larga 7. |
| Inicio | Una carta del mazo se pone al centro como primer hito, con su año a la vista. |
| Turno | El jugador ve una de sus cartas (sin año) y elige la ranura donde cree que va. |
| Acierto | La carta entra en la línea con su año. La mano baja en uno. |
| Error | La carta se descarta y el jugador **roba una nueva** del pozo. La mano no baja. |
| Fin | Gana quien coloca su última carta correctamente. Si el pozo se agota, gana quien tenga menos cartas; si hay empate, ganan todos los empatados. La ronda se juega completa y el desempate es por tiempo: ver “Final de la partida y desempate”. |
| Empates de año | Dos hitos del mismo año se aceptan en cualquier orden entre ellos. |
| Temática | Una de las seis (ver “Contenido”). Se elige al configurar y define el mazo. |

### De dónde salen las cartas (D-32, D-43)

La sección **Cartas** de la configuración ofrece tres formas de repartir, en un selector de una
sola fila con el emoji arriba y el nombre completo debajo (D-52). **Todas a la vista viene elegida
por defecto**, porque es la que más conversación genera y la única que se va poniendo más difícil
sola.

| | Todas a la vista | Pozo común | Mano propia |
|---|---|---|---|
| Cartas | **El doble de la meta**, a la vista de todos desde el primer turno (6, 10 o 14) | Una tira de **6 a la vista de todos** | Cada jugador tiene la suya, privada |
| Al colocar | Sale de la mesa y **no entra ninguna nueva** | Sale de la tira y entra otra **por el final** | La carta sale de tu mano |
| Al fallar | Se descarta y tampoco entra una nueva; no vuelve a la mesa | Se descarta y entra otra por el final; no vuelve a la tira | Descartas y robas una carta nueva |
| Se gana | Colocando primero las cartas acordadas ("Cartas para ganar") | Colocando primero las cartas acordadas | Quedándote sin cartas |
| Si se acaban | La mesa se vacía: gana quien colocó más | El mazo se agota: gana quien colocó más | Gana quien tenga menos cartas |

Una carta fallada no vuelve a la mesa porque el veredicto acaba de mostrar su año a todos: dejarla
ahí sería regalarle el punto al siguiente. En los dos modos compartidos el marcador muestra
`colocadas/meta` en vez de las cartas que quedan, y el ajuste viaja en la `config` de la sala.

Con todas a la vista la mesa solo se achica, así que las cartas difíciles de situar van quedando
para el final, sobre una línea de tiempo que para entonces está llena y deja huecos cada vez más
estrechos: la partida se pone más difícil sola, sin ninguna regla extra. El contador de arriba a la
derecha dice cuántas cartas quedan **en la mesa**, no en el mazo, que en este modo no se usa.

### Final de la partida y desempate (D-31)

Cuando alguien se queda sin cartas **no** termina la partida: se completa la ronda, de modo que
todos juegan la misma cantidad de turnos. Terminada la ronda gana quien haya quedado sin cartas y,
si son varios, **el que acumuló menos tiempo respondiendo**.

Cada dispositivo mide su propio turno desde que el jugador ve el tablero hasta que confirma, y lo
manda como `ms` en el mensaje `place`; el motor lo suma por jugador. No se muestra durante la
partida: aparece al final, en el ranking, junto a las cartas y los aciertos, en segundos (con una
décima si dos jugadores caen en el mismo segundo). Cada jugada tope de 5 minutos, para que una
interrupción larga no decida el desempate.

### Contenido

Seis temáticas, cada una en su archivo dentro de `decks/`:

| Temática | Archivo | Cartas | De qué va |
|---|---|---|---|
| 📜 Historia | `historia.js` | 96 | Hitos de la humanidad |
| 🎵 Música | `musica.js` | 91 | De Beethoven a Taylor Swift |
| 🇨🇱 Chile | `chile.js` | 120 | Del terremoto del 60 al estallido |
| 🍿 Cultura pop | `pop.js` | 108 | Cine, memes y videojuegos |
| 🇧🇷 Brasil | `brasil.js` | 139 | De Cabral a la COP30, con novelas y carnaval |
| ⚽ Fútbol | `futbol.js` | 121 | Mundiales, clubes, goles y fichajes |

```js
{ id: 'luna', year: 1969, emoji: '🚀', es: 'El hombre llega a la Luna', en: 'Humans land on the Moon', pt: 'O homem chega à Lua', de: 'Der Mensch landet auf dem Mond' }
```

- Hitos **reconocibles**, con años indiscutibles: si la fecha se discute, la carta no entra.
- Y que se puedan **situar**: nada de “un gran incendio”, “un terremoto” o “la era del swing”, porque eso pasa cada pocos años o dura una década. El ancla es algo que el jugador sabe (un nombre propio, un hecho único), no un superlativo o una cifra que solo la carta dice (“el mayor incendio de su historia”): si no la hay, la carta no entra (D-37, D-278).
- Y que **no digan su año**, ni entero ni abreviado (“la Constitución de 1980”, “Italia 90”): el test del motor lo frena en los tres idiomas. Un año que no es el de la carta sí puede ir (*2001: Odisea del espacio*, de 1968).
- Cada mazo trae al menos noventa cartas, bien repartidas en el tiempo.
- Los mazos se registran en `decks/index.js` con su nombre, su pista y su emoji por idioma. El archivo
  nuevo entra solo al import map (C-11, D-192), así que el navegador no mezcla un índice nuevo con un
  mazo en caché. Nada más hay que tocar:
  la grilla de temáticas se dibuja sola a partir del registro.
- El test del motor exige por carta `id` único, `year` numérico entre -4000 y 2026, `emoji` y los tres
  idiomas, y rechaza el apóstrofo recto en `pt` (se usa ’).
- Los mazos temáticos (Brasil, Fútbol) pueden repetir hitos de otros mazos (el Maracanazo, el Mundial
  del 62): cada mazo se juega solo, así que no hay choque de ids mientras lleven su prefijo (`br-`, `fut-`).

#### El dato de cada carta (D-277, D-314)
Cada carta puede llevar un `dato` en los tres idiomas: una frase, un porqué o una anécdota, que se
lee en unos 3 segundos. Decir entre qué hitos iba una carta no enseña nada (el año grande ya lo
dice); el dato deja algo aprendido en cada jugada, también en ¿En qué año? y en La Copa.

```js
{ id: 'muro', year: 1989, …, dato: { es: 'Lo abrió un error: un vocero anunció en la tele que la frontera se abría «de inmediato».', en: '…', pt: '…', de: '…' } }
```

- **Dónde se ve** (`public/assets/js/dato.js`): en el **veredicto**, al errar y al acertar (D-314).
  El de un error se queda hasta tocarlo; el de un acierto se cierra solo cuando se vacía su barra
  de 6 s, o antes con un toque (jugando en un solo celular, con un toque, como siempre). Al **terminar**, en la
  línea como quedó: los errores con su dato a la vista y el resto a un toque. En ¿En qué año? va bajo
  el año de cada hito.
- **El reloj se pausa mientras se lee el dato** en Línea Relámpago (solo, práctica, Uno al día y
  copa) y en cada hito de ¿En qué año?: the clock at the top shows ⏸ (in the standalone game; La Copa's screens show no clock while playing, D-379) y una barra bajo el dato se vacía. La pausa tiene
  **tope de 6 s** (`PAUSA_DATO_MS`) para que no sirva de tiempo para pensar; el veredicto tapa el
  tablero, así que tampoco hay nada que estudiar. En el juego en grupo (un celular o varios) no hace
  falta: el tiempo de cada turno parte cuando se cierra el veredicto (D-31), así que leer el dato ya
  no cuenta.
- **Reglas del texto**, que frena el test del motor: hasta 110 caracteres por idioma (≈90 en
  español), **sin años** (ni el de la carta ni un número que sea el año de otra carta del mazo: le
  regalaría la fecha al siguiente jugador) y sin repetir la carta. Exacto ante todo: un error se lee
  como lección, y una tradición se dice como tradición.
- **Mazos con datos:** los seis. El test exige el dato en todas las cartas de los mazos de
  `CON_DATOS` (`engine.test.mjs`), así que un mazo nuevo o una carta nueva entra con el suyo. Una
  carta sin dato (no debería haber) dice entre qué hitos iba, como antes.
- **Los datos se verifican** contra fuentes antes de entrar: los de Música, Cultura pop, Brasil y
  Fútbol pasaron por una revisión en la web, que cambió los que no se podían respaldar.

#### Que no se repitan las cartas (D-34)
Cada celular recuerda las cartas que ha visto por temática (`juegos-de-salon:linea-de-tiempo:vistas`).
Al armar una partida, las más recientes se excluyen del mazo y la lista viaja en `config.skip`, así
todos los celulares de la sala excluyen exactamente lo mismo y el estado sigue derivándose de la
config más las jugadas (canon C-7). Siempre quedan al menos 70 cartas disponibles para repartir.
Jugar solo usa la misma lista: las excluidas se guardan en `skip` junto a la partida, porque sin
ellas la misma semilla repartiría otras cartas al retomar (D-142).

#### Tipografía de los años
Los años (y las cartas que le quedan a cada jugador) van en Nunito 900 con `tabular-nums`, no en
Bangers: ahí el 1 y el 7 son casi el mismo trazo y un 1917 se puede leer como 1911 (D-30, canon C-1).

### Variantes futuras

Más temáticas (cine, deporte, ciencia, Chile), mazo musical con adelantos de audio del catálogo de
iTunes (el audio es gratis y sin cuenta, pero los años vienen de la reedición y hay que curarlos),
modo por equipos, y cartas con pista para los hitos menos conocidos.

## Modos

| Modo | Jugadores | Transporte |
|---|---|---|
| 📱 Un celular | 2 a 6 | `local` |
| 🧍 Jugar solo (⏳ Línea Relámpago) | 1 | sin transporte (D-142) |
| 📡 Varios celulares | 2 a 6 | `firebase` |

En varios celulares, el anfitrión (rol A) crea la sala y abre la partida con el botón **Empezar** cuando hay al menos dos jugadores; el mensaje `start` fija el orden. En la sala de espera, el anfitrión puede **cancelar la sala** y quien se unió puede **salir de la sala**: quien se va a propósito se despide y la sala se borra si no queda nadie (D-50). Cada celular ve solo su mano, y el veredicto de cada jugada se muestra a todos y se cierra solo.

El botón de compartir usa el diálogo nativo del celular con el mensaje común de las salas, que dice quién invita (D-173); de qué se trata el juego lo cuenta la tarjeta que arma el chat con el link (D-72), así que el texto ya no nombra la temática.

En la portada del juego, **🧭 ¿Cómo se juega?** va plegado (D-177, U-16): el lead ya dice de qué se trata, y las reglas se abren cuando hacen falta.

Desde v0.9, la sala tiene lobby con la lista de quienes van llegando, reconexión, presencia y una
revancha que mueve a todos a la sala nueva. La memoria de partida (C-6) cubre todos los modos e
incluye la temática elegida.

**Rankings (D-215):** con un jugador de los rankings abierto en el celular (nombre y PIN,
D-212, abiertos a todos desde D-217), cada partida terminada se cuenta en `jugadores/<jid>/juegos/linea-de-tiempo`
y, si ganó, suma una victoria en la tabla `linea-de-tiempo_victorias` (semana y siempre): en sala, la de su
rol; contra el celular, la del humano; en un celular, la del jugador que se llama como él. Un
empate no es victoria. La tabla (semana, siempre y amigos) va en la intro, debajo de los modos
(`finDePartida` y `bloqueVictorias` de `public/assets/js/ranking.js`), y en `/records/`.
Sin jugador abierto (D-274), `finDePartida` pone en la pantalla final, después de los botones
(`#result-actions`), "¿Quieres que esta partida cuente en el ranking?" con el nombre y PIN de siempre
y el nombre de su rol ya puesto: al entrar, se anota esa partida y la victoria, si fue suya.

### Jugar solo: la ⏳ Línea Relámpago de La Copa (D-142)

Jugar solo es el juego ⏳ Línea Relámpago de La Copa, con las mismas reglas, la misma pantalla y
el mismo puntaje, pero en el idioma de quien juega y con las seis temáticas (Brasil incluida, que en
la copa queda fuera por D-111). Antes era un solitario que vaciaba la mano en la menor cantidad de
intentos, con nombre, forma de repartir y tamaño de mano (D-27, D-32, D-43); eso se fue.

- **Configuración:** solo la temática. Debajo, cómo se juega y cómo se calcula el puntaje, plegado
  una vez que el jugador ya terminó alguna partida sola (así el botón de empezar queda a la vista).
- **Partida:** 10 hitos de la temática, el primero ya puesto en la línea y 9 en la mano. Se juegan
  en cualquier orden, con toques o arrastrando (D-85), y el botón **Colocar aquí** confirma. Un
  error deja la carta en su lugar correcto marcada en rojo, con el veredicto que se queda hasta
  tocarlo (C-8b), y se sigue. Arriba va el reloj de tiempo activo: solo corre con la pantalla a la
  vista (D-95) y se detiene al poner la última carta (D-130).
- **Puntaje:** de 0 a 100, la parte de las 9 cartas bien puestas (8 de 9 son 89).
- **Resultado:** el puntaje, los aciertos y el tiempo, la tarjeta de 🟩🟥, el récord de la
  temática (“¡Nuevo récord!” o el anterior) y la línea como quedó, plegada. Botones: Jugar otra
  vez (misma temática), Cambiar modo y Volver al menú, a la vista sin desplazar en 812 px (C-8).
- **Récord:** uno por temática, en `juegos-de-salon:linea-de-tiempo:record-relampago`: más puntos y,
  a igual puntaje, menos tiempo (`crearRecord` de `public/cup/games/solo.js`). El récord del solitario
  viejo (`…:record`, por intentos) no se compara y queda sin uso.
- **Ranking (D-215):** una tabla por temática, `linea-de-tiempo_rel-<temática>`, con el mismo 0–100
  y el tiempo. Va debajo de Empezar y cambia al elegir otra temática. En el resultado, con un
  jugador de los rankings abierto, el aviso de los rankings (`avisoPartida`) reemplaza al récord del
  celular; sin jugador, después de los botones (`#sr-actions`) va "¿Quieres que esta partida cuente?"
  con nombre y PIN, y al entrar se anota esa partida en la tabla de la temática (D-274). No suma al
  Todoterreno.
- **Semilla:** un código de 5 letras al azar (`codigoAlAzar` de `public/cup/code.js`, D-377) y
  `generar(codigo, 1, { tema, lang, excluir })` de `public/cup/games/timeline/engine.js`. `excluir` deja fuera las
  cartas vistas hace poco (D-34); si con eso no alcanzan diez hitos de años separados, se reparte
  sin excluir.
- **Memoria de partida (C-6):** `{ mode: 'solo', codigo, tema, skip, jugadas, ms, done }` en el
  almacén de siempre; al retomar se vuelve a montar la pantalla con las mismas jugadas y el reloj
  donde iba. Una partida guardada del solitario viejo (con `messages`) no se ofrece: se borra.
- **Panel:** `trackStart({ game, mode: 'solo', players: 1 })` al empezar, no al retomar (D-44).
- No pasa por el reductor de mensajes: lo monta `jugarSolo` de `public/cup/games/solo.js` con la pantalla
  de `public/cup/games/timeline/ui.js`, que es la misma de La Copa.

Se descartó jugar contra una IA porque la máquina conoce los años y la partida no tenía sentido (D-27).

## Flujo

```
Intro (modos) → Setup (temática, mano, reparto) → [Lobby: código + QR, el anfitrión abre] → Juego → Resultado → Revancha
Jugar solo: Intro → Temática y cómo se juega → Juego (screen-solo) → Resultado (screen-solo-result) → Jugar otra vez
```

### Interfaz

- **Línea vertical**, de lo más antiguo arriba a lo más reciente abajo, que es lo natural al leer en
  un celular. Cada hito es una fila con año, emoji y título. Entre filas hay **ranuras tocables**;
  también hay ranura antes de la primera y después de la última.
- Arriba, la **carta en juego** grande, con emoji y título, sin año.
- El veredicto se dirige a quien jugó: “¡Te equivocaste!” para el que falló y “¡Cata se equivocó!” para el resto, con el fondo rojo solo en la pantalla del que falló (D-36).
- Nada viene preseleccionado: hasta que el jugador toca una carta, las ranuras no reaccionan y el botón de confirmar está deshabilitado (D-38). El botón nombra la carta que va a colocar.
- La carta se enciende **al apretar**, no al soltar el dedo. La carta elegida se marca en la propia mano (borde amarillo, el resto atenuado) y aparece dibujada dentro de la ranura elegida antes de confirmar. Se toca una ranura y luego **📍 Colocar aquí** (C-8), botón que flota abajo. Hubo una barra aparte que repetía la carta elegida sobre la línea; se quitó por redundante (D-33).
- Al confirmar, la carta se revela con su año. Un **acierto** cuenta el dato de la carta y se cierra solo
  cuando se vacía su barra (ver “El dato de cada carta”); sin dato, a los dos segundos.
  Un **error** tiñe la pantalla de rojo, sacude la carta, suena distinto y cuenta el dato de la carta (si
  la carta no tiene, explica entre qué hitos iba y entre cuáles se puso); se queda hasta que el jugador toca. Mientras tanto, el celular no juega y las jugadas de
  otros esperan.
- **Arrastrar** (D-85, `public/assets/js/arrastre.js`). La carta se puede sacar de la mano hacia abajo y
  soltarla sobre una ranura; mientras viaja se dibuja en grande —268 px, texto de 15 px— y 60 px por
  sobre el dedo, que si no la tapa. El destino se marca abriendo la ranura con la carta dentro, y los
  dos hitos entre los que caería encienden su año. **Soltar elige, no coloca**: el botón amarillo
  sigue siendo el que confirma. La carta ya puesta se retoma arrastrando su fila —la del año en “?”—
  y se lleva a otra ranura, o se suelta fuera de la línea para devolverla a la mano. La mano se
  desplaza a lo ancho como siempre: ese gesto es scroll y no elige nada (D-38).
- La línea larga vive en un contenedor con su propio desplazamiento vertical, y salta sola a la zona
  donde quedó la última carta. Arrastrando cerca de un borde, la página se corre sola.
- Marcador con las cartas que le quedan a cada jugador.
- En modo un celular, entre turnos aparece el resultado y **“Pásale el celular a X”** (C-9).

## Protocolo de mensajes

Todo el estado se deriva de **la semilla del mazo más la lista de jugadas**. Como las cartas y sus
años están en el código, cada dispositivo calcula el resultado de una jugada por su cuenta: no hacen
falta mensajes de respuesta.

```jsonc
{ "t": "hello", "from": "A", "name": "Javi" }
{ "t": "start", "from": "A", "order": ["A","B","C"] }   // solo varios celulares: el anfitrión abre el juego
{ "t": "place", "from": "B", "card": "luna", "slot": 2, "ms": 4200 }   // ranura elegida y cuánto tardó ("at" lo usa el transporte)
{ "t": "rematch", "from": "A", "code": "KXTR" }
{ "t": "chat", "from": "C", "text": "esa iba antes de la luna" }   // solo varios celulares; no es estado
```

- El mazo se baraja con un generador sembrado (`mulberry32`), así que la semilla basta para que
  todos tengan el mismo mazo y el mismo reparto.
  The generator (`rng`) lives in `public/assets/js/rng.js` since D-378, shared with La Copa's seeds
  and Uno al día; `engine.js` re-exports it, so a page that needs only `rng` does not load this engine.
- `view()` deriva: manos, línea de tiempo, pozo, turno, aciertos y errores, tiempo por jugador y ganador.
- Jugadas fuera de turno, repetidas o con cartas que no están en la mano se descartan en el reductor.
- `chat` es la excepción: el reductor lo dibuja y lo olvida, y avisa que **no** hay que volver a dibujar la partida. Si el chat se redibujara con el juego, cada mensaje recibido borraría lo que el jugador está escribiendo.

Lo que se aprendió al construir la sala de seis (v0.9):

- `at` es un campo reservado del transporte, así que la ranura viaja como `slot` (ver C-7).
- Con más de dos jugadores, dos personas pueden reclamar el mismo rol a la vez. El transporte ahora escribe el rol con un identificador de dispositivo y vuelve a leer para confirmar quién ganó la carrera.

### Chat de sala (C-15)

En varios celulares hay además un **chat de sala** (canon C-15): una burbuja 💬 con globito de no leídos, disponible en la sala de espera y durante la partida. No aparece sobre el veredicto de una jugada, pero **sí sigue vivo en la pantalla final**, para celebrar o pedir revancha (D-35). No se guarda en ninguna parte: muere con la sala.

- Solo en varios celulares, en la sala de espera y en la partida. Texto, 120 caracteres, un mensaje cada 1,2 s, últimos 60 en pantalla.
- Se cierra solo cuando llega el turno del jugador, salvo que tenga algo escrito.
- Con el chat cerrado, cada mensaje nuevo se asoma 4,2 s en una etiqueta al lado de la burbuja (nombre y texto, dos líneas como máximo). Tocarla abre el chat; llega otro y manda el último.
- Al reconectar se recupera la conversación desde la sala, sin sonido ni globito (los mensajes de los primeros 1,5 s se consideran historia).
- El teclado del celular no achica la ventana: el panel se levanta con `visualViewport` y el campo usa 16 px para que iOS no haga zoom.
- Prueba: `node tools/e2e/timeline/chat.mjs <carpeta>`.

## Archivos

```
public/timeline/
  index.html · style.css · rules.js (LOCALES es/en/pt/de, config) · engine.js + engine.test.mjs · game.js
  decks/index.js · decks/<temática>.js
```

Del lado compartido usa `public/assets/js/chat.js` (chat de sala) montado en `<div id="chat">`, hermano de `#handoff`,
y `public/assets/css/linea.css` (la mano, la línea y el veredicto). Jugar solo usa además `public/cup/games/timeline/engine.js`
(motor), `public/cup/games/timeline/ui.js` (pantalla), `public/cup/games/solo.js` (reloj, guardado y récord) y
`codigoAlAzar` de `public/cup/code.js` (D-142, D-377).

Tests del motor: `node public/timeline/engine.test.mjs`. Gancho de pruebas (C-14): `window.__ldt` (`view`, `match`, `session`, `solo`).

## Excepciones a los cánones

- **C-10 no aplica: no hay información secreta.** Las manos no revelan años, así que nadie gana nada
  mirando la pantalla ajena, y los años de cada carta están en el código: cada celular calcula el
  resultado de una jugada por su cuenta y no hay nada que comprometer con hash. Quien abra la
  consola se arruina el juego solo. En modo un celular no hace falta tapar la pantalla, solo anunciar
  el turno (C-9 sin `showCover`).

## Migrated to the design system (D-533, #1193)

Línea de Tiempo was the first game migrated after the pilot, following DESIGN.md §6: its stylesheet lost its copies of the game shell (screens, the cover's hero, modes, fields, the segmented control, player rows, the room, whose turn, the result's hero), which live once in `base.css`, and what is its own (the deck cards, the score chips, the ranking, the solo bar and its result) is written on the tokens; the hand, the line and the verdict were already in `assets/css/linea.css`. The design lint reports zero on it beyond two escapes, both in `docs/design-allowlist.json` and DESIGN.md §4: the deck card's emoji at 1.8 rem (the same card as Ahorcado's) and the solo score at 3.2 rem (`.puntos b`, a figure in `--font-num`, D-30). What changed for the player, all intended: the shell's `.seg` padding (4 px, not 5) and the dealing selector's tighter gap and smaller label (so the three names fit in one line at 390 px), the shell's "whose turn" title (one step smaller), the player row's input in the shell's font with the ✕ at 44 px (U-10), and the sizes that sat between two text steps moved to the nearer one (the ranking's position and detail, the solo title and clock).

The shared sheet of the hand, the line and the verdict (`public/assets/css/linea.css`, also ⏳ Línea Relámpago in La Copa and the solo mode) was migrated too: 51 lint hits to 0 beyond one escape (the Colocar bar's fade keeps the shell's night as a fixed value, DESIGN.md §4); its drops and the wrong card's red night are tokens at the top of the sheet, every value unchanged. What the player may notice: the line's events and the slots 1 px taller (8 px padding, 4 px between slots), the card in the air 1 px taller, and the nearer text step for the hand's title (1.05 → 1 rem), a hand card's emoji (1.5 → 1.4) and text (0.72 → 0.75), the years (0.98 → 1), an event's text (0.82 → 0.85), the placed card's and the button's line (0.8 → 0.75), the verdict card's emoji (2.4 → 2) and text, the why, the fact and the card in the air's text (0.95 → 0.9), an event's fact line (0.8 → 0.75), and the card in the air's year (1.35 → 1.4).

## Manifest (`game.json`, #1249 step 14)

Its catalogue entry, modes, session key, Firebase paths and the exceptions above live in
`public/timeline/game.json`, moved out of games.js by `node tools/generators/manifests.mjs migrate`. Edit it there
and run `node tools/generators/manifests.mjs`; games.js reads the generated module.

## The shorter solo result (lab flag `solo-result-compact`, C-22)

With the flag on, Línea Relámpago's result is built by `compactResult` (`public/assets/js/fin.js`) after
`terminarSolo`: «Cambiar modo» (`#btn-solo-modo`) shares a row with «Volver al menú» and the folded «La línea
quedó así» (`#sr-replay`) goes after them, inside `#sr-actions` (`terminarSolo` takes it back out before it
rebuilds the actions). With that room, `raiseSave` puts «🏅 Crear perfil y subir mi puntaje» above the actions
and the way out stays in sight. On a phone too short for it (320×568) the screen gets `result-short`: the
trophy beside the title, the squares one step smaller and the big buttons one step smaller. Off, the result is
as before. Measured by `tools/e2e/solo-result-compact.mjs` at 390×812 and 320×568; its rules are at the end
of `style.css` and move to `base.css` when the gate goes.
