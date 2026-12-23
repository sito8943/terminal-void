import type { StoryTexts } from "@terminal-void/look";

export const story: StoryTexts = {
  "game.waiting": () => "El vacío de la terminal te estaba esperando.",
  "explore.surprise.1": () => "¡Algo salta sobre ti desde la oscuridad!",
  "explore.battle.1": () => "Una sombra se mueve entre las líneas de código...",
  "explore.battle.2": () => "Hay algo hostil más adelante. Aún no te ha visto.",
  "explore.treasure.1": () => "Tu pie golpea algo duro en el vacío...",
  "explore.treasure.2": () => "¡Es un cofre del tesoro escondido!",
  "explore.nothing.1": () => "Caminas hacia el vacío de la terminal...",
  "explore.nothing.2": () => "El aire huele a circuitos quemados.",
  "explore.nothing.3": () => "No pasa nada. Por ahora.",
  "boss.intro.1": () => "La última puerta se cierra detrás de ti. En el trono, un cadáver coronado abre los ojos.",
  "boss.intro.2": () => "«Todo proceso termina aquí. El tuyo también.»",
  "boss.appears": ({ enemy }) => `¡${enemy} se levanta!`,
  "boss.loot": ({ weapon }) => `Algo brilla en el trono vacío: ¡${weapon}! Está en tu bolsa: equipa el arma desde el inventario.`,
  "boss.ending.1": () => "La corona cae y rueda por los escalones. Por primera vez, el Abismo del Kernel guarda silencio.",
  "boss.ending.2": () => "Uno a uno, los procesos atrapados se liberan. Las luces se encienden, sala tras sala, hasta el borde del vacío.",
  "boss.ending.3": ({ hero }) => `En una vieja terminal aparece una sola línea: «proceso tumulario terminado por ${hero}».`,
  "boss.title": () => "Desde hoy te conocen como Cazatumularios.",
  "boss.after": () => "El cursor sigue parpadeando. El vacío sigue ahí fuera, y puedes seguir explorándolo.",
  "camp.made": () => "Montas el campamento. El fuego crepita en el vacío.",
};
