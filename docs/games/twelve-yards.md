# ⚽ Twelve Yards · Once pasos (lab, in Juegos en prueba)

A penalty shootout in a full stadium at night: five kicks and five saves each. The owner asked for it on 2027-01-01: mobile friendly,
asking for some dexterity, built on Derrape's rendering, realistic and really fun.

## Resumen

- **Where:** `/labs/twelve-yards/`, behind the lab's door (D-281, D-395), `noindex`, its card in /labs/'s 🎲 Juegos en prueba. **Once pasos** in es (the owner's name, 2027-01-01; «Penales» for its first hours, before it was ever on the site),
  Twelve Yards in en, Onze metros in pt; id `twelve-yards` (C-20). Its facts are in `game.json`.
- **For whom:** one player against the phone, or two passing one phone. 3 to 5 minutes.
- **Needs WebGL 2.** A phone that refuses a shader gets a plainer one without shadows, or the picture without that piece; one that loses its graphics gets three tries. «🔧 Qué falló» on the cover then
  tells what, in the driver's words, and `vigia.js` takes it to the panel. Only with no 3D at all there is no mode to play. (The owner's Pixel showed a bare «no puede mostrar el estadio» on 2027-01-01; `game.mjs` now fakes such phones.)
- **Every chip answers in its own way.** On the owner's Pixel the cover's pitch came out white, then black (2027-01-01), where every computer had it right: some sum of it is not a number there. Which one is not known yet. So:
  `exp` and `pow` are held to what they can answer and a light that is not a number is dropped (`shaders.js`), and **the picture looks at itself** a few times in each view (`judge` in `scene.js`): where the grass is it must be green. If not, the
  next plainer pitch is drawn until one is (`PITCHES`), then the high range goes off; the chip is asked which sum failed (`ask`, `QUESTIONS`), and «🔧 Qué falló» says it. `game.mjs` plays on chips that fail in each of these ways.

## Reglas

- Five kicks each, in turn; level after five, sudden death by pairs. Against the phone the five are always played whole, since each gives points; two
  people stop once nobody can catch up, as in a real shootout.
- **The shot has a direction and a power, both in sight** (the owner, 2027-01-01: «construir un mecanismo de dirección y potencia»; until then it was a stroke, whose pace was the power and whose bend curled
  the ball). The finger goes down and a mark shows on the goal: dragging moves it, a metre and a half for each of the finger, so the hand does not cover it. Meanwhile a bar fills in 0.85 s and empties again. Lifting the finger kicks:
  to the mark, from 11 to 26 m/s. In the bar's red, over 86 %, the ball climbs over the mark. The mark sways in two rhythms, wider the longer it is held; nothing else is left to chance (`gesture.js`). The player's ball no longer curls; the phone's may.
- **The goalkeeper never leaves before the ball does** (the owner, 2027-01-01: it gave the player the other side). About half the times he guesses a side as it is struck; the rest he reads the ball, sooner the longer the player took to aim.
- **The save is a swipe** toward where the ball goes, once per kick. In the air the gloves still move half a metre. A dive before the kick shows: the phone then shoots at the other side.
  The kicker's run leans to the side he shoots at about four times in five.
- **The phone** gets better from the first kick to the fifth: its goalkeeper is faster and leans to the side the player went to before; its shots are harder.
- **Points, 100 at most**, against the phone: a goal 7, into a top corner («¡Golazo!») 10, a save 10. What the phone sends wide or to the post gives nothing, and sudden death decides the
  winner without points. Table `twelve-yards`; a tie goes to whoever took less time.

## The simulation (`flight.js`)

- A shot is four numbers, `{ x, z, v, c }`, and the play moves in steps of 1/240 s, so the same shot ends the same on any phone. That is what lets one person's shot be seen and saved by
  another, now on one phone and later on two.
