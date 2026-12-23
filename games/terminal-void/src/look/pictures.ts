import type { AreaPicture, EnemyPicture, RacePicture } from "@terminal-void/look";
import type { EnemyKey, RaceKey } from "../constants";
import type { AreaKey } from "../world";
import bootSector from "./assets/backgrounds/boot_sector.webp";
import deepNet from "./assets/backgrounds/deep_net.webp";
import kernelAbyss from "./assets/backgrounds/kernel_abyss.webp";
import ghoul from "./assets/monsters/ghoul.webp";
import goblin from "./assets/monsters/goblin.webp";
import goblinMinion from "./assets/monsters/goblin_minion.webp";
import kobold from "./assets/monsters/kobold.webp";
import ogre from "./assets/monsters/ogre.webp";
import orc from "./assets/monsters/orc.webp";
import skeleton from "./assets/monsters/skeleton.webp";
import slime from "./assets/monsters/slime.webp";
import troll from "./assets/monsters/troll.webp";
import wight from "./assets/monsters/wight.webp";
import wolf from "./assets/monsters/wolf.webp";
import dwarfFace from "./assets/races/dwarf.webp";
import elfFace from "./assets/races/elf.webp";
import humanFace from "./assets/races/human.webp";
import orcFace from "./assets/races/orc.webp";

const areas: Record<AreaKey, AreaPicture> = {
  boot_sector: { src: bootSector, focus: "50% 50%" },
  // The cathedral and the throne are right of the center.
  deep_net: { src: deepNet, focus: "68% 50%" },
  kernel_abyss: { src: kernelAbyss, focus: "68% 50%" },
};

const enemies: Record<EnemyKey, EnemyPicture> = {
  slime: { src: slime, height: 0.55 },
  goblin_minion: { src: goblinMinion, height: 0.6 },
  goblin: { src: goblin, height: 0.75 },
  kobold: { src: kobold, height: 0.6 },
  wolf: { src: wolf, height: 0.62 },
  orc: { src: orc, height: 0.9 },
  skeleton: { src: skeleton, height: 0.85 },
  ghoul: { src: ghoul, height: 0.85 },
  ogre: { src: ogre, height: 1 },
  troll: { src: troll, height: 1 },
  wight: { src: wight, height: 1 },
};

const races: Record<RaceKey, RacePicture> = {
  human: { src: humanFace },
  dwarf: { src: dwarfFace },
  elf: { src: elfFace },
  orc: { src: orcFace },
};

export const PICTURES = { areas, enemies, races };
