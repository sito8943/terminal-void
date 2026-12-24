# The studio as a desktop app (Tauri)

Date: 2026-12-24

Status: **open**. Steps 1-3 done; step 4 ready up to the first release (needs the user).

Summary: Terminal Void becomes the engine, and the game Terminal Void is its first example and the template new games start from.
Everything stays in this repo. Today the studio is a Node server (`packages/kit/src/studio`) serving a page that Vite builds at each start,
with the game read through a short-lived Vite server (`apps/web/tooling`). Someone who doesn't code would have to install Node and use a
terminal. The studio becomes a Tauri 2 app made with Vite: download it, open a game folder, edit, play. The game itself (`apps/web`) and the
CLI (`terminal-void dev | play | check | build`) stay as they are.

## Why it can be done

- `packages/engine`, `packages/loader` and `packages/checker` use neither Node nor Vite: they can run in the app's window.
- Reading a game is only files → `gameFrom(data)` and `lookFrom(look, texts, pictures)` (`apps/web/game-choice/plugin.ts`). Vite is used
  only to bundle that into a module (`#game`, `#game/look`), which the studio doesn't need.
- The page already talks to its server in one file, `packages/kit/page/src/shared/lib/api.ts`: `fetchProject`, `startGame`, `sendChange`,
  `onFilesChanged`, plus picture addresses (`/pictures/...`).
- Tauri 2 is already used in the workspace (`tauri-utilities/sito-editor`, `sito-file-browser`, `sito-pdf-viewer`); cargo 1.93 is installed.

## What uses Node today, and what replaces it

| Today (Node) | Where | In the app |
|---|---|---|
| Read the game through a Vite server (`loaderServer`, `ssrLoadModule`) | `apps/web/tooling/check.ts`, `editing.ts`; `kit/src/studio/snapshot.ts` | Pure TS from the files (step 1) |
| Write edits in place, with conflicts | `kit/src/studio/edits.ts`, `json.ts` | The same TS; only the reading and writing of a file changes |
| Watch the folder | `kit/src/studio/index.ts` (`fs.watch`) | Tauri's fs watch (plugin `fs`, `watch`) |
| Serve pictures | `kit/src/studio/server.ts` | Tauri's asset protocol (`convertFileSrc`), only inside the open game |
| "Open the game": a second Vite server | `apps/web/tooling/vite.ts` (`startDevServer`) | Play inside the studio (step 3) |
| Build the page each start | `kit/src/studio/page.ts` | Vite dev with hot reload; a normal build for the app |
| Build a game for the web | `terminal-void build` | Stays in the CLI (Node + Vite) |

## Steps

Each step is a branch merged into `main`, with tests, like the roadmap's steps.

### 1. The studio's page doesn't know its server (E12.1) ✅

Nothing visible changes. Worth it even if the app waits.

Done: `packages/project` (`@terminal-void/project`) reads, checks and edits a game over a `GameFolder`; `apps/web/tooling/folder.ts` is
Node's; `check-game` and the studio read without a Vite server. The page gets a `StudioBackend` (`httpBackend` for Node) through
`StudioProvider`. Vite's config can't import the package (Node loads it unbundled), so `game-choice/files.ts` keeps its own copy of the
folder names; `tooling/games.test.ts` checks they match. Pictures come in the project as addresses, so the backend needs no `pictureUrl`.

- A `GameFolder` interface: list a folder's files, read a file (text or bytes), write a file, watch for changes. Node implements it with `fs`
  (in `kit/src/studio`), tests with an in-memory one.
- Reading the project as pure TS over a `GameFolder`, out of `apps/web/tooling` (`inspectGame`, `readForEditing`, `brokenFiles`,
  `findPictures`) and `kit/src/studio/snapshot.ts`. Where: a new folder `packages/kit/src/project/` (no `node:` imports, checked by a test),
  or its own package if the page needs it without the kit's Node side. The CLI's `check` and the studio's server both use it; the Vite
  server for reading goes away. `ICONS` comes from the web's `shared/lib/icons/constants.ts`: move it where both can import it by name.
