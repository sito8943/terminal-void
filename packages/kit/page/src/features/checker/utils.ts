import { placeOf } from "@/lang";
import type { Problem } from "@/shared/lib";

/** The group of the game a problem belongs to. */
export const groupOf = ({ where }: Problem) => placeOf(where.split(".").slice(2)).group;
