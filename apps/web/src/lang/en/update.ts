// The words of the dialog of a new version; no imports, so the studio can read them.
export const update = {
  title: "System update",
  now: "Update now",
  nowDetail: (hero: string | null) => (hero ? `${hero}'s game is saved first` : "It only takes a moment"),
  later: "Later",
  laterDetail: "It installs itself when you close the game and open it again",
  failed: "Your game could not be saved, so nothing was updated.",
};
