// What another package (packages/kit) can do with the web app.
export { chooseGame, projectGame } from "../game-choice/index.mjs";
export { inspectGame } from "./check.mjs";
export { checkGames } from "./check-games.mjs";
export { readForEditing } from "./editing.mjs";
export { playGame } from "./play.mjs";
export { buildGame, loaderServer, previewGame, startDevServer, WEB_DIR } from "./vite.mjs";
