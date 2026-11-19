import type { ContentTexts } from "../types";

export const content: ContentTexts = {
  enemies: { slime: "Limo", goblin: "Goblin", wolf: "Lobo", orc: "Orco" },
  weapons: {
    unarmed: "Desarmado",
    dagger: "Daga",
    sword: "Espada",
    bow: "Arco",
    staff: "Bastón",
    axe: "Hacha",
    war_hammer: "Martillo de guerra",
  },
  items: { potion: { name: "Poción", description: "Restaura 4d6+16 PV." } },
  classes: { warrior: "Guerrero", hunter: "Cazador", rogue: "Pícaro" },
};
