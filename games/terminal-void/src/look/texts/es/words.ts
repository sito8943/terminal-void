import type { GameWords } from "@terminal-void/look";

export const words: GameWords = {
  ui: {
    titles: { title: "Bienvenido al Vacío de la Terminal" },
    settings: {
      firstSpeed: {
        title: "¿A qué velocidad habla el vacío?",
        sample: (speed) => `Un cursor parpadea en la oscuridad. Algo te responde, letra a letra. (${speed})`,
      },
      kinds: { check: "Pruebas" },
    },
    update: {
      story: ["Mientras jugabas, alguien reconstruyó el vacío.", "La versión nueva ya está en tu dispositivo."],
      steps: (hero) => [...(hero ? [`Guardando a ${hero}... OK`] : []), "Deteniendo procesos viejos... OK", "Despertando a los demonios... OK", "Reiniciando el vacío..."],
    },
    terminal: { goodbye: "Tu partida queda guardada. Nos vemos en el vacío." },
    lines: {
      nameStory: ["Un nuevo héroe entra en el vacío de la terminal...", "¿Cómo te llamas?"],
      raceStory: ["El vacío recuerda cada linaje...", "Elige de dónde vienes."],
      classStory: ["Cada héroe recorre un camino distinto...", "Elige bien: tu clase define cómo creces."],
      bossNear: "Una voz fría susurra tras la próxima puerta. Algo poderoso espera ahí: prepárate antes de entrar.",
      reactionsDetail: "El Escudo aparece solo cuando evita un golpe, por 2 PM",
    },
  },
  feedback: {
    updated: () => "El vacío ha sido reconstruido. Estás en la versión nueva.",
  },
};
