# Aura Studio

**A local-first file workspace prototype with an offline Windows desktop shell.** Aura Studio brings common local file previews and lightweight exports into one calm, multi-tab workspace. It is a prototype, not a full document editor or cloud-storage service.

## Project status

- **Web app:** the Vite browser build can be deployed as a static site on Vercel and requires an internet connection.
- **Windows desktop:** Electron packages the interface locally and uses Windows-native Open and Save As dialogs. Packaged desktop runtime blocks outbound HTTP(S) and WebSocket requests.
- **Data handling:** selected files are processed on the device and are not uploaded by the application. Open tabs and their contents are session-only and are not retained between launches.
- **License:** no license has been added yet. Until one is chosen, do not assume permission to reuse, modify, or redistribute this project.

## Features

- Dedicated areas for Documents, Sheets, Slides, PDF, Photos, Video, Audio, Code, and Files.
- Multi-file tabs with switching, closing, pinning, reordering, and session-only unsaved-state indicators.
- Local file search, favorites, sorting, grid/list views, and a simple/advanced interface mode.
- Read-only previews for formats supported by the browser or Electron/Chromium renderer.
- Local exports: images to PDF, PNG, or JPEG; text to PDF, TXT, Markdown, or HTML; CSV/TSV delimiter conversion; and an unchanged-original option when conversion is unavailable.
- Offline Windows app package with native file-selection and export-destination dialogs.

## Supported file focus

| Area | Formats recognized | Current behavior |
| --- | --- | --- |
| Audio | MP3, WAV | Local playback where supported by the system renderer |
| Video | MP4, MKV, MOV, MPEG/MPG, WEBM | Local playback when the file codec is supported |
| Images | JPEG/JPG, PNG, WebP, GIF, SVG, BMP, ICO and more | Preview depends on the renderer; image conversion is offered for previewable images |
| Documents and code | TXT, MD, RTF, HTML, CSS, JS/TS, JSON, XML, YAML, SQL and related types | Read-only text preview when classified as text |
| Tables and slides | CSV/TSV, XLS/XLSX/ODS, PPT/PPTX/ODP | CSV/TSV can be previewed as text and delimiter-converted; other office formats are identified but do not yet have full viewers |
| PDF | PDF | Read-only renderer preview and local PDF export from supported text/image sources |

Format recognition does not guarantee that every codec or file variant can be decoded. Video playback depends on the Windows/Electron codec stack. Unsupported conversions remain unavailable; the original-file option preserves the source.

## Run the web prototype

Requirements: Node.js 22 or later and Corepack.

```bash
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install
pnpm dev
```

Vite serves the development preview on port `3000`. In the browser version, opening files uses the browser's local file picker and exporting uses browser downloads. For an optimized static build, run:

```bash
pnpm check
pnpm build:web
```

The generated site is in `dist/`. `pnpm build:web` emits root-based asset paths for hosting; `pnpm build` remains the relative-path build used by the Electron shell.

## Deploy the browser app to Vercel

The project includes `vercel.json` with the frozen pnpm install command, the Vite build, the `dist/` output directory, and an SPA fallback. The browser app needs no environment variables; to enable the Windows download button, configure `VITE_WINDOWS_DOWNLOAD_URL` with a public direct-download URL. See [DEPLOY_VERCEL.md](DEPLOY_VERCEL.md) for dashboard and CLI steps. The Vercel deployment hosts the browser app only; it does not host the offline Electron desktop shell.

## Build and run the Windows desktop app

Requirements: 64-bit Windows, Node.js 22 or later, and Corepack. From the project root:

```powershell
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install
pnpm desktop:dev
```

Create a portable Windows x64 ZIP:

```powershell
pnpm desktop:portable:win
```

The ZIP is written to `release\Aura-Studio-Windows-x64-0.1.0.zip` for this version. Extract it and run `Aura Studio.exe` from the extracted folder.

Create an installable Windows x64 NSIS installer:

```powershell
pnpm desktop:dist:win
```

The installer is written to `release\Aura-Studio-Windows-x64-0.1.0.exe`. The versioned filenames use the `version` in `package.json`. Windows packages are unsigned in this prototype and may trigger SmartScreen or an unknown-publisher warning. The first dependency install/build requires internet access to download packages; the installed or extracted desktop app runs from its bundled local files without a network connection.

See [DESKTOP.md](DESKTOP.md) for the Windows-specific run and packaging notes.

## Electron security model

The renderer runs with context isolation, sandboxing, and Node integration disabled. A narrow preload bridge exposes only the native multi-file picker and Save As operation. File paths stay in the main process; the renderer receives selected file bytes and export data through IPC. The packaged app loads the bundled Vite output from disk and blocks outbound HTTP(S) and WebSocket requests.

## Known limitations

- Editing tools are not active; current previews are read-only.
- Open files and workspace state do not persist after the app closes.
- Office documents and spreadsheets beyond CSV/TSV are recognized but do not yet have full preview/editing support.
- Text-to-PDF currently supports basic Latin text; scripts requiring embedded fonts are not supported.
- Audio/video codec support varies by device and file encoding.
- The NSIS installer and Windows dialog flow should be built and smoke-tested on a native Windows or supported x64 build host. The portable Windows x64 package can be produced separately.

## Contributing

Changes should preserve the local-first behavior, renderer security boundaries, and honest labeling of prototype features. Before submitting a change, run:

```bash
pnpm check
pnpm build
```
