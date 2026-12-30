// What another package (packages/kit) can do with the web app.
export { chooseGame, projectGame } from "../game-choice/index";
export { inspectGame } from "./check";
export { checkGames } from "./check-games";
// The engine's own icons, for the studio's menus.
export { ICONS } from "../src/shared/lib/icons/constants";
export { nodeFolder } from "./folder";
export { playGame } from "./play";
export { rulesCommand, rulesText } from "./rules";
export { upgradeCommand } from "./upgrade";
export { buildGame, loaderServer, previewGame, startDevServer, WEB_DIR } from "./vite";
