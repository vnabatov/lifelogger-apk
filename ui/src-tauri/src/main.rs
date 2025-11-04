// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::command;
use serde_json::Value;
use std::fs;
use std::path::PathBuf;

#[command]
fn read_database(app_handle: tauri::AppHandle) -> Result<String, String> {
    let app_data_dir = app_handle
        .path_resolver()
        .app_data_dir()
        .ok_or("Failed to get app data directory")?;
    
    let db_path = app_data_dir.join("lifelogger-data.json");
    
    match fs::read_to_string(&db_path) {
        Ok(content) => Ok(content),
        Err(_) => {
            // Create default database if it doesn't exist
            let default_data = r#"{"keyValuePairs":[]}"#;
            fs::create_dir_all(&app_data_dir).map_err(|e| e.to_string())?;
            fs::write(&db_path, default_data).map_err(|e| e.to_string())?;
            Ok(default_data.to_string())
        }
    }
}

#[command]
fn write_database(app_handle: tauri::AppHandle, data: String) -> Result<(), String> {
    let app_data_dir = app_handle
        .path_resolver()
        .app_data_dir()
        .ok_or("Failed to get app data directory")?;
    
    let db_path = app_data_dir.join("lifelogger-data.json");
    
    fs::create_dir_all(&app_data_dir).map_err(|e| e.to_string())?;
    fs::write(&db_path, data).map_err(|e| e.to_string())?;
    
    Ok(())
}

#[command]
fn get_app_data_dir(app_handle: tauri::AppHandle) -> Result<String, String> {
    let app_data_dir = app_handle
        .path_resolver()
        .app_data_dir()
        .ok_or("Failed to get app data directory")?;
    
    Ok(app_data_dir.to_string_lossy().to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            read_database,
            write_database,
            get_app_data_dir
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}