// The words of the settings screens; no imports, so the studio can read them.
export const settingsTitles = { settings: "Ajustes", diceDetails: "Detalles de los dados" };

export const settings = {
  language: (name: string) => `Idioma: ${name}`,
  switchHere: "Cambiar a español",
  textSpeed: (speed: "slow" | "normal" | "fast" | "instant") => `Velocidad: ${{ slow: "lenta", normal: "normal", fast: "rápida", instant: "al instante" }[speed]}`,
  speeds: { slow: "Lenta", normal: "Normal", fast: "Rápida", instant: "Al instante" },
  firstSpeed: {
    hint: "Muévete por las velocidades para probarlas. Puedes cambiarla luego en Ajustes.",
  },
  firstAutoSave: {
    title: "¿Guardar automáticamente?",
    story: "La partida puede guardarse sola tras cada combate. Si no, recuerda guardarla tú en el campamento.",
    hint: "Puedes cambiarlo luego en Ajustes.",
    yes: "Sí",
    no: "No",
  },
  battleLog: (fights: "all" | "last") => `Combates: ${fights === "all" ? "todos" : "el último"}`,
  battleLogDetail: "Los que ves en el Registro",
  dice: (shown: number, total: number) => `Dados visibles: ${shown === total ? "todos" : shown === 0 ? "no" : `${shown} de ${total}`}`,
  sound: (on: boolean) => `Sonido: ${on ? "sí" : "no"}`,
  sfxVolume: (percent: number) => `Vol. efectos: ${percent}%`,
  uiVolume: (percent: number) => `Texto y menús: ${percent ? `${percent}%` : "no"}`,
  musicVolume: (percent: number) => `Música: ${percent ? `${percent}%` : "no"}`,
  effects: (on: boolean) => `Efectos visuales: ${on ? "sí" : "no"}`,
  autoSave: (on: boolean) => `Autoguardado: ${on ? "sí" : "no"}`,
  autoSaveDetail: "Guarda la partida tras cada combate",
  tips: (on: boolean) => `Consejos: ${on ? "sí" : "no"}`,
  lessMotion: "Tu dispositivo pide menos movimiento",
  showAll: "Mostrar todos",
  hideAll: "Ocultar todos",
  kinds: {
    explore: "Exploración", initiative: "Iniciativa", attack: "Ataque", damage: "Daño", healing: "Curación", watch: "Guardia",
    flee: "Huida", treasure: "Tesoro",
  },
  diceKind: (kind: string, shown: boolean) => `${kind}: ${shown ? "visible" : "oculto"}`,
};
