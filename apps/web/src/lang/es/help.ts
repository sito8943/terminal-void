import type { HelpTexts } from "@/lang/types";

/** «Cómo se juega», para quien nunca jugó a un juego de rol. Los números salen de las reglas del juego. */
export const help: HelpTexts = {
  intro: "Elige un tema.",
  topics: {
    dice: {
      title: "Dados",
      lines: () => [
        "El juego tira los dados por ti. Un dado se nombra por sus caras: un d20 da de 1 a 20; un d4, de 1 a 4.",
        "1d4+1: tira un d4 y suma 1. Con un 1 sale 2 y con un 4 sale 5: obtienes de 2 a 5.",
        "2d6: tira dos d6 y súmalos: de 2 a 12.",
        "Las armas muestran su rango, como 1d8 (1–8). Cuando aciertas, tu héroe suma además su bonificación.",
      ],
    },
    attack: {
      title: "Acertar y armadura",
      lines: ({ fumble, crit }) => [
        "Para atacar, el juego tira un d20 y suma tu bonificación de ataque.",
        "Si el total llega a la armadura del enemigo, aciertas. Ejemplo: un 9 con +5 da 14; basta contra Armadura 13.",
        `Un ${fumble === 1 ? "1" : `${fumble} o menos`} en el dado siempre falla. Un ${crit}${crit < 20 ? " o más" : ""} es un golpe crítico: siempre acierta y tira dos veces los dados de daño. Algunas armas y habilidades lo logran con menos.`,
        "Los enemigos te atacan igual. Con más armadura te aciertan menos.",
      ],
    },
    hp: {
      title: "PV y caer",
      lines: ({ goldLost, flee }) => [
        "Los PV (puntos de vida) son tu vida. El daño los quita. Las pociones, descansar y algunas habilidades o hechizos los devuelven.",
        `Con 0 PV caes. Despiertas con todos tus PV en tu último campamento (o donde empezaste)${goldLost ? `, con un ${goldLost}% menos de oro` : ""}.`,
        "Conservas tu nivel, tu XP y tus cosas.",
        `Si un combate es demasiado difícil, huye. Gasta tu acción y sale bien con ${flee} o más en un d20.`,
      ],
    },
    turn: {
      title: "Tu turno",
      lines: () => [
        "Los combates van por turnos. Primero todos tiran iniciativa, que decide quién va antes.",
        "En cada turno tienes una acción y una acción adicional.",
        "Acción: atacar, lanzar un hechizo o huir.",
        "Acción adicional: beber una poción o usar ciertas habilidades. Unas pocas no gastan nada.",
        "Reacción: una defensa que tienen algunos héroes. Actúa sola cuando un enemigo ataca.",
        "Cuando no queda nada por hacer, el turno pasa solo. También puedes elegir Terminar turno.",
      ],
    },
    advantage: {
      title: "Ventaja",
      lines: ({ advantageDice, advantageBonus }) => [
        ...(advantageBonus > 0
          ? [`Ventaja: suma ${advantageBonus} al d20.`, `Desventaja: resta ${advantageBonus} al d20.`]
          : advantageDice === 2
            ? ["Ventaja: tira dos d20 y quédate con el mayor. Con 6 y 15, usas el 15.", "Desventaja: tira dos d20 y quédate con el menor. Con 6 y 15, usas el 6."]
            : [`Ventaja: tira ${advantageDice} d20 y quédate con el mayor.`, `Desventaja: tira ${advantageDice} d20 y quédate con el menor.`]),
        "Algunas habilidades dan ventaja, y atacar a un enemigo dormido también.",
        "Quien es sorprendido tira iniciativa con desventaja: tú en una emboscada que no ves venir, o los enemigos si atacas primero.",
      ],
    },
    magic: {
      title: "Magia y PM",
      lines: ({ sureSpells, reactionSpells }) => [
        "Los hechizos gastan PM (puntos de magia). El precio está junto a cada hechizo. Los que no cuestan nada se pueden usar siempre.",
        "Lanzar un hechizo gasta tu acción.",
        `Algunos hechizos tiran para atacar, como un arma. Con otros el enemigo tira para resistir: entonces recibe la mitad del daño, o nada le afecta.${sureSpells ? " Algunos nunca fallan." : ""}`,
        ...(reactionSpells ? ["Algunos funcionan solos en el turno de los enemigos y gastan PM. En combate puedes desactivar las reacciones para ahorrarlos."] : []),
        "Descansar en el campamento devuelve PM.",
      ],
    },
    camp: {
      title: "Acampar y descansar",
      lines: ({ firstRisk, maxRisk, perfect }) => [
        "Elige Acampar y luego Descansar para recuperar PV (y PM, si tienes magia).",
        `Pueden emboscarte mientras duermes: ${firstRisk}% en el primer descanso, más cada vez, hasta ${maxRisk}%.`,
        "Una emboscada es un combate: no te curas y pierdes el campamento.",
        `Con un ${perfect} en el d20 duermes de maravilla y lo recuperas todo.`,
        "Donde acampaste por última vez es donde despiertas si caes.",
        "En el campamento también puedes guardar la partida.",
      ],
    },
    levels: {
      title: "Niveles y XP",
      lines: ({ maxLevel }) => [
        "Cada enemigo que vences te da XP (experiencia) y oro en cuanto cae. La XP es tuya aunque después huyas o caigas.",
        "Con suficiente XP subes de nivel: más PV (y PM, si tienes magia) y, en algunos niveles, mejores números y habilidades o hechizos nuevos.",
        "Un nivel nuevo suma los PV extra, pero no te cura del todo.",
        `En Personaje ves cuánta XP te falta. El nivel más alto es ${maxLevel}.`,
      ],
    },
  },
};
