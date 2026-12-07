# Voxel Studio — Minecraft Resource Pack Creator

Voxel Studio is a browser-based Minecraft resource-pack and pixel-texture editor built with React and Vite. It uses a multi-file project structure and is configured to publish from this repository with GitHub Pages.

## Features in this build

- Searchable starter asset catalog for blocks, items, mobs, and GUI textures.
- Pixel canvas with brush, eraser, flood fill, and eyedropper tools.
- 8×8, 16×16, 32×32, and 64×64 canvas sizes, zoom, and pixel grid.
- Colour palette and custom colour picker.
- Undo and redo for drawing strokes, imports, and canvas resets.
- PNG/WebP import and PNG export.
- Local project saving in the current browser.
- Pack metadata editor and downloadable Bedrock `.mcpack` / Java `.zip` starter exports.
- Responsive dark interface for desktop and smaller screens.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with:

```bash
npm run build
npm run preview
```

## Publish with GitHub Pages

The repository includes `.github/workflows/deploy.yml`. On a push to `main`, GitHub Actions installs dependencies, builds the Vite app, and deploys `dist` to GitHub Pages.

In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The site will be published at:

`https://yeoldmutantcarp.github.io/Resource-Pack-Studio/`

## Scope and compatibility notes

This is an independent starter editor, not a pixel-perfect copy of ResourcePackCreator and not yet a complete replacement for it. The asset list is a small starter catalogue; the editor currently paints one active texture. The layer panel is a UI foundation rather than a complete multi-layer compositing engine. Exports package the currently selected texture with edition-specific metadata, but they do not yet implement every vanilla asset path, every Java/Bedrock conversion rule, animated textures, 3D mob/skin editing, cloud accounts, collaboration, or a public community library. Always test an exported pack in the Minecraft version and edition you target.

Not affiliated with or endorsed by Mojang or Microsoft. Minecraft is a trademark of Mojang Synergies AB.
