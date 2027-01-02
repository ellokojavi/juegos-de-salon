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
- **The shot has a direction and a power, both in sight** (the owner, 2027-01-01: «construir un mecanismo de dirección y potencia»; until then it was a stroke). The finger goes down and a mark shows on the goal:
  dragging moves it, a metre and a half for each of the finger, so the hand does not cover it. Meanwhile a bar fills in 0.85 s and empties again. Lifting the finger sends him on his run: the ball will go to the mark, from 11 to 26 m/s.
  In the bar's red, over 86 %, it climbs over the mark. The mark sways in two rhythms, wider the longer it is held (`gesture.js`).
- **Then it has to be struck** (the owner, the same day: «still not fully engaging»; a round was 13 s with one of them played). A ring closes on the ball while he runs, 1.5 s from standing, its colour from red through orange and yellow to green, which is only on while it is time, and the tap as it gets there is the blow: within 50 ms it is
  «¡Justo!» and a little harder; early, the ball is pulled wide; late or never, it goes up and in. What happens is always what the finger did: nothing is left to chance. The beat tightens by a quarter to the last kick (`BEAT`, `offBeat`).
- **And there is time to change one's mind:** a swipe to the other side during the run, once, before the ring is near. The goalkeeper leans and steps to a side in the run, and about three times in four it is the one he goes to.
- **The goalkeeper never leaves before the ball does** (the owner, 2027-01-01: it gave the player the other side). About half the times he guesses a side as it is struck; the rest he reads the ball, sooner the longer the player took to aim. His dive
  lasts as long as the ball takes, so he meets it stretched.
- **The save starts before the kick:** the finger moves the goalkeeper along his line, 75 cm at most, and the phone prefers the side left open. The kicker's hips and run tell his side four times in five. Once the ball has left, a swipe
  toward it is the dive, once per kick; in the air the gloves still move half a metre.
- **The phone** gets better from the first kick to the fifth: its goalkeeper is faster and leans to the side the player went to before; its shots are harder.
- **Points, 100 at most**, against the phone: a goal 7, into a top corner («¡Golazo!») 10, a save 10. What the phone sends wide or to the post gives nothing, and sudden death decides the
  winner without points. Table `twelve-yards`; a tie goes to whoever took less time.

## The simulation (`flight.js`)

- A shot is four numbers, `{ x, z, v, c }`, and the play moves in steps of 1/240 s, so the same shot ends the same on any phone. That is what lets one person's shot be seen and saved by
  another, now on one phone and later on two.
- What the eye sees is what the ball meets: the gloves, arms, trunk and legs drawn are the ones tested. A ball can be held, parried, or only grazed and still go in; posts and bar are round; the net gives and holds.
- **The goal is 6.4 m wide, not 7.32**, so that it is bigger on an upright phone. Its height, the spot and the players are real.
- **Time runs at 0.55 while the player keeps goal:** a real penalty takes half a second, less than it takes to see it and move a finger. Everything stops for a blink at the blow, at the gloves and at the wood (`STOP`).
- **The balance, simulated** (three invented players, not measured on people): a casual one wins 48 % of the shootouts with 41 points, a regular one 89 % with 58, an expert nearly all with 74. Struck on the beat a shot at a corner goes in 97 %
  of the times, 0.12 s off it 70 %, 0.2 s off it 10 %.
- **A kick or a save lasts from 5 to 8 s,** by how much there is to show after it, and a tap skips what is left once it has ended.

## What is heard (`audio.js`)

Fourteen recordings in `sounds/` (380 KB), all **CC0** from Freesound, cut by `tools/generators/twelve-yards-sounds.sh`, which names each one: the murmur, the roar, the groan, three boots on a ball, the net, the post, the gloves, the whistle, a heart.
They come from where they happen, left and right, with the stadium's own echo. The crowd **holds its breath** during the run (`hush`), so the blow is the loudest thing heard, and each side of the stand answers for its own team: whoever's goal it was roars, the others groan.

## The picture (`scene.js`, `shaders.js`, `players.js`, `body.js`)

