import type { Action, Enemy, Tone } from "@terminal-void/engine";
import type { HelpTopic } from "@/lang";
import type { OptionIcon, OptionShow } from "@terminal-void/look";
import type { Screen } from "@/shared/lib/screens";
import type { SettingChange, TextSpeed } from "@/shared/lib/settings";

/** Where the player is while picking a battle move: what to do → which skill or spell → which enemy. */
export type BattleMenu =
  | { kind: "root" }
  | { kind: "attack" }
  | { kind: "skills" }
  | { kind: "spells" }
  | { kind: "skill"; skill: string }
  /** Which enemy to throw an item at. */
  | { kind: "throw"; item: string }
  /** `aimed`: targets already picked, for spells that hit several times. */
  | { kind: "spell"; spell: string; aimed?: number[] };

/** What an option does. Buttons, typed numbers and typed commands all resolve to one of these. */
export type Effect =
  /** "How to play": the list of topics, or one of them. */
  | { kind: "help"; from: Screen; topic?: HelpTopic }
  | { kind: "go"; screen: Screen }
  /** `next`: screen to go to if the action worked. */
  | { kind: "action"; action: Action; next?: Screen }
  | { kind: "battleMenu"; menu: BattleMenu }
  | { kind: "pickRace"; raceKey: string }
  | { kind: "pickGender"; genderKey: string }
  | { kind: "pickClass"; classKey: string }
  /** The map of one area. */
  | { kind: "map"; area: string }
  | { kind: "continue" }
  /** What someone said has been read. */
  | { kind: "heard" }
  | { kind: "newGame" }
  | { kind: "playHero"; slot: number }
  | { kind: "askDelete"; slot: number }
  | { kind: "deleteHero"; slot: number }
  | { kind: "save" }
  | { kind: "setting"; change: SettingChange; next?: Screen };

/** Where the player is in "How to play". */
export interface HelpPlace {
  /** Where Back returns to. */
  from: Screen;
  topic?: HelpTopic;
}

export interface Option {
  label: string;
  /** Dim explanation under the label. */
  detail?: string;
  /** More about it, behind an info button next to the option. */
  tip?: string;
  /** The game may draw it next to the text, or instead of it. */
  icon?: OptionIcon;
  /** A way out that is also something else: a boss waits there, or it is another area. */
  mark?: Extract<OptionIcon, "boss" | "leave">;
  /** How it shows here, whatever the game says of its icon elsewhere. */
  show?: OptionShow;
  /** Address of a picture of it, seen before picking it. */
  portrait?: string;
  /** Address of a small picture of it, in its own row: there can be many, with long texts. */
  picture?: string;
  /** What the history shows when picked (default: the label). */
  echo?: string;
  /** While highlighted, the screen types these lines at this speed instead of its own. */
  preview?: { lines: string[]; speed: TextSpeed };
  effect: Effect;
}

/** An enemy as the player sees it. */
export interface Foe {
  enemy: Enemy;
  name: string;
  /** What players read about it, when its game says it. */
  description?: string;
  hp: string;
  ac: string;
  /** "marked", "hidden", its conditions… */
  notes: string[];
}

/** Something to know about a room of the map. */
export interface MapNote {
  text: string;
  icon?: OptionIcon;
}

/** A room of the map. `here`: the hero is in it. `seen`: only from the room next to it. */
export interface MapStop {
  state: "here" | "visited" | "seen";
  name: string;
  notes: MapNote[];
  /** Shorter ways that come out of it, besides the one that goes on. */
  sides: MapStop[][];
}

export interface ScreenView {
  title: string;
  tone: Tone;
  lines: string[];
  /** Question right above the options; unlike `lines` it is not typed out. */
  question?: string;
  options: Option[];
  /** Not listed, but typing their label works: "attack goblin" without going through the menus. */
  shortcuts?: Option[];
  /** The highlight stays where it is while this is the same, even if the options change their text. */
  cursorKey?: string;
  /** Option highlighted at first (default: the first one). */
  startAt?: number;
  /** Long lists to look things up: shown at once, not typed. */
  instant?: boolean;
  /** Text to read: the panel starts at its first line, even if that leaves the options below. */
  fromTop?: boolean;
  /** Address of a picture of who the screen is about. The terminal version shows none. */
  portrait?: string;
  /** Who the hero is facing, fallen ones included. The web draws them; the terminal version writes them (`foeLine`). */
  foes?: readonly Foe[];
  /** Ways through an area, from the start on. The web draws them on the whole screen; the terminal version, as text (`drawWay`). */
  map?: readonly MapStop[][];
  /** Someone (`title` is their name) speaks to the hero and waits for an answer: the web's panel types these lines, under their picture. The terminal version has said them already. */
  speech?: { portrait?: string; lines: string[] };
  /** When set, free text is the answer (e.g. the character name). */
  prompt?: "name";
}

