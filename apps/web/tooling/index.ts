// What another package (packages/kit) can do with the web app.
export { chooseGame, projectGame } from "../game-choice/index";
export { inspectGame } from "./check";
export { checkGames } from "./check-games";
export { readForEditing } from "./editing";
export { playGame } from "./play";
export { buildGame, loaderServer, previewGame, startDevServer, WEB_DIR } from "./vite";
