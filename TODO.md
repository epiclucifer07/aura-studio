# Aura Studio Prototype — TODO

## 1. Desktop-style shell and navigation
- [x] Provide a polished, beginner-friendly browser prototype of Aura Studio’s desktop-style workspace.
- [x] Include clear sidebar navigation, top-bar actions, contextual tools, and status indicators.
- [x] Add a simple/advanced mode, tooltips, and a customizable navigation sidebar.
- [x] Keep the managed web Preview explicitly identified as a browser prototype; do not imply that the Preview has native Windows behavior or works offline.

## 2. Home and Files views
- [x] Home and Files views must demonstrate recent items, search, sorting, favorites, and grid/list presentation.
- [x] Surface quick actions and recently opened local files in a way that supports discovery.
- [x] Include an accessible home-screen CTA linking to the public v0.1.0 GitHub Release page while keeping the device-aware top-bar download control.

## 3. Universal local file opening and browser-supported previews
- [x] Provide a universal local-file selection flow.
- [x] Identify the selected file’s type and route it to an appropriate browser-supported preview.
- [x] Handle supported preview types usefully, and show clear feedback when a file cannot be previewed by the browser prototype.

## 4. Dedicated workspace areas
- [x] Demonstrate dedicated work areas for Documents, Sheets, Slides, PDF, Photos, Video, Audio, and Code.
- [x] Keep these areas beginner-friendly and consistent; represent advanced or not-yet-implemented editing features honestly as prototype UI.

## 5. Multi-file workspace tabs
- [x] Allow opening multiple files into workspace tabs, switching between tabs, and closing tabs.
- [x] Demonstrate pinning, reordering, and unsaved-state indicators.

## 6. Prototype limits and local-first framing
- [x] Focus this first version on navigation, universal local file opening, browser-supported previews, and multi-file tabs.
- [x] Do not claim the managed web Preview is a native Windows desktop app or works offline; identify the Electron build separately as the offline desktop shell, and do not imply that full editing is implemented.

## 7. Local export
- [x] Add an Export action for an opened file, with output formats suited to the selected file.
- [x] Generate PDF locally for browser-compatible image and text/table previews; offer suitable image, text, HTML, CSV, or TSV output where conversion is supported.
- [x] Preserve an original-download option for formats the browser prototype cannot convert, and clearly label unsupported conversions rather than presenting them as completed.
- [x] Keep export processing local to the browser in the managed web Preview and local to the app in the desktop build; provide clear completion or error feedback.

## 8. Offline Windows desktop app
- [x] Package Aura Studio as a Windows desktop application that opens the bundled UI from the device, with no network connection required at runtime.
- [x] Keep Electron security boundaries enabled: context isolation, no renderer Node integration, and a limited preload API.
- [x] Use the host operating system's native file picker for opening local files and native Save As dialog for exported files.
- [x] Keep document content and export generation on the device; do not upload selected files.
- [x] Provide a repeatable Windows x64 installer build and document how to build and run it locally.
- [x] Keep the managed Web Preview available separately and describe that it still needs network access.
- [ ] Produce the NSIS installer and smoke-test the Windows file dialogs on a native Windows or x64 Linux build host; this ARM64 sandbox cannot execute the x64 Linux NSIS compiler.
