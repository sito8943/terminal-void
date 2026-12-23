import { rmSync } from "node:fs";
import { PACKED_TEMPLATE } from "./constants.mjs";

rmSync(PACKED_TEMPLATE, { recursive: true, force: true });
