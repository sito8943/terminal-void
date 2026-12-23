import { entryOf, type Name } from "@terminal-void/engine";
import type { AnyFeatureTexts, ContentTexts } from "./types";

/** The words of the feature a message names. */
export const featureTexts = (all: ContentTexts["features"], feature: Name): AnyFeatureTexts | undefined =>
  typeof feature === "string" ? undefined : entryOf<AnyFeatureTexts>(all, feature.id);
