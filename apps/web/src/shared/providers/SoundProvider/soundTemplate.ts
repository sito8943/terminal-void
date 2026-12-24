import { createSoundTemplate } from "sito-sound-provider";
import type { SoundKey } from "@/shared/lib/effects";

export const { SoundTemplateProvider, useSound } = createSoundTemplate<SoundKey>();
