// The desktop studio. Everything about games is TypeScript in the window (@terminal-void/project); Rust only touches files, through
// tauri-plugin-sito-workspace, and lets the window show the pictures and public files of the games it reads.
use std::path::PathBuf;

use tauri::Manager;

/// Lets the window show a game's pictures, play its songs, and read the files of its public/ (icon, font), and nothing else on the disk.
#[tauri::command]
fn allow_game_files(app: tauri::AppHandle, root: PathBuf) -> Result<(), String> {
    let scope = app.asset_protocol_scope();
    for folder in ["pictures", "songs", "public"] {
        scope.allow_directory(root.join(folder), true).map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_sito_workspace::init())
        .invoke_handler(tauri::generate_handler![allow_game_files])
        .run(tauri::generate_context!())
        .expect("the studio could not start");
}
