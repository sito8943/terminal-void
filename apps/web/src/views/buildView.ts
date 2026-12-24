import type { GameState } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS, type Screen } from "../lib/screens";
import type { Hero } from "../lib/session/types";
import { DEFAULT_SETTINGS, type DiceVisibility, type Preferences } from "../lib/settings";
import { BATTLE_ROOT } from "./constants";
import { autoSaveView } from "./autoSaveView";
import { battleView } from "./battleView";
import { boughtView } from "./boughtView";
import { campView } from "./campView";
import { characterView } from "./characterView";
import { classView } from "./classView";
import { creditsView } from "./creditsView";
import { diceDetailsView } from "./diceDetailsView";
import { encounterView } from "./encounterView";
import { genderView } from "./genderView";
import { confirmDeleteView, deleteHeroView, heroesView } from "./heroesView";
import { helpView } from "./helpView";
import { inventoryView } from "./inventoryView";
import { logView } from "./logView";
import { mapView } from "./mapView";
import { menuView } from "./menuView";
import { nameView } from "./nameView";
import { raceView } from "./raceView";
import { settingsView } from "./settingsView";
import { shopView } from "./shopView";
import { skillsView } from "./skillsView";
import { spellsView } from "./spellsView";
import { textSpeedView } from "./textSpeedView";
import { titleView } from "./titleView";
import type { BattleMenu, HelpPlace, ScreenView } from "./types";

/** What only some screens need. */
interface ViewExtras {
  draftRace?: string;
  draftGender?: string;
  mapArea?: string;
  help?: HelpPlace;
  heroes?: readonly Hero[];
  /** Slot of the hero about to be deleted. */
  deleting?: number;
}

/** Current screen. Battles and encounters override everything while the engine is in that phase. */
export function buildView(
  t: Locale,
  game: GameState,
  screen: Screen,
  show: DiceVisibility,
  menu: BattleMenu = BATTLE_ROOT,
  preferences?: Preferences,
  { draftRace, draftGender, mapArea, help, heroes = [], deleting }: ViewExtras = {},
): ScreenView {
  const c = game.character;
  if (c && game.phase.kind === "battle") return battleView(t, c, game.phase, menu);
  if (c && game.phase.kind === "encounter") return encounterView(t, c, game.phase.enemies);
  // Camping replaces the game menu; character/inventory/log screens stay reachable from it.
  if (c && game.phase.kind === "camp" && (screen === SCREENS.menu || screen === SCREENS.shop)) {
    return campView(t, c, game.phase.turns);
  }

  switch (screen) {
    case SCREENS.title:
      return titleView(t, game, preferences !== undefined);
    case SCREENS.settings:
      return preferences ? settingsView(t, preferences) : titleView(t, game, false);
    case SCREENS.diceDetails:
      return preferences ? diceDetailsView(t, preferences.dice) : titleView(t, game, false);
    case SCREENS.textSpeed:
      return preferences ? textSpeedView(t, preferences.textSpeed) : titleView(t, game, false);
    case SCREENS.autoSave:
      return preferences ? autoSaveView(t, preferences.autoSave) : titleView(t, game, false);
    case SCREENS.help:
      return helpView(t, help);
    case SCREENS.credits:
      return creditsView(t);
    case SCREENS.heroes:
      return heroesView(t, heroes);
    case SCREENS.deleteHero:
      return deleteHeroView(t, heroes);
    case SCREENS.confirmDelete: {
      const hero = heroes.find(({ slot }) => slot === deleting);
      return hero ? confirmDeleteView(t, hero) : heroesView(t, heroes);
    }
    case SCREENS.name:
      return nameView(t);
    case SCREENS.class:
      return classView(t, draftRace, draftGender);
    case SCREENS.race:
      return raceView(t);
    case SCREENS.gender:
      return genderView(t, draftRace);
    case SCREENS.log:
      return logView(t, game, show, (preferences ?? DEFAULT_SETTINGS).battleLog);
    case SCREENS.character:
      return c ? characterView(t, c) : menuView(t, game);
    case SCREENS.skills:
      return c ? skillsView(t, c) : menuView(t, game);
    case SCREENS.spells:
      return c ? spellsView(t, c) : menuView(t, game);
    case SCREENS.inventory:
      return c ? inventoryView(t, c) : menuView(t, game);
    case SCREENS.shop:
      return c ? shopView(t, c) : menuView(t, game);
    case SCREENS.map:
      return c ? mapView(t, game, mapArea) : menuView(t, game);
    case SCREENS.bought:
      return c ? boughtView(t, c) : menuView(t, game);
    case SCREENS.menu:
      return menuView(t, game);
  }
}
