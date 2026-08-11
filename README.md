# Todo Widget

A minimal, frameless daily task widget for Windows. Lives in the system tray,
floats on the desktop, and resets each day so you start fresh. Designed to be
quiet — controls fade in only on hover.

## Features
- Frameless, frosted-glass (Win11 acrylic) widget you can drag and resize
- **Add tasks** (type at the bottom, Enter) and **delete** (hover → ✕)
- Check off tasks — completed items dim and sink to the bottom
- **Progress ring** (x/y done) with a subtle celebration when all are complete
- **Priorities** — click the dot to cycle P1–P3 (shown as a quiet left accent bar)
- **Carry-over choice** at midnight: carry over unfinished tasks, or clear everything
- **One-click skins**: Midnight, Parchment, Nord, Slate, Solarized, Mono — or fine-tune colours, font, size, opacity and radius
- Drag to reorder; click to edit inline
- Gentle entrance + check animations (respects “reduce motion”)
- Tray menu: Show/Hide, Always on Top, Start with Windows, Settings, Quit — **starts with Windows by default**, hidden to tray

## Run in development
```powershell
npm install
npm start
```

## Build a Windows installer
```powershell
npm run build
```
Installer is written to `dist\Todo Widget Setup 1.0.0.exe`. See
`../BUILD-AND-STARTUP.md` for install + startup steps.

## Data
Tasks and settings live under `%APPDATA%\todo-widget\` (kept on uninstall).
