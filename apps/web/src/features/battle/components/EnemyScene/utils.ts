import { entryOf, type Enemy } from "@terminal-void/engine";
import type { EnemyPicture } from "@terminal-void/look";
import { LOOK } from "@/shared/lib/game";

/** Enemy ids are plain text in the engine: one without a picture is simply not drawn. */
export const imageOf = ({ id }: Enemy): EnemyPicture | undefined => entryOf<EnemyPicture>(LOOK.pictures.enemies, id);