Three passes of realism on 2027-01-01, asked by the owner («Mejora sustancialmente el realismo 3 veces consecutivas»):

- **People.** The footballers are MakeHuman's body, skins, hair, t-shirt, trousers and shoe, all **CC0** (public domain), baked by `tools/generators/twelve-yards-players.mjs` and `.py` into `players/` (1.5 MB in all, fetched while
  the cover shows): two people's shapes, both roles' clothes, 139 bones collapsed to fifteen, plus the fingers and thumbs, two collarbones that rise and come forward with the arm and a half bone in each shoulder, elbow, hip and knee that turns half as much (the owner, 2027-01-01: «las uniones de brazos con torso»):
  without them a hanging arm left square shoulders and a raised one wrung the shirt. The trousers are cut into shorts, the socks and the gloves are his own shins and hands, thicker. Two of its shoes carry real makers' marks and are
  not used: the one used has none, and only its light and dark. To bake them again: the two sources and the command are at the top of the script.
- **Light.** Drawn in high range (half floats) and toned at the end (ACES, as Hill fitted it). Materials are GGX; skin lets light through, redder past the edge of the shade; cloth catches it at a slant; the pitch's green comes back up
  from below. Two banks of floodlights cast shadows; what corners hide is darkened (ambient occlusion, top level only). The lens is long: the stand behind the goal is out of focus.
