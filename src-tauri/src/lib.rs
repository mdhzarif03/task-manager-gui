use rusqlite::{params, Connection};
use serde::Serialize;
use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

#[derive(Debug, Serialize)]
struct Task {
    id: i64,
    title: String,
    description: String,
    completed: bool,
    priority: String,
    project: String,
    due_date: Option<String>,
    created_at: String,
    completed_at: Option<String>,
}

fn database_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("taskflow.sqlite"))
}

fn connection(app: &AppHandle) -> Result<Connection, String> {
    let conn = Connection::open(database_path(app)?).map_err(|e| e.to_string())?;
    conn.execute_batch(
        "PRAGMA journal_mode = WAL;
         PRAGMA foreign_keys = ON;
         CREATE TABLE IF NOT EXISTS tasks (
           id INTEGER PRIMARY KEY AUTOINCREMENT,
           title TEXT NOT NULL,
           description TEXT NOT NULL DEFAULT '',
           completed INTEGER NOT NULL DEFAULT 0,
           priority TEXT NOT NULL DEFAULT 'medium',
           project TEXT NOT NULL DEFAULT 'Personal',
           due_date TEXT,
           created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
           completed_at TEXT
         );
         CREATE INDEX IF NOT EXISTS idx_tasks_completed_due ON tasks(completed, due_date);"
    ).map_err(|e| e.to_string())?;
    Ok(conn)
}

#[tauri::command]
fn list_tasks(app: AppHandle) -> Result<Vec<Task>, String> {
    let conn = connection(&app)?;
    let mut stmt = conn.prepare(
        "SELECT id,title,description,completed,priority,project,due_date,created_at,completed_at
         FROM tasks ORDER BY completed ASC, due_date IS NULL, due_date ASC, created_at DESC"
    ).map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |row| Ok(Task {
        id: row.get(0)?,
        title: row.get(1)?,
        description: row.get(2)?,
        completed: row.get::<_, i64>(3)? != 0,
        priority: row.get(4)?,
        project: row.get(5)?,
        due_date: row.get(6)?,
        created_at: row.get(7)?,
        completed_at: row.get(8)?,
    })).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_task(app: AppHandle, title: String, description: String, priority: String, project: String, due_date: Option<String>) -> Result<i64, String> {
    if title.trim().is_empty() { return Err("Task title cannot be empty".into()); }
    let conn = connection(&app)?;
    conn.execute(
        "INSERT INTO tasks (title,description,priority,project,due_date) VALUES (?1,?2,?3,?4,?5)",
        params![title.trim(), description.trim(), priority, project, due_date]
    ).map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn update_task(app: AppHandle, id: i64, title: String, description: String, priority: String, project: String, due_date: Option<String>) -> Result<(), String> {
    if title.trim().is_empty() { return Err("Task title cannot be empty".into()); }
    let conn = connection(&app)?;
    conn.execute(
        "UPDATE tasks SET title=?1,description=?2,priority=?3,project=?4,due_date=?5 WHERE id=?6",
        params![title.trim(), description.trim(), priority, project, due_date, id]
    ).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn set_task_completed(app: AppHandle, id: i64, completed: bool) -> Result<(), String> {
    let conn = connection(&app)?;
    conn.execute(
        "UPDATE tasks SET completed=?1, completed_at=CASE WHEN ?1=1 THEN CURRENT_TIMESTAMP ELSE NULL END WHERE id=?2",
        params![completed as i64, id]
    ).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn delete_task(app: AppHandle, id: i64) -> Result<(), String> {
    let conn = connection(&app)?;
    conn.execute("DELETE FROM tasks WHERE id=?1", params![id]).map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![list_tasks, create_task, update_task, set_task_completed, delete_task])
        .run(tauri::generate_context!())
        .expect("error while running Taskflow");
}
