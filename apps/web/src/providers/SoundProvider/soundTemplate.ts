import { createSoundTemplate } from "sito-sound-provider";
import type { SoundKey } from "../../lib/effects";

export const { SoundTemplateProvider, useSound } = createSoundTemplate<SoundKey>();
