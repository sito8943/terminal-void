import { rmSync } from "node:fs";
import { PACKED_TEMPLATE, STARTER_SOURCE } from "./constants";
import { copyStarter } from "./template";

rmSync(PACKED_TEMPLATE, { recursive: true, force: true });
copyStarter(STARTER_SOURCE, PACKED_TEMPLATE);
