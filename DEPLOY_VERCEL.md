# Deploy Aura Studio to Vercel

Aura Studio’s Vercel target is the **browser app** built with React and Vite. Vercel serves the static files in `dist`; it does not run the Electron desktop shell. The app needs no server-side secrets. Files selected in the browser are processed client-side, but the deployed website itself requires an internet connection.

## Deploy with the Vercel CLI

1. Extract this project pack and open a terminal in the folder containing `package.json`.
2. Install the pinned package manager and dependencies, then run the checks:

   ```bash
   corepack enable
   corepack prepare pnpm@11.25.0 --activate
   pnpm install --frozen-lockfile
   pnpm check
   pnpm build:web
   ```

3. Deploy a preview, then publish to production:

   ```bash
   pnpm dlx vercel@latest
   pnpm dlx vercel@latest --prod
   ```

   The first CLI run prompts you to sign in and link or create a Vercel project. The second command deploys the linked project to production.

## Deploy through the Vercel dashboard

Put the extracted project in a Git repository that you control, then import that repository as a new Vercel project. Set the project root to the directory containing `package.json`. The included `vercel.json` supplies the install command, build command, output directory, and single-page-app fallback. The Windows download button already points to the public GitHub Release; set `VITE_WINDOWS_DOWNLOAD_URL` only if you want to use a different host.

## Configuration in this pack

- Install: `pnpm install --frozen-lockfile`
- Build: `pnpm build:web`
- Output directory: `dist`
- SPA fallback: unknown paths serve `index.html`

`pnpm build:web` writes root-based asset URLs for Vercel. The existing `pnpm build` command remains the relative-path build used by the Electron desktop package.

## Device-aware download button

The top-bar button detects the visitor’s device. At present, only the Windows x64 portable ZIP exists. On Windows, it downloads [Aura Studio 0.1.0 from GitHub Releases](https://github.com/epiclucifer07/aura-studio/releases/download/v0.1.0/Aura-Studio-Windows-x64-0.1.0.zip). Other platforms see that a native build is not available yet.

The release ZIP is hosted outside Vercel and is about 157 MB. Vercel’s documented Hobby static-file upload limit is 100 MB, so do not put this ZIP into the Vercel project pack on that plan. To use a different host, configure `VITE_WINDOWS_DOWNLOAD_URL` with its public direct-download URL and redeploy. For a cross-origin host, serve the file with `Content-Disposition: attachment`. This variable is embedded into the browser build, so it must not contain private tokens or credentials. See [Vercel limits](https://vercel.com/docs/limits) for current plan limits.

## What the deployment does not include

This is a static web deployment, not a Windows installer. It does not host the Electron shell or provide native Windows file dialogs. For the offline desktop app, build the Windows package separately using the commands in [README.md](README.md#build-and-run-the-windows-desktop-app).

## Official Vercel references

- [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Static configuration with `vercel.json`](https://vercel.com/docs/project-configuration/vercel-json)
- [Vercel package managers](https://vercel.com/docs/package-managers)