- What the eye sees is what the ball meets: the gloves, arms, trunk and legs drawn are the ones tested. A ball can be held, parried, or only grazed and still go in; posts and bar are round; the net gives and holds.
- **The goal is 6.4 m wide, not 7.32**, so that it is bigger on an upright phone. Its height, the spot and the players are real.
- **Time runs at 0.55 while the player keeps goal:** a real penalty takes half a second, less than it takes to see it and move a finger. It also stops for a moment when he touches it.
- **The balance** (with the mark's sway, and a hand that does not time it): a top corner with the bar at four fifths is a great goal four times in ten, another two or three go in, and the rest is saved or hits the wood; the same with the bar
  at two fifths is saved half the time; down the middle half go in whatever the power. A person who reads the ball in 0.34 s saves about half.

## The picture (`scene.js`, `shaders.js`, `players.js`, `body.js`)

Three passes of realism on 2027-01-01, asked by the owner («Mejora sustancialmente el realismo 3 veces consecutivas»):

- **People.** The footballers are MakeHuman's body, skins, hair, t-shirt, trousers and shoe, all **CC0** (public domain), baked by `tools/generators/twelve-yards-players.mjs` and `.py` into `players/` (1.5 MB in all, fetched while
  the cover shows): two people's shapes, both roles' clothes, 139 bones collapsed to fifteen, plus two collarbones that rise and come forward with the arm and a half bone in each shoulder, elbow, hip and knee that turns half as much (the owner, 2027-01-01: «las uniones de brazos con torso»):
  without them a hanging arm left square shoulders and a raised one wrung the shirt. The trousers are cut into shorts, the socks and the gloves are his own shins and hands, thicker. Two of its shoes carry real makers' marks and are
  not used: the one used has none, and only its light and dark. To bake them again: the two sources and the command are at the top of the script.
- **Light.** Drawn in high range (half floats) and toned at the end (ACES, as Hill fitted it). Materials are GGX; skin lets light through, redder past the edge of the shade; cloth catches it at a slant; the pitch's green comes back up
  from below. Two banks of floodlights cast shadows; what corners hide is darkened (ambient occlusion, top level only). The lens is long: the stand behind the goal is out of focus.
- **The pitch** is a photographed lawn (ambientCG's Grass004, **CC0**) read at two sizes, with parallax up close, blades of grass, paint on their tips only, stripes that shine one way and the other, and wear.
- **The crowd.** Eight people in six poses, drawn once at the start with the footballers' own bodies, and thousands of copies of those portraits, each with their own rhythm (`gather`, `portraits`): still, arms up, clapping, and phones' flashes.
- From Derrape, shared in `public/assets/js/stage3d/`: meshes, matrices and the shader loader (`gl3d.js`) and the governor that steps the quality down (`realism.js`); editing those files changes both games. The recorded applause is Derrape's `sounds/stand.mp3`.
- **Four levels of quality**, and a last one with no crowd for what can hardly draw (`keepUp`: Derrape's governor takes a frame of over 250 ms for a pause, so the slowest phones never stepped down). Each keeps the bodies, the lawn and the
  crowd; they lose first the occlusion and dots, then the high range and the focus, then the shadows and blades. `?quality=0…3` holds one (for tests and pictures). On this Mac (M4), 1.6, 2.6, 4.0 and 5.8 ms a frame; not measured on a phone.
- The camera moves little: a small lean after the kick, and along with the goalkeeper as he dives. The kits are invented: no crest, team or player.

## Modos

- `cpu`: against the phone, for points. `local`: two people on one phone. Whoever kicks sees the ball leave and nothing else; the phone goes to the other one, who sees that same shot come and saves it, and
  then kicks, so it changes hands once per kick (C-9). The winner counts for whoever is signed in under that name.
- **Two phones: not yet** (next step, below).

## Flujo

Cover (a shootout plays itself on the stage) → setup (only for two: the names) → play → result. The first kick and the first save on a phone show a finger that does the gesture. Leaving asks first and stops
the time; a page hidden in the middle of a kick starts that kick again.

## Protocolo de mensajes

None: one phone, no room. The match is saved after every kick and every shot handed over (`createSessionStore`, C-6), with the seed of the phone's choices, so leaving does not roll them again.
`localStorage` `juegos-de-salon:twelve-yards:record-solo` keeps the best score and what the phone was taught (`kicked`, `saved`).

## Archivos

- `rules.js` texts and kits · `engine.js` the shootout and the phone's choices · `flight.js` the ball and the goalkeeper · `gesture.js` the finger · `body.js` the footballer's skeleton and poses: all pure, tested by `engine.test.mjs`.
- `players/` the baked footballers and pictures, `players.js` fetches them · `scene.js`, `shaders.js` the picture · `audio.js` the sound · `game.js` the screens and the loop · `style.css` only its own, on the tokens.
- `tools/e2e/twelve-yards/game.mjs` plays it with a real finger, `languages.mjs` every screen in three languages. Hook: `window.__twelveYards`.

## What comes next, if the owner likes it

1. The owner's numbers: points, whether saving feels fair, and how smooth it is on their phone.
2. **Two phones** in a room (`room-flow.js`): send the four numbers, play them on the other phone, send back how it ended.
3. Rivals that get harder (a cup of three matches), and Uno al día with the same five rivals for everybody.

## Excepciones a los cánones

- **C-5:** no two-phone room yet: a shot is four numbers and already plays again on another phone, so the room is the next step once the kick and the save are settled in the lab.
