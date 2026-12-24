import type { TipTexts } from "@/lang/types";

/** Cada uno se muestra una vez, la primera vez que importa. */
export const tips: TipTexts = {
  encounter: "No te han visto. Lucha para ganar XP y oro, o pasa a escondidas para evitar el combate. Puede salir mal.",
  turn: "En cada turno tienes 1 acción (atacar, hechizo o huir) y 1 acción adicional (poción o ciertas habilidades).",
  armor: "Un ataque acierta si un d20 más una bonificación llega a la armadura del objetivo. Fallar es normal.",
  magic: "Los hechizos gastan PM. Los que no tienen precio son gratis. Descansar en el campamento devuelve PM.",
  camp: "Descansar te cura, pero pueden emboscarte, cada vez con más probabilidad. Si caes, despiertas aquí. También puedes guardar la partida.",
  level: "Nivel nuevo: más PV máximos. Personaje, en el campamento, muestra tus números.",
};
