# 🥂 The New Year's cup, 29 to 31 December 2026

The memory of the campaign (the owner, 2026-12-22): a three-day La Copa that any group can create with a
few taps, its splash, its images and the outreach plan. It is also the first test of a bigger idea, that La Copa
grows when each group starts its next cup.

## The cup

| | |
|---|---|
| Link | `https://juegosdesalon.cl/cup/?create=new-year` (add `&from=<channel>`), the create screen filled in: [`public/cup/presets.js`](../../public/cup/presets.js) |
| Days | 29 📍 ¿Dónde queda?, 30 ☀️ Tango, 31 🥷 Shinobi: one of geography, one of logic, one of skill, and most people who start them finish |
| Rules | a normal 3-day cup (D-438): no final, wildcard on any day, day of grace on the 29th and the 30th, none on the 31st; sign-up open until the 31st starts; everything can be changed before creating it |
| Its life | from the 30th, where the player is, the link opens La Copa's entrance |

## The pieces

| Piece | File |
|---|---|
| Splash `new-year-cup` | [`../splash/campaigns/new-year-cup/`](../splash/campaigns/new-year-cup/) |
| Post 1080×1350, Spanish and English | [`output/new-year-cup-post-es.jpg`](output/new-year-cup-post-es.jpg), [`output/new-year-cup-post-en.jpg`](output/new-year-cup-post-en.jpg) |
| Story 1080×1920, Spanish and English | [`output/new-year-cup-story-es.jpg`](output/new-year-cup-story-es.jpg), [`output/new-year-cup-story-en.jpg`](output/new-year-cup-story-en.jpg) |

Rebuild: `capture.mjs` (the games' screens, with the site served), then `build.mjs`.

## Outreach

Who, in order: the people who already created a cup (they bring a whole group each), the owner's own groups,
WhatsApp status and stories, and r/chile only if the owner's account already takes part there
([channel rules](../reddit-chile/channels.md)). **Not used:** the hola@ addresses, which people gave to get an
answer about their feedback, and a push to every subscriber, which nobody signed up for. A cup's own
notifications go out as always to whoever turned them on.

| Day | What | Who does it |
|---|---|---|
| 22–23 Dec | Review the splash and the images; the PR goes live with the splash off | owner |
| 24–25 Dec | Nothing: it is Christmas | |
| Sat 26 | Splash on, first in the queue. Message 1, one by one | owner |
| Sun 27 | The owner's own cup is created; messages 2 and 3 | owner |
| Mon 28 | Message 4, 15:00 Pacific (20:00 in Chile); the Reddit post, if it goes | owner |
| Tue 29 | The cups start; the splash ends at 19:00 Pacific, midnight in Chile | on its own |
| Wed 30 | Message 5: last day to join | each cup's admin |
| Thu 31 | Message 6: play before dinner | each cup's admin |
| Fri 1 Jan | The podium and message 7, the rematch | owner and admins |
| Mon 4 Jan | The numbers below, written here | a session |

### 1 · To people who already ran a cup

*Sat 26 Dec, one by one*

> ¡Hola! Armaste una copa en Juegos de Salón y quería proponerte otra, cortita, para cerrar el año 🥂
>
> Va del 29 al 31 de diciembre: un juego por día y el podio la medianoche del 31. Ya viene lista: ábrela acá, pon tu nombre, créala y te sale el link para invitar a tu grupo:
>
> 🔗 https://juegosdesalon.cl/cup/?create=new-year&from=ny-admins

### 2 · To your own groups

*Sun 27 Dec, with your cup already created*

> 🥂 ¿Quién gana el último torneo del año?
>
> Armé una copa de tres días, un juego por día, unos minutos cada uno:
>
> 📍 29: ¿Dónde queda?
> ☀️ 30: Tango
> 🥷 31: Shinobi
>
> A la medianoche del 31 hay podio.
>
> Es gratis y no hay que instalar nada. Entra acá:
>
> 🔗 (el link de tu copa: botón «Invitar al grupo»)

### 3 · WhatsApp status and Instagram story

*Sun 27 and Mon 28 Dec, with the vertical image*

> Arma la copa de tu grupo antes del 29 🏆
>
> 🔗 https://juegosdesalon.cl/cup/?create=new-year&from=ny-story

### 4 · The day before

*Mon 28 Dec, 15:00 Pacific (20:00 in Chile)*

> 🏆 Mañana parte la Copa de Año Nuevo.
>
> ¿Ya entraste? Puedes entrar hasta el 30, pero no dejes que el resto te saque ventaja 😏
>
> 🔗 (el link de tu copa)

### 5 · Last day to join

*Wed 30 Dec, midday in Chile*

> ⏳ Último día para entrar a la copa: la inscripción se cierra hoy a medianoche.
>
> Si ayer no jugaste, todavía puedes jugar hoy el juego del 29.

### 6 · The last day

*Thu 31 Dec, midday in Chile*

> 🥷 Hoy se define la copa. Son un par de minutos: juega antes de la cena, porque se cierra a medianoche y no hay día de gracia.
>
> Si te falta el del 30, también puedes jugarlo hoy.

### 7 · The podium

*Fri 1 Jan, with the podium's «Compartir el resumen»*

> ¡Feliz año! 🥂 Ya tenemos campeón. ¿Quién arma la revancha?
>
> 🔗 https://juegosdesalon.cl/cup/?from=ny-revancha

### English version of message 2

*For English-speaking groups*

> 🥂 Who wins the last tournament of the year?
>
> I set up a three-day cup, one game a day, a few minutes each:
>
> 📍 29th: Where Is It?
> ☀️ 30th: Tango
> 🥷 31st: Shinobi
>
> The podium is at midnight on the 31st.
>
> It's free and there is nothing to install. Join here:
>
> 🔗 (your cup's link: the “Invite the group” button)

### r/chile

*Mon 28 Dec, 15:00 Pacific, with the Spanish post image. Read the sidebar that day.*

**¿Armamos la última copa del año? Tres días, un juego por día, gratis**

> Lo hice yo: Juegos de Salón es un sitio chileno de juegos cortos para el celular, gratis, sin instalar nada y sin publicidad.
>
> Para estos días dejé lista una copa de tres días. Uno la crea, manda el link a su grupo, y del 29 al 31 todos juegan lo mismo: ubicar ciudades en el globo, una grilla de soles y lunas, y un ninja que cruza abismos con un palo. A la medianoche del 31 sale el podio.
>
> Se arma acá: https://juegosdesalon.cl/cup/?create=new-year&from=reddit-chile
>
> Si la prueban, cuéntenme qué les faltó.

## How we will know

| Number | Before | It worked if |
|---|---|---|
| New Year's cups with 3 or more players | 20 cups created in the last 60 days, 6.4 players each | 6 |
| People who play a day of one | about 40 people play anything in a week | 35 |
| Names never seen in a cup before | | 10 |
| Finish the third day | 55% play day 7 of a 7-day cup | 70% |
| Another cup created by 10 January by someone who played one | | 2 |

Each channel is counted by its `from` (`ny-admins`, `ny-story`, `reddit-chile`, `ny-revancha`) in the panel's
traffic, and the splash in 📣 Campaigns.

## History

- **2026-12-22:** made at the owner's request; the splash is off until the owner turns it on.
