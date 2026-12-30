export const USAGE = `Usage: terminal-void <command>, in the folder of your game

  dev [--port n] [--open] [--host]   the game in the browser, updated as you edit
  play [commands...]                 the game in the terminal (--new, --seed n, --lang en, --file path)
  check                              the mistakes in your data and look
  rules [--schema skills|spells]     how to write skills and spells, for you or an AI (or the JSON schema of that file)
  upgrade [--dry-run]                brings the skills and spells of an older game to how they are written now
  studio [--port n]                  a local page with everything your game has (in an empty folder: make one)
  build                              the web app, in dist/`;

export const STUDIO_PORT = 4400;
