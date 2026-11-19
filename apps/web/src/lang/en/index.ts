import type { Locale } from "../types";
import { content } from "./content";
import { messages } from "./messages";
import { feedback, ui } from "./ui";

export const en: Locale = { ui, feedback, messages, content };
