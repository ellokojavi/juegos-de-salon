# 🥂 The New Year's cup, 29 to 31 December 2026

The memory of the campaign (the owner, 2026-12-22): a three-day La Copa open to everyone, its splash, its images and the outreach plan. It is also the first test of a bigger idea, that La Copa
grows when each group starts its next cup.

## The two cups

**The open one is the campaign** (the owner, 2026-12-22: "para que todos quienes quieran integrar se agreguen y no sea
simplemente un grupo de amigos"); the group one is a second link, for whoever wants their own.

| | Open | A group's |
|---|---|---|
| Link | `https://juegosdesalon.cl/cup/?new-year` | `https://juegosdesalon.cl/cup/?create=new-year` |
| Created | once, by the owner, at `/cup/?create=new-year-open`, **before the splash goes on**: its button leads nowhere until then | by each group's admin |
| Players | up to 60 | up to 20 |
| Points a day | 50, 45, 41, 38, 36, then one less a place, to 1: with 10-8-6…1 everyone from the 8th down would tie | 10-8-6-5-4-3-2-1 |
| Strangers | no comments between players, no «Al descenso», «Ya jugaron 25 de 45» instead of the names, and the join screen says everyone will see your name | as always |
| Closes | midnight in Chile | midnight in the zone its admin picks |

Both ([`public/cup/presets.js`](../../public/cup/presets.js)): 29 🐤 Aletazo, 30 ☀️ Tango, 31 🥷 Shinobi (the owner chose Aletazo over ¿Dónde queda? on creating the cup, 2026-12-22),
and most people who start them finish. A normal 3-day cup otherwise (D-438): no final, wildcard on any day, day of grace on the
29th and the 30th, none on the 31st, sign-up open until the 31st starts. `&from=<channel>` marks a link.

## The pieces

| Piece | File |
|---|---|
| Splash `new-year-cup` | [`../splash/campaigns/new-year-cup/`](../splash/campaigns/new-year-cup/) |
| Post 1080×1350, Spanish and English | [`output/new-year-cup-post-es.jpg`](output/new-year-cup-post-es.jpg), [`output/new-year-cup-post-en.jpg`](output/new-year-cup-post-en.jpg) |
| Story 1080×1920, Spanish and English | [`output/new-year-cup-story-es.jpg`](output/new-year-cup-story-es.jpg), [`output/new-year-cup-story-en.jpg`](output/new-year-cup-story-en.jpg) |

Rebuild: `capture.mjs` (the games' screens, with the site served), then `build.mjs`.

## Outreach

**The site invites, not the messages** (the owner, 2026-12-22: "enviar mensajes a través de social media o WhatsApp es un método secundario, ya que muy poca gente lo hará. Conviene invitar a cada persona que entra"). From noon on December 25 in Chile to December 30, whoever comes in
and is not in the cup meets it in five places and the splash ([`public/assets/js/open-cup.js`](../../public/assets/js/open-cup.js), flag `open-cup-invite`; preview with a lab key: `/?invite=demo`):

| Place | What it shows | Its counters (`splash/invite-<place>`) |
|---|---|---|
| La Copa's card on the home page | «Copa abierta de Año Nuevo: entra con o sin grupo. Ya hay 12 inscritos.» and «🏆 Entrar»; not on a card that already opens a day of your own cup | `home` |
| Under the result of a game played on its own | the gold ticket, in place of Uno al día's while it lasts, twice a day per phone at most | `result` |
| The first-visit welcome | «🥂 Entrar a la copa abierta» under the yellow button | `welcome` |
| La Copa's entrance | the gold ticket under your cups and the code box | `cup` |
| The board of another cup | the gold ticket under the days | `board` |

All of it, the splash too, asks one question first (`openCup()`): is it noon on December 25 in Chile to December 30, does the cup exist, is sign-up open, is there room, is this person not in it yet. So it starts and ends on its own, and nothing shows before the owner creates the cup.

**One message stays:** number 1, to the nine people who already created a cup, since each may bring a group. The rest (groups, stories, r/chile) is optional.
**Not used:** the hola@ addresses, which people gave to get an answer about their feedback, and a push to every subscriber, which nobody signed up for. A cup's own notifications go out as always to whoever turned them on.

| Day | What | Who does it |
|---|---|---|
| 22–23 Dec | Review; the PR goes live with the splash off | owner |
| Done on the 22nd | **Create the open cup** at `/cup/?create=new-year-open` | owner |
| Fri 25 | At noon in Chile (07:00 Pacific), the site starts inviting, on its own | |
| Sat 26 | Message 1, one by one | owner |
| Sun 27 | Messages 2 and 3, optional | owner |
| Mon 28 | Message 4 and the Reddit post, optional | owner |
| Tue 29 | The cup starts, at 19:00 Pacific on the 28th (midnight in Chile) | on its own |
| Wed 30 | Message 5: last day to join. Sign-up and every invitation end at 19:00 Pacific | owner |
| Thu 31 | Message 6: play before dinner | owner |
| Fri 1 Jan | The podium and message 7, the rematch | owner |
| Mon 4 Jan | The numbers below, written here | a session |

Every day the owner looks at the names that joined: Administrar takes out one that offends.

### 1 · A quienes ya armaron una copa

*Sáb 26 dic, uno por uno*

> ¡Hola! Armaste una copa en Juegos de Salón y quería invitarte a la última del año 🥂
>
> Es abierta: entra quien quiera, del 29 al 31 de diciembre. Un juego por día y el podio la medianoche del 31. Trae a tu gente:
>
> 🔗 https://juegosdesalon.cl/cup/?new-year&from=ny-admins
>
> ¿Prefieres una solo para tu grupo? Acá queda casi lista:
>
> 🔗 https://juegosdesalon.cl/cup/?create=new-year&from=ny-admins

### 2 · A tus grupos

*Dom 27 dic*

> 🥂 ¿Quién gana el último torneo del año?
>
> Hay una copa abierta de tres días, un juego por día, unos minutos cada uno:
>
> 🐤 29: Aletazo
> ☀️ 30: Tango
> 🥷 31: Shinobi
>
> A la medianoche del 31 hay podio. Entra quien quiera, es gratis y no hay que instalar nada:
>
> 🔗 https://juegosdesalon.cl/cup/?new-year&from=ny-whatsapp

### 3 · Estado de WhatsApp e historia de Instagram

*Dom 27 y lun 28 dic, con la imagen vertical*

> La última copa del año está abierta 🏆 Entra quien quiera.
>
> 🔗 https://juegosdesalon.cl/cup/?new-year&from=ny-story

### 4 · La víspera

*Lun 28 dic, 20:00 de Chile (15:00 Pacífico)*

> 🏆 Mañana parte la copa abierta de Año Nuevo.
>
> ¿Ya entraste? Puedes entrar hasta el 30, pero no dejes que el resto te saque ventaja 😏
>
> 🔗 https://juegosdesalon.cl/cup/?new-year&from=ny-whatsapp

### 5 · Último día para entrar

*Mié 30 dic, mediodía de Chile*

> ⏳ Último día para entrar a la copa: la inscripción se cierra hoy a medianoche.
>
> Si ayer no jugaste, todavía puedes jugar hoy el juego del 29.
>
> 🔗 https://juegosdesalon.cl/cup/?new-year&from=ny-whatsapp

### 6 · El último día

*Jue 31 dic, mediodía de Chile*

> 🥷 Hoy se define la copa. Son un par de minutos: juega antes de la cena, porque se cierra a medianoche y no hay día de gracia.
>
> Si te falta el del 30, también puedes jugarlo hoy.

### 7 · El podio

*Vie 1 ene, con «Compartir el resumen» del podio*

> ¡Feliz año! 🥂 Ya tenemos campeón. ¿Quién arma la revancha con su grupo?
>
> 🔗 https://juegosdesalon.cl/cup/?from=ny-revancha

### Mensaje 2 en inglés

*Para grupos que hablan inglés*

> 🥂 Who wins the last tournament of the year?
>
> There is an open three-day cup, one game a day, a few minutes each:
>
> 🐤 29th: Flap
> ☀️ 30th: Tango
> 🥷 31st: Shinobi
>
> The podium is at midnight on the 31st, Chile time. Anyone can join, it's free and there is nothing to install:
>
> 🔗 https://juegosdesalon.cl/cup/?new-year&lang=en&from=ny-whatsapp

### r/chile

*Mon 28 Dec, 15:00 Pacific, with the Spanish post image. Read the sidebar that day.*

**Copa abierta de Año Nuevo: tres días, un juego por día, gratis y entra quien quiera**

> Lo hice yo: Juegos de Salón es un sitio chileno de juegos cortos para el celular, gratis, sin instalar nada y sin publicidad.
>
> Para cerrar el año dejé una copa abierta. Del 29 al 31 todos jugamos lo mismo: un pájaro que vuela entre aros y muros, una grilla de soles y lunas, y un ninja que cruza abismos con un palo. A la medianoche del 31 sale el podio.
>
> Se entra con un nombre y un PIN, sin correo, hasta el 30: https://juegosdesalon.cl/cup/?new-year&from=reddit-chile
>
> Caben 60. Si juegan, cuéntenme qué les faltó.

## How we will know

| Number | Before | It worked if |
|---|---|---|
| Players in the open cup | the biggest cup ever had 12 | 20 (about 40 people play in a week, and the site only reaches who comes) |
| Names never seen in a cup before | | 10 |
| Finish the third day | 55% play day 7 of a 7-day cup | 60% (strangers owe nobody a game) |
| Another cup created by 10 January by someone who played it | | 3 |

Each channel is counted by its `from` (`ny-admins`, `ny-whatsapp`, `ny-story`, `reddit-chile`, `ny-revancha`) in the panel's
traffic, and the splash in 📣 Campaigns.

## History

- **2026-12-22:** made at the owner's request; the splash is off until the owner turns it on.
- **2026-12-22, open to everyone:** the owner asked for one cup anybody can join; it became the campaign and the group link stayed as the second option.
- **2026-12-22, the site invites:** the five places and the splash's own check, at the owner's request.
- **2026-12-22, created:** the owner created the open cup, «Copa Año Nuevo Juegos de Salón», with 🐤 Aletazo on the 29th; the clip, the images, the messages and the group link follow it. The invitations and the splash are on, and start by themselves at noon on the 25th in Chile (the owner's hour: right after Christmas morning).
- **2026-12-23, a prize:** the champion gets a one-of-a-kind achievement, «Campeón de Año Nuevo», with its own window (the owner's ask; flag `year-cup-prize`).
