import type { EnemyKey } from "@terminal-void/engine";
import ghoul from "../../assets/monsters/ghoul.webp";
import goblin from "../../assets/monsters/goblin.webp";
import goblinMinion from "../../assets/monsters/goblin_minion.webp";
import kobold from "../../assets/monsters/kobold.webp";
import ogre from "../../assets/monsters/ogre.webp";
import orc from "../../assets/monsters/orc.webp";
import skeleton from "../../assets/monsters/skeleton.webp";
import slime from "../../assets/monsters/slime.webp";
import troll from "../../assets/monsters/troll.webp";
import wight from "../../assets/monsters/wight.webp";
import wolf from "../../assets/monsters/wolf.webp";
import type { EnemyImage } from "./types";

export const ENEMY_IMAGES: Record<EnemyKey, EnemyImage> = {
  slime: { src: slime, height: "h-[55%]" },
  goblin_minion: { src: goblinMinion, height: "h-[60%]" },
  goblin: { src: goblin, height: "h-[75%]" },
  kobold: { src: kobold, height: "h-[60%]" },
  wolf: { src: wolf, height: "h-[62%]" },
  orc: { src: orc, height: "h-[90%]" },
  skeleton: { src: skeleton, height: "h-[85%]" },
  ghoul: { src: ghoul, height: "h-[85%]" },
  ogre: { src: ogre, height: "h-full" },
  troll: { src: troll, height: "h-full" },
  wight: { src: wight, height: "h-full" },
};
