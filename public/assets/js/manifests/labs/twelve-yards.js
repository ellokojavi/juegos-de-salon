// Generated from game.json by node tools/generators/manifests.mjs: do not edit by hand.
export default {
  "id": "twelve-yards",
  "path": "labs/twelve-yards/",
  "emoji": "⚽",
  "name": {
    "es": "Once pasos",
    "en": "Twelve Yards",
    "pt": "Onze metros"
  },
  "tagline": {
    "es": "Una tanda de penales: cinco tiros para meterla y cinco para atajar, en un estadio lleno.",
    "en": "A penalty shootout: five kicks to score and five to save, in a full stadium.",
    "pt": "Uma disputa de pênaltis: cinco chutes para marcar e cinco para defender, num estádio lotado."
  },
  "keywords": {
    "es": [
      "penales",
      "fútbol",
      "arquero",
      "gol",
      "tanda"
    ],
    "en": [
      "penalties",
      "soccer",
      "football",
      "goalkeeper",
      "shootout"
    ],
    "pt": [
      "pênaltis",
      "futebol",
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
  "memory": "juegos-de-salon:twelve-yards:session",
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
