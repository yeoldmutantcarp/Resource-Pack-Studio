# Voxel Studio — Minecraft Resource Pack Creator

Voxel Studio is a browser-based Minecraft resource-pack and pixel-texture editor built with React and Vite.

## Current vanilla asset libraries

The editor has separate edition selectors so Java and Bedrock texture paths are not mixed:

- **Java Edition 26.3:** 1,286 block IDs, 1,658 item IDs, and all **3,964 vanilla texture PNG files**. The texture-path list has been checked file-for-file against the complete `InventivetalentDev/minecraft-assets` `26.3` asset tree: 3,964 upstream files, 3,964 catalog entries, zero missing paths, zero extra paths, and zero duplicates. Open **All textures** in the editor to browse the complete set.
- **Bedrock Edition 26.63:** 1,353 block definitions, 504 item texture mappings, and 8,232 vanilla texture image files from Mojang's 1.26.60.5 sample pack. Bedrock 26.63 is a hotfix on the 26.60 content line, so the sample content pack version is 1.26.60.5.

The browser contains Blocks, Items, Block textures, Item textures, Entity textures, GUI, Particles, Environment, Other textures, and All textures categories. Search works across the currently selected category. Many blocks use several constituent texture files; select a texture face/variant when the catalog supplies multiple paths, or open the full texture library to edit a component image directly.

## Editor features

- 15 tools: pencil, brush, eraser, fill bucket, eyedropper, line, rectangle, filled rectangle, ellipse, filled ellipse, spray, brighten, darken, replace colour, and pixel noise.
- Brush sizing, undo/redo, horizontal and vertical flip, grid, zoom, and 8×8 to 128×128 canvases.
- PNG/WebP import, PNG export, custom palette, and live preview.
- Browser-local project saving.
- Java ZIP and Bedrock MCPACK export with edition-specific resource paths and metadata.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
npm run preview
```

## GitHub Pages

The repository includes `.github/workflows/deploy.yml`. Pushes to `main` build and deploy the `dist` folder automatically.

Website: https://yeoldmutantcarp.github.io/Resource-Pack-Studio/

## Scope and compatibility notes

This is an independent texture editor, not a pixel-perfect copy of ResourcePackCreator. It edits one 2D texture file at a time. It does not yet provide a 3D block/model editor, a face-aware multi-part 3D preview, animated texture timeline, player-skin editor, full mob model editor, cloud accounts, collaboration, or community sharing. Some special blocks (such as air, fluids, or model-driven blocks) do not have one standalone PNG; their constituent images are available in the full texture categories, and composite models may require editing multiple source images. Bedrock's sample pack is supplied as a versioned Mojang reference; check exported packs in the exact Minecraft version you're targeting.

Asset metadata and textures are sourced from:
- Java assets: https://github.com/InventivetalentDev/minecraft-assets/tree/26.3
- Java block/item registry: https://github.com/mj41/mc26-data/tree/mc-26.3
- Official Bedrock sample pack: https://github.com/Mojang/bedrock-samples

Not affiliated with or endorsed by Mojang or Microsoft. Minecraft is a trademark of Mojang Synergies AB.
