# Aura Studio for Windows

The Electron desktop build opens the bundled interface from disk, uses Windows' native Open and Save As dialogs, and performs file reads, conversions, and writes on the device. The installed app blocks outbound HTTP(S) and WebSocket requests. It does not upload selected files. The existing managed Web Preview is separate and still requires an internet connection.

## Build on Windows

Requirements: 64-bit Windows, Node.js 22 or later, and Corepack (included with Node.js).

```powershell
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install
pnpm desktop:dev
```

Create an installable Windows x64 NSIS installer:

```powershell
pnpm desktop:dist:win
```

The installer is written to `release\Aura-Studio-Windows-x64-0.1.0.exe` (the version comes from `package.json`). For a no-installer portable bundle, use `pnpm desktop:portable:win`; it writes `release\Aura-Studio-Windows-x64-0.1.0.zip`. Extract the ZIP and launch `Aura Studio.exe` from its folder.

All Windows packages in this prototype are unsigned, so Windows may show a SmartScreen or unknown-publisher warning. The initial dependency install/build needs network access to obtain packages; once installed or packaged, Aura Studio itself works offline.

## Run offline

Install the generated `.exe`, or extract the portable ZIP, then disconnect from the internet and launch Aura Studio. Use **Open** to select one or multiple local files and **Export** to choose a format and destination with the Windows Save As dialog. Canceling either dialog leaves the source file unchanged. File previews and conversions are local to the application session; this prototype does not retain a file library between launches.

## Development

`pnpm desktop:dev` builds the Vite UI and opens it in Electron. `pnpm build` also produces the static site in `dist` for the managed web Preview. That web Preview continues to use the browser's file picker and downloads and is not an offline Windows installer.
