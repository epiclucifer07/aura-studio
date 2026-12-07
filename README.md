# ✨ Aura Studio

**A calmer home for the files you create, read, and organize.** Aura Studio is a local-first, multi-tab workspace prototype for opening files, viewing supported formats, and making lightweight exports.

<p align="center">
  <a href="https://github.com/epiclucifer07/aura-studio/releases/download/v0.1.0/Aura-Studio-Windows-x64-0.1.0.zip"><strong>⬇️ Download for Windows (x64)</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/epiclucifer07/aura-studio/releases">View all releases</a>
</p>

The current download is an unsigned portable ZIP; Windows may show a SmartScreen warning. No macOS or Linux app package is available yet.

<p align="center">
  <img src="docs/images/aura-studio-home.png" alt="Aura Studio home screen showing the warm, cream-and-caramel workspace, file actions, recent files, and creative workspaces" width="100%">
</p>

<p align="center">
  🧭 Local-first workflow&nbsp; · &nbsp;🗂️ Multi-format previews&nbsp; · &nbsp;📤 Lightweight exports&nbsp; · &nbsp;🪟 Offline Windows desktop
</p>

> **Prototype status:** Aura Studio is not a full document editor or cloud-storage service. The browser workspace requires an internet connection to load, but the app processes selected files on the device.

## 🌟 Highlights

- **One workspace, many file types:** dedicated areas for Documents, Sheets, Slides, PDF, Photos, Video, Audio, Code, and Files.
- **Keep your place:** multi-file tabs, search, favorites, sorting, grid/list views, and simple/advanced modes.
- **Preview locally:** view formats supported by the browser or Electron/Chromium renderer without uploading files through the app.
- **Export what is supported:** images to PDF, PNG, or JPEG; text to PDF, TXT, Markdown, or HTML; and CSV/TSV delimiter conversion.
- **Choose your workflow:** use the browser prototype or run the packaged Windows desktop app offline.

## 📸 Screenshot

The screenshot below is captured from the running Aura Studio app.

![Aura Studio home screen](docs/images/aura-studio-home.png)

## 🚀 Run the browser app

**Requirements:** Node.js 22 or later and Corepack.

```bash
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install
pnpm dev
```

Vite serves the app at `http://localhost:3000`. In the browser version, files are selected with the browser’s local file picker and exports are downloaded through the browser.

For a production build:

```bash
pnpm check
pnpm build:web
```

The static site is written to `dist/`. `pnpm build:web` uses root-based asset paths for hosting; `pnpm build` keeps relative asset paths for Electron.

## ☁️ Deploy the browser app to Vercel

The included [`vercel.json`](vercel.json) configures the frozen pnpm install, Vite build, `dist/` output, and SPA fallback. Deployment serves the browser app only; it does not run the Electron desktop shell.

The top-bar download control detects the visitor’s platform. At present, **Windows x64 is the only packaged desktop build**. It downloads the [published Windows ZIP](https://github.com/epiclucifer07/aura-studio/releases/download/v0.1.0/Aura-Studio-Windows-x64-0.1.0.zip) by default; set `VITE_WINDOWS_DOWNLOAD_URL` in the Vercel project only if you want to override that host. The ZIP is about 157 MB, above Vercel Hobby’s documented 100 MB static-file limit, so it is hosted on GitHub Releases instead. See [`DEPLOY_VERCEL.md`](DEPLOY_VERCEL.md) for deployment steps and details.

## 🪟 Build the Windows desktop app

**Requirements:** 64-bit Windows, Node.js 22 or later, and Corepack.

```powershell
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install
pnpm desktop:dev
```

Create the portable Windows x64 ZIP:

```powershell
pnpm desktop:portable:win
```

The package is written to `release\Aura-Studio-Windows-x64-0.1.0.zip`. Extract it and run `Aura Studio.exe`. The package is unsigned and may show a SmartScreen or unknown-publisher warning. See [`DESKTOP.md`](DESKTOP.md) for details.

## 🔐 Privacy and security

- The app processes selected file contents locally; it does not upload them through its file workflow.
- Browser tabs and open-file state are temporary and are not retained between launches or refreshes.
- The Electron renderer uses context isolation, sandboxing, and disabled Node integration. A narrow preload bridge handles native Open and Save As dialogs.
- The packaged desktop runtime blocks outbound HTTP(S) and WebSocket requests.

## 🧭 Supported formats and current limits

| Area | Formats recognized | Current behavior |
| --- | --- | --- |
| Audio | MP3, WAV | Local playback where the renderer supports the encoding |
| Video | MP4, MKV, MOV, MPEG/MPG, WEBM | Playback depends on the available codec support |
| Images | JPEG/JPG, PNG, WebP, GIF, SVG, BMP, ICO and more | Preview and supported image exports |
| Documents and code | TXT, MD, RTF, HTML, CSS, JS/TS, JSON, XML, YAML, SQL and related types | Read-only text preview |
| Tables and slides | CSV/TSV, XLS/XLSX/ODS, PPT/PPTX/ODP | CSV/TSV preview and delimiter conversion; other office formats are recognized but lack full viewers |
| PDF | PDF | Read-only preview and PDF export from supported text/image sources |

Editing tools are not active; current previews are read-only. Open tabs and workspace state do not persist after closing. Text-to-PDF supports basic Latin text only. Format recognition does not guarantee that every codec or file variant will play or preview correctly.

## 📜 License

No license has been added yet. Do not assume permission to reuse, modify, or redistribute this project until a license is chosen.

## 🤝 Contributing

Please preserve the local-first behavior, Electron security boundaries, and honest labeling of prototype features. Before submitting a change, run:

```bash
pnpm check
pnpm build
```
