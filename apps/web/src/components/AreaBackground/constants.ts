import type { AreaKey } from "@terminal-void/engine";
import bootSector from "../../assets/backgrounds/boot_sector.webp";
import deepNet from "../../assets/backgrounds/deep_net.webp";
import kernelAbyss from "../../assets/backgrounds/kernel_abyss.webp";
import type { AreaImage } from "./types";

export const AREA_IMAGES: Record<AreaKey, AreaImage> = {
  boot_sector: { src: bootSector, focus: "object-center" },
  // The cathedral and the throne are right of the center.
  deep_net: { src: deepNet, focus: "object-[68%_50%]" },
  kernel_abyss: { src: kernelAbyss, focus: "object-[68%_50%]" },
};
