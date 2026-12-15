# Taskflow

A modern, offline-first desktop task manager. Taskflow is a complete rebuild of the original Tkinter project using **Tauri 2, React, TypeScript, Rust and SQLite**.

![Taskflow](https://img.shields.io/badge/Desktop-Tauri%202-24C8A7?style=flat-square)
![React](https://img.shields.io/badge/Frontend-React%2019-61DAFB?style=flat-square)
![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?style=flat-square)
![Rust](https://img.shields.io/badge/Backend-Rust-DEA584?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## What changed

The original Python/Tkinter interface has been replaced with a modern desktop architecture. Taskflow uses the operating system's native webview through Tauri rather than bundling a full browser runtime. Tasks are stored in a local SQLite database and remain available offline.

## Features

- Clean desktop interface with a focused workspace layout
- Create, edit, complete and delete tasks
- Task descriptions, due dates, priorities and project labels
- Inbox, Today, Upcoming and Completed views
- Search across task titles, descriptions and projects
- Priority filtering and overdue indicators
- Overview cards for open, due-today and completed tasks
- Persistent SQLite storage with automatic schema initialization
- Offline-first; no account or network connection required
- Windows, macOS and Linux build targets through Tauri

## Technology

| Layer | Stack |
| --- | --- |
| Desktop runtime | Tauri 2 |
| UI | React 19 + TypeScript |
| Styling | Custom CSS |
| Icons | Lucide |
| Native backend | Rust |
| Local database | SQLite via rusqlite |
| Build tooling | Vite + Cargo |

## Development setup

### Prerequisites

- Node.js 20.19+ or 22.12+
- npm
- Rust stable toolchain
- Tauri platform prerequisites for your operating system

On Windows, install the Microsoft C++ Build Tools and WebView2 Runtime. See the [Tauri prerequisites guide](https://v2.tauri.app/start/prerequisites/).

### Install and run

```bash
npm install
npm run tauri dev
```

### Production build

```bash
npm run tauri build
```

Installers and application bundles are generated under `src-tauri/target/release/bundle`.

## Data location

Taskflow creates `taskflow.sqlite` in the operating system's application data directory. The database is local to the current user account. Removing the application does not necessarily remove this data directory, so back it up before manually cleaning application data.

## Project structure

```
src/
  App.tsx
  main.tsx
  styles.css
src-tauri/
  capabilities/
  src/
    lib.rs
    main.rs
  Cargo.toml
  tauri.conf.json
index.html
package.json
vite.config.ts
```

## Roadmap

- [ ] Keyboard shortcuts and command palette
- [ ] Recurring tasks and subtasks
- [ ] Drag-and-drop ordering
- [ ] Notifications and reminders
- [ ] Import/export and automatic backups
- [ ] Optional encrypted cross-device sync
- [ ] System tray and launch-at-login

## License

MIT. See [LICENSE](LICENSE).