- `edits.ts` and `json.ts` write through a `GameFolder` instead of `fs`.
- The page gets a `StudioBackend` (`readProject`, `applyEdits`, `play`, `onFilesChanged`, `pictureUrl`) from a provider; `api.ts` becomes
  the HTTP one. Existing tests keep passing; new ones for the pure reading with an in-memory folder.

### 2. A Tauri shell (E12.2)

- `apps/studio`: Tauri 2 + Vite. Its page is the kit's page (`packages/kit/page`), with a Tauri `StudioBackend`.
- Rust only touches files: `list`, `read`, `write`, `watch`, inside the folder the maker opened (scope from the dialog, nothing else).
  Everything else is the step 1 TS, running in the window.
- First screen: open a game folder (dialog), or the last one. New game from the template (Terminal Void), like `packages/create`.
- `pnpm studio:dev` (hot reload) and `pnpm studio:build`. Same look as the page today.

Done (branch `feat/studio-desktop`): `apps/studio` (`@terminal-void/studio`), `pnpm studio:dev`. Files go through
`tauri-plugin-sito-workspace` (the user's own plugin, as in sito-editor: list, read, write only if the version still matches, watch);
Rust only adds `allow_pictures`, which opens the asset protocol to the game's `pictures/` and nothing else. The page is the kit's, mounted
by `mountStudio(root, backend)` (`packages/kit/page/src/app/mount.tsx`). Start screen: the last game, or another folder. Rust 1.93 here:
`tauri-plugin-dialog` stays on 2.7 (2.9 needs 1.94); npm and Rust Tauri packages share their minor. Left for later: a new game from the
template, and changing game without starting the window again.

### 3. Play inside the studio (E12.3)

- Replaces "Open the game". The engine is pure: the web app's game screen runs in the studio's window with the open folder's
  `GameData` and `GameLook`, read in step 1. To find out: how much of `apps/web` can mount with a given game instead of `#game`
  (today only `src/shared/lib/game` imports it, which helps).
- Saves of this play are kept apart from the real game's.

Done (branch `feat/studio-play`): Play opens a second window, `play.html` (`apps/studio/src/play/main.ts`). It reads the open folder
with `@terminal-void/project`, gives the web app its game through `#game` (`src/play/chosen.ts`, set before the app loads), adds the
game's colors and font (`themeCss` from `@terminal-void/web/theme`, with addresses from the asset protocol) and mounts the app
(`mountGame`, without offline play). Each Play makes the window again, so it plays what the files say now. It only refuses a game whose
files can't be read; the checker shows the rest. The studio's Vite config resolves `@/` by who imports it (web or page); TypeScript
can't, so the window loads the app as `virtual:web-app` (typed in `src/play/web.d.ts`) and the web app checks its own files. Its saves
stay in the studio's own storage, apart from the published game's. Later: play again by itself when the files change.

### 4. Packages and release (E12.4)

- macOS first (signed, notarized), then Windows and Linux; installers from CI on a tag. Check how `tauri-utilities` apps release.
- E11 changes: the studio is a download; the CLI (`terminal-void`, `create`) still goes to npm for building a game for the web.
- Before shipping: the engine's name, the license, and the licenses of what the app bundles (E11).

Ready (branch `ci/studio-release`): `.github/workflows/studio-macos.yml`, as sito-editor's: on a tag `studio-vX.Y.Z` (it must match
`tauri.conf.json`'s version) or by hand, unsigned .dmgs for `aarch64` and `x64` on macos-15 with Rust 1.99.1; one job puts both in a
draft release. A local `pnpm studio:build` made a 4.2 MB .dmg. Since 2026-12-24 it only runs by hand, never on a push
(`gh workflow run studio-macos.yml --ref studio-vX.Y.Z`). The tag `studio-v0.1.0` exists, with no release yet (the user's call). Left: signing and
notarization (needs an Apple Developer account), a Homebrew cask (as sito-editor's `update-homebrew-cask.yml`), Windows and Linux.

## Not in this plan

- Building a game for the web from the app (it stays in the CLI; maybe later as a sidecar).
- Removing the Node studio: it stays while the app is young, both use the same page and the same TS.
