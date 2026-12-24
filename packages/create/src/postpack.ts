import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { CREATE_DIR, PACKED_TEMPLATE } from "./constants";

rmSync(PACKED_TEMPLATE, { recursive: true, force: true });
rmSync(resolve(CREATE_DIR, "dist"), { recursive: true, force: true });
