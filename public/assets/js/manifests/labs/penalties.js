// Generated from game.json by node tools/generators/manifests.mjs: do not edit by hand.
export default {
  "id": "penalties",
  "path": "labs/penalties/",
  "emoji": "⚽",
  "name": {
    "es": "Penales",
    "en": "Penalties",
    "pt": "Pênaltis"
  },
  "tagline": {
    "es": "Cinco tiros para meterla y cinco para atajar, en un estadio lleno.",
    "en": "Five kicks to score and five to save, in a full stadium.",
    "pt": "Cinco chutes para marcar e cinco para defender, num estádio lotado."
  },
  "keywords": {
    "es": [
      "fútbol",
      "penal",
      "arquero",
      "gol",
      "tanda"
    ],
    "en": [
      "soccer",
      "football",
      "goalkeeper",
      "goal",
      "shootout"
    ],
    "pt": [
      "futebol",
      "pênalti",
      "goleiro",
      "gol",
      "chute"
    ]
  },
  "players": {
    "min": 1,
    "max": 2
  },
  "duration": "3–5",
  "tipos": [
    "logic"
  ],
  "labs": true,
  "available": false,
  "modes": [
    "cpu",
    "local"
  ],
  "ai": true,
  "memory": "juegos-de-salon:penalties:session",
  "languages": [
    "es",
    "en",
    "pt"
  ],
  "firebasePaths": [],
  "canonExceptions": [
    {
      "canon": "C-5",
      "why": "no two-phone room yet: a shot is four numbers and already plays again on another phone, so the room is the next step once the kick and the save are settled in the lab"
    }
  ]
};
