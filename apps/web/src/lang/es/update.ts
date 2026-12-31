// The words of the dialog of a new version; no imports, so the studio can read them.
export const update = {
  title: "Actualización del sistema",
  now: "Actualizar ahora",
  nowDetail: (hero: string | null) => (hero ? `Antes se guarda la partida de ${hero}` : "Es solo un momento"),
  later: "Más tarde",
  laterDetail: "Se instala sola cuando cierres el juego y lo vuelvas a abrir",
  failed: "No se pudo guardar tu partida, así que no se actualizó nada.",
};
