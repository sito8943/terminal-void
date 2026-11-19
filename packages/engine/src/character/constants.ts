export const NAME_MIN_LENGTH = 3;

export const NAME_PATTERN = /^[a-zA-Z ]+$/;

export const NAME_ERRORS = {
  empty: "Characters can't have an empty name. Come on, don't be shy!",
  short: "Too short! Your name needs at least 3 letters.",
  letters: "Names can only contain letters and spaces. No funny symbols, please!",
} as const;
