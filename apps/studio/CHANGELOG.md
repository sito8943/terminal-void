# Changelog

The desktop studio (`apps/studio`). Its releases are tagged `studio-vX.Y.Z`.

## [0.1.0] - 2026-12-24

### Added

- The studio as a desktop app (Tauri 2): open a game's folder from the system's dialog and edit it with the same page as `terminal-void studio`, with no server (`7247597`)
- Recent games on the start screen, newest first; the dialog opens next to the last game (`ad65a57`)
- Each recent game shows its name and icon (`a7ef6df`)
- Play the open game in its own window, as its files say now (`869cf7b`)
- Unsigned macOS .dmgs (Apple Silicon and Intel) from a `studio-v*` tag, as a draft release (`a010844`)

### Changed

- Reading and editing a game is plain TypeScript over a folder (`@terminal-void/project`), so the desktop app can run it (`9c7e970`)
