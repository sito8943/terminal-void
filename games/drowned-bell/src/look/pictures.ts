import type { AreaPicture, EnemyPicture } from "@terminal-void/look";
import type { EnemyKey } from "../constants";
import type { AreaKey } from "../world";
import bellTrench from "./assets/backgrounds/bell_trench.svg";
import floodedVillage from "./assets/backgrounds/flooded_village.svg";
import drownedSailor from "./assets/monsters/drowned_sailor.svg";
import kelpStrangler from "./assets/monsters/kelp_strangler.svg";
import needleFish from "./assets/monsters/needle_fish.svg";
import reefCrab from "./assets/monsters/reef_crab.svg";
import sexton from "./assets/monsters/sexton.svg";

const areas: Record<AreaKey, AreaPicture> = {
  flooded_village: { src: floodedVillage, focus: "50% 50%" },
  // The bell is right of the center.
  bell_trench: { src: bellTrench, focus: "66% 50%" },
};

const enemies: Record<EnemyKey, EnemyPicture> = {
  reef_crab: { src: reefCrab, height: 0.5 },
  needle_fish: { src: needleFish, height: 0.45 },
  drowned_sailor: { src: drownedSailor, height: 0.85 },
  kelp_strangler: { src: kelpStrangler, height: 0.95 },
  sexton: { src: sexton, height: 1 },
};

export const PICTURES = { areas, enemies };
