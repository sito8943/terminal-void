import type { Enemy } from "@terminal-void/engine";
import { ENEMY_IMAGES } from "./constants";
import type { EnemyImage } from "./types";

/** Enemy ids are plain text in the engine: one without a picture is simply not drawn. */
export const imageOf = ({ id }: Enemy): EnemyImage | undefined => (ENEMY_IMAGES as Record<string, EnemyImage | undefined>)[id];
