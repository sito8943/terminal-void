import type { GameState, QuestOffer } from "@terminal-void/engine";
import type { Locale } from "@/lang";
import { SCREENS, type Screen } from "@/shared/lib/screens";
import type { Hero } from "@/shared/lib/session/types";
import { DEFAULT_SETTINGS, type DiceVisibility, type Preferences } from "@/shared/lib/settings";
import { BATTLE_ROOT } from "@/shared/views/constants";
import { autoSaveView } from "@/features/settings";
import { battleView } from "@/features/battle";
import { boughtView } from "@/features/shop";
import { campView } from "@/features/explore";
import { characterView } from "@/features/hero";
import { classView } from "@/features/hero";
import { creditsView } from "@/features/history";
import { diceDetailsView } from "@/features/settings";
import { encounterView } from "@/features/battle";
import { genderView, subraceView } from "@/features/hero";
import { shopHere, standingOffer } from "@/shared/lib/engine";
import { GAME } from "@/shared/lib/game";
import { confirmDeleteView, deleteHeroView, heroesView } from "@/features/hero";
import { helpView } from "@/features/history";
import { inventoryView } from "@/features/shop";
import { logView } from "@/features/history";
import { mapView } from "@/features/explore";
import { menuView, walkView } from "@/features/explore";
import { nameView } from "@/features/hero";
import { offerView, questsView, toldView } from "@/features/quests";
import { raceView } from "@/features/hero";
import { settingsView } from "@/features/settings";
import { shopView } from "@/features/shop";
import { skillsView } from "@/features/hero";
import { spellsView } from "@/features/hero";
import { textSpeedView } from "@/features/settings";
import { titleView } from "./views/titleView";
import type { BattleMenu, HelpPlace, ScreenView } from "@/shared/views/types";

/** What only some screens need. */
interface ViewExtras {
  draftRace?: string;
  draftGender?: string;
  mapArea?: string;
  help?: HelpPlace;
  heroes?: readonly Hero[];
  /** Slot of the hero about to be deleted. */
  deleting?: number;
  told?: QuestOffer;
}

/** Current screen. Battles and encounters override everything while the engine is in that phase. */
export function buildView(
  t: Locale,
  game: GameState,
  screen: Screen,
  show: DiceVisibility,
  menu: BattleMenu = BATTLE_ROOT,
  preferences?: Preferences,
  { draftRace, draftGender, mapArea, help, heroes = [], deleting, told }: ViewExtras = {},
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
    case SCREENS.subrace:
      return subraceView(t, draftRace === undefined ? undefined : (GAME.races?.[draftRace]?.of ?? draftRace));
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
    case SCREENS.quests:
      return c ? questsView(t, game) : menuView(t, game);
    case SCREENS.shop:
      return c && shopHere(game.room) ? shopView(t, c, game.room) : menuView(t, game);
    case SCREENS.walk:
      return c ? walkView(t, game) : menuView(t, game);
    case SCREENS.map:
      return c ? mapView(t, game, mapArea) : menuView(t, game);
    case SCREENS.bought:
      return c ? boughtView(t, c, game.room) : menuView(t, game);
    case SCREENS.menu:
      // Someone speaking of a quest: nothing else until it is read or answered.
      if (c && told) return toldView(t, told);
      return c && game.offer && standingOffer(game) !== undefined ? offerView(t, game.offer) : menuView(t, game);
  }
}
