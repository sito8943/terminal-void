import { validateName, type Action } from "@terminal-void/engine";
import { BATTLE_ROOT, buildView, matchCommand, type Effect, type Option, type ScreenView } from "../../views";
import { step } from "../engine";
import { GAME } from "../game";
import { SCREENS } from "../screens";
import type { Session, SessionContext, Turn } from "./types";
import { echo, engineLine, feedbackLine } from "./utils";

const HAS_RACES = Object.keys(GAME.races ?? {}).length > 0;

/** The screen the player sees now. */
export const sessionView = ({ t, dice, preferences }: Pick<SessionContext, "t" | "dice" | "preferences">, s: Session): ScreenView =>
  buildView(t, s.game, s.screen, dice, s.battleMenu, preferences, s.draftRace, s.help);

/** Runs an option (tapped button or matched command). */
export function chooseOption(ctx: SessionContext, session: Session, option: Option): Turn {
  const turn = runEffect(ctx, session, option.effect);
  // Moving through the battle menus is not a move: only the final choice goes to the history. Settings are not part of the story.
  if (option.effect.kind === "battleMenu" || option.effect.kind === "setting") return turn;
  return { ...turn, entries: [echo((option.echo ?? option.label).trim()), ...turn.entries] };
}

/** Free text from the prompt: a name on the name screen, otherwise a command. */
export function submitText(ctx: SessionContext, session: Session, text: string): Turn {
  const view = sessionView(ctx, session);
  if (view.prompt === "name") return submitName(session, text);
  if (!text.trim()) return stay(session);
  const option = matchCommand(view, text);
  if (option) return chooseOption(ctx, session, option);
  return { ...stay(session), entries: [echo(text.trim()), feedbackLine("invalidChoice", {}, "error")] };
}

function submitName(session: Session, text: string): Turn {
  const name = text.trim();
  const error = validateName(name);
  if (error) return { ...stay(session), entries: [echo(name), engineLine(error)] };
  return { ...stay({ ...session, draftName: name, draftRace: undefined, screen: HAS_RACES ? SCREENS.race : SCREENS.class }), entries: [echo(name)] };
}

function runEffect(ctx: SessionContext, session: Session, effect: Effect): Turn {
  const { game } = session;
  switch (effect.kind) {
    case "go":
      return stay({ ...session, screen: effect.screen });
    case "action": {
      const turn = dispatch(ctx, { ...session, battleMenu: BATTLE_ROOT }, effect.action);
      if (!effect.then || turn.session.game === game) return turn;
      return { ...turn, session: { ...turn.session, screen: effect.then } };
    }
    case "help":
      return stay({ ...session, screen: SCREENS.help, help: { from: effect.from, topic: effect.topic } });
    case "battleMenu":
      return stay({ ...session, battleMenu: effect.menu });
    case "continue":
      return stay({ ...session, screen: game.character ? SCREENS.menu : SCREENS.name });
    case "newGame":
      return stay({ ...session, screen: game.character ? SCREENS.confirmNew : SCREENS.name });
    case "pickRace":
      return stay({ ...session, draftRace: effect.raceKey, screen: SCREENS.class });
    case "create": {
      const turn = dispatch(ctx, session, { type: "newGame", name: session.draftName, classKey: effect.classKey, raceKey: session.draftRace });
      if (!turn.session.game.character || turn.session.game === game) return turn;
      return { ...turn, session: { ...turn.session, screen: SCREENS.menu }, save: true };
    }
    case "save":
      return { ...stay(session), save: true };
    case "setting":
      return { ...stay(effect.then ? { ...session, screen: effect.then } : session), setting: effect.change };
  }
}

function dispatch({ rng }: SessionContext, session: Session, action: Action): Turn {
  const { state, messages } = step(session.game, action, rng);
  return { session: { ...session, game: state }, entries: messages.map(engineLine), save: false };
}

const stay = (session: Session): Turn => ({ session, entries: [], save: false });