- **The pitch** is a photographed lawn (ambientCG's Grass004, **CC0**) read at two sizes, with parallax up close, blades of grass, paint on their tips only, stripes that shine one way and the other, and wear.
- **The crowd.** Eight people in six poses, drawn once at the start with the footballers' own bodies, and thousands of copies of those portraits, each with their own rhythm (`gather`, `portraits`): still, arms up, clapping, and phones' flashes.
- From Derrape, shared in `public/assets/js/stage3d/`: meshes, matrices and the shader loader (`gl3d.js`) and the governor that steps the quality down (`realism.js`); editing those files changes both games.
- **Four levels of quality**, and a last one with no crowd for what can hardly draw (`keepUp`: Derrape's governor takes a frame of over 250 ms for a pause, so the slowest phones never stepped down). Each keeps the bodies, the lawn and the
  crowd; they lose first the occlusion and dots, then the high range and the focus, then the shadows and blades. `?quality=0…3` holds one (for tests and pictures). On this Mac (M4), 1.6, 2.6, 4.0 and 5.8 ms a frame; not measured on a phone.
- **People's own movement** (the owner, 2027-01-01: «Trabaja en hacer los movimientos más naturales»). The run and the kick (three of them), the waiting and the run of the airplane are recordings of real people from Carnegie Mellon's motion
  capture database (mocap.cs.cmu.edu, free for any use, games included; created with funding from NSF EIA-0196217). `tools/generators/twelve-yards-moves.mjs` puts them on these bones and says which recording each one is; `moves.js` plays them (33 KB).
- **Nobody goes from still to moving at once** (the owner, 2027-01-01: «no transicionan naturalmente desde estar parados a moverse»). The recording leaves from still, little by little, and he who kicks gathers himself while the player aims; between two of
  its pictures he goes along a curve; a gesture begins as the kick dies; time slows and comes back little by little (`pace`); the goalkeeper stands easy and gets into his guard as the run begins, gathers pace along his line, and his weight goes before his
  hands. `engine.test.mjs` measures it: no trunk may change its speed faster than a body can (the phone's kicker used to go 87 cm in one picture as he set off).
- **The goalkeeper's are made here** (`body.js`): there is no recording of one. His feet stay where he puts them and step as he goes along his line; he pushes off the near foot, flies with the other knee up, looks at the ball, lands on his side, rolls
  onto his chest and gets up on a knee. Nothing of him goes under the grass: `engine.test.mjs` moves the very mesh that is drawn through dives to every part of the goal (the owner: «parece que se hundiera»; his feet went 72 cm under).
- **He holds the ball with his hands** (the owner: «las manos debiesen estar envolviendo la pelota, no tocarla con simplemente el dorso del pulgar»). Each hand has its fingers, their tips and its thumb; the palms take the shape of the ball before it gets
  there, one each side and a little behind, and close on it; near the grass one goes on top and the other behind. Then he brings it to his chest. `engine.test.mjs` measures on the mesh that all eight parts touch it and none goes in.
- **What they do with it** (`acting.js`, `dances.js`): football's own gestures, made beat by beat (the owner: «busques algún tipo de celebraciones típicas de jugadores y las imites»; recorded ones of joy and sadness looked odd, and went). Joy: the floss (arms and hips), the jump
  with half a turn and arms thrown back, the knee slide, the airplane, arms crossed, rocking a baby, a kiss to the sky, the fist; the goalkeeper's, both fists and a shout. Who fails makes himself small, as
  most do after missing a penalty: hands to his head, his face covered, down on his knees, hands on his hips, on his haunches; the goalkeeper beats the grass. Never the same twice running, the big ones for what decides. They are nobody's in particular: no player is named or drawn.
  After the kick comes what happened as it was, then the moment again, one of them from near, both or only one, in an order that changes.
- **The replay shows the ball or there is none** (the owner: one came with no ball in sight). Five places for a camera are tried on the play as it was, and only one from which the ball is in the picture, big enough and with nobody in front is used
  (`replay.js`, tested on hundreds of shots); it goes quick until the moment and slow through it. None with reduced motion.
- The camera moves little: it goes a little to his right as he runs up, so that ball, goalkeeper and goal are in sight at the blow, and goes along with the goalkeeper as he dives. The kits are invented: no crest, team or player.

## Modos

- `cpu`: against the phone, for points. `local`: two people on one phone. Whoever kicks sees the ball leave and nothing else; the phone goes to the other one, who sees that same shot come and saves it, and
  then kicks, so it changes hands once per kick (C-9). The winner counts for whoever is signed in under that name.
- **Two phones: not yet** (next step, below).

## Flujo

Cover (a shootout plays itself on the stage) → setup (only for two: the names) → play → result. The first kick and the first save on a phone show a finger that does the gesture, and go slower until each has been done once. What is not needed at first is told from the second of each on, until it has been done: changing side, and leaving one open. Leaving asks first and stops
the time; a page hidden in the middle of a kick starts that kick again.

## Protocolo de mensajes

None: one phone, no room. The match is saved after every kick and every shot handed over (`createSessionStore`, C-6), with the seed of the phone's choices, so leaving does not roll them again.
The match is `juegos-de-salon:twelve-yards:session`; `juegos-de-salon:twelve-yards:record-solo` keeps the best score and what the phone was taught (`kicked`, `beat`, `turned`, `saved`, `baited`).

## Archivos

- `rules.js` texts and kits · `engine.js` the shootout and the phone's choices · `flight.js` the ball and the goalkeeper · `gesture.js` the finger · `body.js` the footballer's skeleton and poses, `turns.js` turns in space, `moves.js` the recorded movement, `dances.js` the gestures, `acting.js` who does which after a kick, `replay.js` the cameras: all pure, tested by `engine.test.mjs`.
- `players/` the baked footballers and pictures, `players.js` fetches them · `scene.js`, `shaders.js` the picture · `audio.js` the sound · `game.js` the screens and the loop · `style.css` only its own, on the tokens.
- `tools/e2e/twelve-yards/game.mjs` plays it with a real finger, `languages.mjs` every screen in three languages. Hook: `window.__twelveYards`.

## What comes next, if the owner likes it

1. The owner's reading on their phone: whether the beat feels right, whether saving feels fair, how smooth it is.
2. **A cup of four rivals**, each with a name and a habit to read (one always waits, one always leans the other way).
3. **Two phones** in a room (`room-flow.js`): send the four numbers, play them on the other phone, send back how it ended. And Uno al día with the same rival for everybody.

## Excepciones a los cánones

- **C-5:** no two-phone room yet: a shot is four numbers and already plays again on another phone, so the room is the next step once the kick and the save are settled in the lab.
