import { validateName, type Action, type GameState, type Message } from "@terminal-void/engine";
import { BATTLE_ROOT, matchCommand, type Effect, type Option, type ScreenView } from "@/shared/views";
import { buildView } from "./buildView";
import { createGame, playableSubracesOf, step } from "@/shared/lib/engine";
import { iconsLast } from "@/shared/lib/icons";
import { SCREENS } from "@/shared/lib/screens";
import { MAX_HEROES } from "@/shared/lib/session/constants";
import { freeSlot, heroesOf, playAs, withoutHero } from "@/shared/lib/session/heroes";
import { FIRST_STEP, stepAfter } from "@/shared/lib/session/steps";
import type { Session, SessionContext, Turn } from "@/shared/lib/session/types";
import { echo, engineLine, feedbackLine, fightEnded } from "@/shared/lib/session/utils";

/** The screen the player sees now. */
export const sessionView = ({ t, dice, preferences }: Pick<SessionContext, "t" | "dice" | "preferences">, s: Session): ScreenView =>
  iconsLast(buildView(t, s.game, s.screen, dice, s.battleMenu, preferences, { ...s, heroes: heroesOf(s) }));

/** Runs an option (tapped button or matched command). */
export function chooseOption(ctx: SessionContext, session: Session, option: Option): Turn {
  const turn = runEffect(ctx, session, option.effect);
  // Moving through the battle menus is not a move: only the final choice goes to the history. Settings are not part of the story.
  if (option.effect.kind === "battleMenu" || option.effect.kind === "setting" || option.effect.kind === "heard") return turn;
  // Neither is asking where to walk, nor going back from it: only the walk is.
  if (option.effect.kind === "go" && (option.effect.screen === SCREENS.walk || session.screen === SCREENS.walk)) return turn;
  return { ...turn, entries: [echo((option.echo ?? option.label).trim()), ...turn.entries] };
}

/** Free text from the prompt: a name on the name screen, otherwise a command. */
export function submitText(ctx: SessionContext, session: Session, text: string): Turn {
  const view = sessionView(ctx, session);
  if (view.prompt === "name") return submitName(ctx, session, text);
  if (!text.trim()) return stay(session);
  const option = matchCommand(view, text);
  if (option) return chooseOption(ctx, session, option);
  return { ...stay(session), entries: [echo(text.trim()), feedbackLine("invalidChoice", {}, "error")] };
}

function submitName(ctx: SessionContext, session: Session, text: string): Turn {
  const name = text.trim();
  const error = validateName(name);
  if (error) return { ...stay(session), entries: [echo(name), engineLine(error)] };
  const turn = goOn(ctx, { ...session, draftName: name });
  return { ...turn, entries: [echo(name), ...turn.entries] };
}

/** Asks the next thing about the new hero. After the last one, the game starts. */
function goOn(ctx: SessionContext, session: Session): Turn {
  // A race with playable subraces asks which one first; after a subrace, on as after the race.
  if (session.screen === SCREENS.race && session.draftRace !== undefined && playableSubracesOf(session.draftRace).length > 0) return stay({ ...session, screen: SCREENS.subrace });
  const screen = stepAfter(session.screen === SCREENS.subrace ? SCREENS.race : session.screen);
  return screen ? stay({ ...session, screen }) : createHero(ctx, session);
}

function createHero(ctx: SessionContext, session: Session): Turn {
  const slot = freeSlot(session);
  if (!slot) return stay(session);
  const { draftName: name, draftClass: classKey = "", draftRace: raceKey, draftGender: genderKey } = session;
  const turn = dispatch(ctx, playAs(session, slot, createGame()), { type: "newGame", name, classKey, raceKey, genderKey });
  if (!turn.session.game.character) return { ...turn, session };
  return { ...turn, session: { ...turn.session, screen: SCREENS.menu }, save: session.game.character ? [session.slot, slot] : [slot] };
}

function runEffect(ctx: SessionContext, session: Session, effect: Effect): Turn {
  const { game } = session;
  switch (effect.kind) {
    case "go":
      return stay({ ...session, mapArea: undefined, screen: effect.screen });
    case "action": {
      const turn = dispatch(ctx, { ...session, battleMenu: BATTLE_ROOT }, effect.action);
      if (!effect.next || turn.session.game === game) return turn;
      return { ...turn, session: { ...turn.session, screen: effect.next } };
    }
    case "help":
      return stay({ ...session, screen: SCREENS.help, help: { from: effect.from, topic: effect.topic } });
    case "battleMenu":
      return stay({ ...session, battleMenu: effect.menu });
    case "map":
      return stay({ ...session, mapArea: effect.area, screen: SCREENS.map });
    case "heard":
      return stay({ ...session, told: undefined });
    case "continue":
      return stay({ ...session, screen: game.character ? SCREENS.menu : FIRST_STEP });
    case "newGame":
      if (freeSlot(session)) return stay({ ...session, screen: FIRST_STEP });
      return { ...stay({ ...session, screen: SCREENS.heroes }), entries: [feedbackLine("heroesFull", { max: MAX_HEROES }, "error")] };
    case "playHero": {
      if (effect.slot === session.slot) return stay({ ...session, screen: SCREENS.menu });
      const hero = heroesOf(session).find(({ slot }) => slot === effect.slot);
      if (!hero?.game.character) return stay(session);
      return {
        session: { ...playAs(session, hero.slot, hero.game), screen: SCREENS.menu },
        entries: [feedbackLine("loaded", { name: hero.game.character.name }, "good")],
        // What the one before did since their last save is kept too.
        save: game.character ? [session.slot] : [],
      };
    }
    case "askDelete":
      return stay({ ...session, deleting: effect.slot, screen: SCREENS.confirmDelete });
    case "deleteHero": {
      const name = heroesOf(session).find(({ slot }) => slot === effect.slot)?.game.character?.name;
      if (name === undefined) return stay(session);
      const left = withoutHero(session, effect.slot);
      return {
        session: { ...left, deleting: undefined, screen: heroesOf(left).length > 0 ? SCREENS.heroes : SCREENS.title },
        entries: [feedbackLine("heroDeleted", { name }, "warn")],
        save: [effect.slot],
      };
    }
    case "pickRace":
      return goOn(ctx, { ...session, draftRace: effect.raceKey });
    case "pickGender":
      return goOn(ctx, { ...session, draftGender: effect.genderKey });
    case "pickClass":
      return goOn(ctx, { ...session, draftClass: effect.classKey });
    case "save":
      return { ...stay(session), save: [session.slot] };
    case "setting":
      return { ...stay(effect.next ? { ...session, screen: effect.next } : session), setting: effect.change };
  }
}

function dispatch({ rng, preferences }: SessionContext, session: Session, action: Action): Turn {
  const { state, messages } = step(session.game, action, rng);
  return { session: { ...session, game: state, told: toldBy(action, state, messages) }, entries: messages.map(engineLine), save: preferences?.autoSave && fightEnded(session.game, state, messages) ? [session.slot] : [] };
}

/** The quest a talk started right as it was told: it is read before going on. */
function toldBy(action: Action, after: GameState, messages: readonly Message[]): Session["told"] {
  if (action.type !== "talk" || after.offer) return undefined;
  const quest = messages.flatMap((m) => (m.key === "quest.offer" ? [m.params.quest] : [])).at(0);
  return typeof quest === "object" ? { npc: action.npc, quest: quest.id } : undefined;
}

const stay = (session: Session): Turn => ({ session, entries: [], save: [] });
