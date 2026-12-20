<p align="center">
  <img src="public/favicon.svg" alt="WebWriteNote icon" width="96">
</p>

<h1 align="center">WebWriteNote</h1>

<p align="center">
  A Notepad++-style text and code editor that runs entirely in the browser. Open files from disk, edit them in tabs with full syntax highlighting, and download them back — no account, no server, and your files never leave your machine.
</p>

WebWriteNote is an independent project and is not affiliated with Notepad++ or Microsoft.

<p align="center">
  <img src="docs/screenshot.png" alt="WebWriteNote screenshot" width="900">
</p>

## Features

- **Tabs** — open multiple files at once, drag-and-drop files anywhere on the window, middle-click a tab to close it, and get a `Save / Don't Save / Cancel` prompt when closing unsaved changes
- **Every Monaco language** — syntax highlighting for all languages shipped with the Monaco editor, detected automatically from the file extension or name (e.g. `Dockerfile`), and switchable any time from the `Language` menu or the status bar
- **Light and dark mode** — follows your system preference on first load, then remembers your choice
- **Notepad++-style chrome** — `File`, `Edit`, `Search`, `View`, and `Language` menus, a toolbar, and a status bar showing line/column, length, line count, `UTF-8`, line endings, font size, and current language; every menu item is functional
- **Find, replace, and go to line** — Monaco's built-in `Ctrl+F`, `Ctrl+H`, and `Ctrl+G`, also reachable from the `Search` menu
- **View settings** — word wrap, minimap, status bar, whitespace rendering, line numbers, and font size; theme and settings persist in `localStorage` across reloads
- **Fully client-side** — Monaco is bundled locally, so the built app needs no network access after the initial load

## How saving works

Saving downloads the file to your browser's download folder (via `Blob`):

- A file opened from disk saves immediately under its original name with `Ctrl+S`.
- An untitled file asks for a file name first, and the extension for the current language is appended if you leave it off — type `app` in a JavaScript tab and it downloads as `app.js`.
- `Save As` always asks, and `Save All` downloads every tab, prompting once per dirty untitled tab.

## Getting started

Requirements: Node.js `^20.19.0` or `>=22.12.0`.

```bash
npm install
npm run dev
```

Then open <http://localhost:5173>.

| Script           | Description                          |
| ---------------- | ------------------------------------ |
| `npm run dev`    | Start the Vite dev server            |
| `npm run build`  | Build the production bundle in `dist` |
| `npm run preview`| Serve the production bundle locally  |
| `npm run lint`   | Run ESLint                           |

## Keyboard shortcuts

| Shortcut            | Action                                   |
| ------------------- | ---------------------------------------- |
| `Ctrl+S`            | Save (download)                          |
| `Ctrl+Shift+S`      | Save As                                  |
| `Ctrl+Alt+S`        | Save All                                 |
| `Ctrl+O`            | Open file(s)                            |
| `Ctrl+Alt+W`        | Toggle word wrap                         |
| `Ctrl+F` / `Ctrl+H` | Find / Replace                           |
| `Ctrl+G`            | Go to line                               |
| `F3` / `Shift+F3`   | Find next / previous                     |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo                              |
| `Shift+Alt+Down`    | Duplicate line                           |
| `Alt+Up` / `Alt+Down` | Move line up / down                    |
| `Ctrl+Shift+K`      | Delete line                              |

## Tech stack

- [React 19](https://react.dev) for the UI
- [Vite 8](https://vite.dev) for dev server and builds
- [Tailwind CSS v4](https://tailwindcss.com) for styling, with class-based dark mode
- [Monaco Editor 0.58](https://microsoft.github.io/monaco-editor) for editing, bundled locally

## Project structure

```
src/
  App.jsx               Editor lifecycle, tabs, file open/save, settings
  components/
    MenuBar.jsx         File/Edit/Search/View/Language menus
    Toolbar.jsx         Toolbar buttons
    TabBar.jsx          Editor tabs
    StatusBar.jsx       Status bar and language selector
    Dialogs.jsx         Save As and unsaved-changes dialogs
    Icons.jsx           Inline SVG icons
  lib/
    languages.js        Extension <-> Monaco language mapping
    files.js            Blob download helper
  index.css             Tailwind setup and dark-mode variant
  main.jsx              App entry point
```

## Behavior notes

- Settings persist across reloads; tabs and unsaved content do not — reloading starts fresh with one untitled tab.
- Because saving is a browser download, each `Save` produces a new downloaded copy rather than overwriting the original file on disk.
- Files are read and saved as UTF-8 text.

## License

MIT — see [LICENSE](LICENSE). Dependencies retain their own licenses.
