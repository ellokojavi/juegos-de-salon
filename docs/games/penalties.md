# ⚽ Penalties · Penales (lab, in Juegos en prueba)

A penalty shootout in a full stadium at night: five kicks and five saves each. The owner asked for it on 2027-01-01: mobile friendly,
asking for some dexterity, built on Derrape's rendering, realistic and really fun.

## Resumen

- **Where:** `/labs/penalties/`, behind the lab's door (D-281, D-395), `noindex`, its card in /labs/'s 🎲 Juegos en prueba. Penales in es,
  Penalties in en, Pênaltis in pt; id `penalties` (C-20). Its facts are in `game.json`.
- **For whom:** one player against the phone, or two passing one phone. 3 to 5 minutes.
- **Needs WebGL 2.** A phone that refuses a shader gets a plainer one without shadows, or the picture without that piece; one that loses its graphics gets three tries. «🔧 Qué falló» on the cover then
  tells what, in the driver's words, and `vigia.js` takes it to the panel. Only with no 3D at all there is no mode to play. (The owner's Pixel showed a bare «no puede mostrar el estadio» on 2027-01-01; `game.mjs` now fakes four such phones.)

## Reglas

- Five kicks each, in turn; level after five, sudden death by pairs. Against the phone the five are always played whole, since each gives points; two
  people stop once nobody can catch up, as in a real shootout.
- **The shot is the drawing.** The finger goes from the ball to where the ball should go: the end of the stroke is the place, its pace the power (11 to 28 m/s)
  and its bend the curl (`gesture.js`). Nothing is added at random: a quick stroke is harder to aim, and that is the whole difficulty. A short flick that ends on the grass
  rolls the way it was going.
- **Waiting pays, sometimes.** With the finger down, the kicker runs and stops short of the ball. A goalkeeper who meant to guess loses his nerve and leaves early,
  and leans to his side first; one who reads the ball waits, and then sees it a little sooner.
- **The save is a swipe** toward where the ball goes, once per kick. In the air the gloves still move half a metre. A dive before the kick shows: the phone then shoots at the other side.
  The kicker's run leans to the side he shoots at about four times in five.
- **The phone** gets better from the first kick to the fifth: its goalkeeper is faster and leans to the side the player went to before; its shots are harder.
- **Points, 100 at most**, against the phone: a goal 7, into a top corner («¡Golazo!») 10, a save 10. What the phone sends wide or to the post gives nothing, and sudden death decides the
  winner without points. Table `penalties`; a tie goes to whoever took less time.

## The simulation (`flight.js`)

- A shot is four numbers, `{ x, z, v, c }`, and the play moves in steps of 1/240 s, so the same shot ends the same on any phone. That is what lets one person's shot be seen and saved by
  another, now on one phone and later on two.
- What the eye sees is what the ball meets: the gloves, arms, trunk and legs drawn are the ones tested. A ball can be held, parried, or only grazed and still go in; posts and bar are round; the net gives and holds.
- **The goal is 6.4 m wide, not 7.32**, so that it is bigger on an upright phone. Its height, the spot and the players are real.
- **Time runs at 0.55 while the player keeps goal:** a real penalty takes half a second, less than it takes to see it and move a finger. It also stops for a moment when he touches it.
- **The balance** is printed by `engine.test.mjs`, with a hand that aims worse the harder it kicks: down the middle about half go in whatever the speed; near a post, a soft one is
  saved about half the time and a hard one almost never. A person who reads the ball in 0.34 s saves about half.

## The picture (`scene.js`, `shaders.js`, `body.js`)

- From Derrape, shared in `public/assets/js/stage3d/`: meshes, matrices and the shader loader (`gl3d.js`), the noise and the governor that steps the quality down (`realism.js`) and the articulated crowd (`people.js`);
  editing those files changes both games. The recorded applause is Derrape's `sounds/stand.mp3`.
- New here: two footballers of thirteen bones with arms that reach for a place, kits with a number, gloves and faces; floodlights with two shadows each; a pitch with stripes, painted lines and blades of
  grass; a net that is pushed out; lit boards with the site's name; a second tier and a far side painted by formula, with the flashes of phones.
- Three levels of quality, down to one with no shadows, grass or glow, and a last one with no crowd for what can hardly draw (`keepUp` in `scene.js`: Derrape's governor takes a frame of over 250 ms for a pause, so the
  slowest phones never stepped down). `?quality=0…2` holds one (for tests and pictures).
- The camera moves little: a small lean after the kick, and along with the goalkeeper as he dives.
- The kits are invented: no crest, team or player.

## Modos

- `cpu`: against the phone, for points. `local`: two people on one phone. Whoever kicks sees the ball leave and nothing else; the phone goes to the other one, who sees that same shot come and saves it, and
  then kicks, so it changes hands once per kick (C-9). The winner counts for whoever is signed in under that name.
- **Two phones: not yet** (next step, below).

## Flujo

Cover (a shootout plays itself on the stage) → setup (only for two: the names) → play → result. The first kick and the first save on a phone show a finger that does the gesture. Leaving asks first and stops
the time; a page hidden in the middle of a kick starts that kick again.

## Protocolo de mensajes

None: one phone, no room. The match is saved after every kick and every shot handed over (`createSessionStore`, C-6), with the seed of the phone's choices, so leaving does not roll them again.
`localStorage` `juegos-de-salon:penalties:record-solo` keeps the best score and what the phone was taught (`kicked`, `saved`).

## Archivos

- `rules.js` texts and kits · `engine.js` the shootout and the phone's choices · `flight.js` the ball and the goalkeeper · `gesture.js` the finger · `body.js` the footballer's mesh, skeleton and poses: all pure, tested by `engine.test.mjs`.
- `scene.js`, `shaders.js` the picture · `audio.js` the sound · `game.js` the screens and the loop · `style.css` only its own, on the tokens.
- `tools/e2e/penalties/game.mjs` plays it with a real finger, `languages.mjs` every screen in three languages. Hook: `window.__penalties`.

## What comes next, if the owner likes it

1. The owner's numbers: points, whether saving feels fair, and how smooth it is on their phone.
2. **Two phones** in a room (`room-flow.js`): send the four numbers, play them on the other phone, send back how it ended.
3. Rivals that get harder (a cup of three matches), and Uno al día with the same five rivals for everybody.

## Excepciones a los cánones

- **C-5:** no two-phone room yet: a shot is four numbers and already plays again on another phone, so the room is the next step once the kick and the save are settled in the lab.
