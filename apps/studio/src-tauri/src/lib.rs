// The desktop studio. Everything about games is TypeScript in the window (@terminal-void/project); Rust only touches files, through
// tauri-plugin-sito-workspace, and opens the pictures of the game that was opened.
use std::path::PathBuf;

use tauri::Manager;

/// Lets the window show the pictures of the opened game, and nothing else on the disk.
#[tauri::command]
fn allow_pictures(app: tauri::AppHandle, root: PathBuf) -> Result<(), String> {
    app.asset_protocol_scope()
        .allow_directory(root.join("pictures"), true)
        .map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_sito_workspace::init())
        .invoke_handler(tauri::generate_handler![allow_pictures])
        .run(tauri::generate_context!())
        .expect("the studio could not start");
}
