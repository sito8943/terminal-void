// The words of the settings screens; no imports, so the studio can read them.
export const settingsTitles = { settings: "Settings", diceDetails: "Dice details" };

export const settings = {
  language: (name: string) => `Language: ${name}`,
  switchHere: "Switch to English",
  textSpeed: (speed: "slow" | "normal" | "fast" | "instant") => `Text speed: ${speed}`,
  speeds: { slow: "Slow", normal: "Normal", fast: "Fast", instant: "Instant" },
  firstSpeed: {
    hint: "Move through the speeds to try them. You can change it later in Settings.",
  },
  firstAutoSave: {
    title: "Save automatically?",
    story: "The game can save itself after every battle. If not, remember to save it yourself in camp.",
    hint: "You can change it later in Settings.",
    yes: "Yes",
    no: "No",
  },
  battleLog: (fights: "all" | "last") => `Battle log: ${fights === "all" ? "all" : "last fight"}`,
  battleLogDetail: "Which fights you see in Log",
  dice: (shown: number, total: number) => `Dice details: ${shown === total ? "all" : shown === 0 ? "none" : `${shown} of ${total}`}`,
  sound: (on: boolean) => `Sound: ${on ? "on" : "off"}`,
  sfxVolume: (percent: number) => `Effects volume: ${percent}%`,
  uiVolume: (percent: number) => `Typing and menus: ${percent ? `${percent}%` : "off"}`,
  musicVolume: (percent: number) => `Music: ${percent ? `${percent}%` : "off"}`,
  effects: (on: boolean) => `Screen effects: ${on ? "on" : "off"}`,
  autoSave: (on: boolean) => `Auto-save: ${on ? "on" : "off"}`,
  autoSaveDetail: "Saves your game after every battle",
  tips: (on: boolean) => `Tips: ${on ? "on" : "off"}`,
  lessMotion: "Your device asks for less motion",
  showAll: "Show all",
  hideAll: "Hide all",
  kinds: {
    explore: "Exploring", initiative: "Initiative", attack: "Attack", damage: "Damage", healing: "Healing", watch: "Night watch",
    flee: "Fleeing", treasure: "Treasure",
  },
  diceKind: (kind: string, shown: boolean) => `${kind}: ${shown ? "shown" : "hidden"}`,
};
