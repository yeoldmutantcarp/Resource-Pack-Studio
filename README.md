# Voxel Studio — Minecraft Resource Pack Creator

Voxel Studio is a Minecraft resource-pack and pixel-texture editor built with React and Vite. Use it in your browser or install the Windows desktop app.

## Live website

- **[Open Voxel Studio With GitHub](https://yeoldmutantcarp.github.io/Resource-Pack-Studio/)**
- **[Open Voxel Studio on Vercel](https://voxel-studio-six.vercel.app/)**

This production deployment is currently built from the repository source. It is a direct Vercel deployment; automatic GitHub-to-Vercel redeployment will be available after connecting the GitHub login to the Vercel account.

## Download the Windows desktop app

**[Download Voxel Studio for Windows (.exe)](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/latest)**

Or visit the [latest release page](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/latest).

## Older Windows EXE versions

The previous installers are kept available here. Each link downloads the original 64-bit Windows installer; the release-page link includes that version's notes.

| Version | Download EXE | Release page |
|---|---|---|
| 1.2.0 | [Voxel-Studio-Setup-1.2.0.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.2.0/Voxel-Studio-Setup-1.2.0.exe) | [v1.2.0 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.2.0) |
| 1.1.1 | [Voxel-Studio-Setup-1.1.1.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.1.1/Voxel-Studio-Setup-1.1.1.exe) | [v1.1.1 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.1.1) |
| 1.1.0 | [Voxel-Studio-Setup-1.1.0.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.1.0/Voxel-Studio-Setup-1.1.0.exe) | [v1.1.0 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.1.0) |
| 1.0.9 | [Voxel-Studio-Setup-1.0.9.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.9/Voxel-Studio-Setup-1.0.9.exe) | [v1.0.9 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.9) |
| 1.0.8 | [Voxel-Studio-Setup-1.0.8.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.8/Voxel-Studio-Setup-1.0.8.exe) | [v1.0.8 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.8) |
| 1.0.7 | [Voxel-Studio-Setup-1.0.7.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.7/Voxel-Studio-Setup-1.0.7.exe) | [v1.0.7 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.7) |
| 1.0.6 | [Voxel-Studio-Setup-1.0.6.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.6/Voxel-Studio-Setup-1.0.6.exe) | [v1.0.6 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.6) |
| 1.0.5 | [Voxel-Studio-Setup-1.0.5.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.5/Voxel-Studio-Setup-1.0.5.exe) | [v1.0.5 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.5) |
| 1.0.4 | [Voxel-Studio-Setup-1.0.4.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.4/Voxel-Studio-Setup-1.0.4.exe) | [v1.0.4 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.4) |
| 1.0.3 | [Voxel-Studio-Setup-1.0.3.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.3/Voxel-Studio-Setup-1.0.3.exe) | [v1.0.3 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.3) |
| 1.0.2 | [Voxel-Studio-Setup-1.0.2.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.2/Voxel-Studio-Setup-1.0.2.exe) | [v1.0.2 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.2) |
| 1.0.1 | [Voxel-Studio-Setup-1.0.1.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.1/Voxel-Studio-Setup-1.0.1.exe) | [v1.0.1 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.1) |
| 1.0.0 | [Voxel-Studio-Setup-1.0.0.exe](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/download/desktop-v1.0.0/Voxel-Studio-Setup-1.0.0.exe) | [v1.0.0 release](https://github.com/yeoldmutantcarp/Resource-Pack-Studio/releases/tag/desktop-v1.0.0) |

Older installers may not include features, fixes, or compatibility updates from the latest version. Use the latest release unless you specifically need an earlier build.

The desktop edition opens Voxel Studio in its own Windows application window. Run the installer, follow the setup prompts, then launch **Voxel Studio** from the Start Menu or desktop shortcut. It is built for 64-bit Windows.

The app keeps projects in its local application storage. An internet connection is required to download the upstream vanilla texture images. The installer is currently unsigned, so Windows may show a security warning before first launch.

The Windows installer is built from this repository by `.github/workflows/desktop-release.yml` using Electron and electron-builder.

## Minecraft version selector and asset archives

The separate **Minecraft Type** and **Minecraft Version** controls let you choose the Java or Bedrock version your resource pack is being prepared for. The selector is populated from version archives and includes stable releases plus available snapshots, pre-releases, and Bedrock previews.

- **Java Edition:** every archived branch with individual vanilla texture images from **1.6.1 onward**, including historical releases and available snapshots and pre-releases. The selected branch supplies that version's texture files. Its resource-pack format is read from that version's metadata when available, with compatibility values for older releases. Versions before 1.6.1 use legacy texture atlases rather than separate PNGs and are not supported by the individual-texture editor.
- **Bedrock Edition:** Mojang sample-pack releases and previews, plus archived stable/beta sample packs back to the **1.16.x** content line. The selected sample pack supplies its own texture files and minimum engine version for the exported manifest.
- **Find any archived version quickly:** the version search filters the complete source lists. You can also type an exact branch/tag ID and use **Load ID**; Voxel Studio checks that source archive and only adds it to the selector if usable texture images are found.
- The bundled first-load libraries are Java **26.3** and Bedrock sample pack **1.26.60.5** (the 26.63 content line). Other versions are downloaded when selected, then cached for the current session.

Version choices are drawn from the actual upstream archives, not generated compatibility guesses. Java's individual-PNG archive begins at 1.6.1; older Java versions use combined atlas textures that this editor cannot split into per-block images. The archived Bedrock sample-pack history begins in the 1.16.x content line. An exact ID that has no matching upstream texture archive will show an error instead of exporting a pack for the wrong version. For historical versions, the Blocks and Items tabs are organised from that version's individual texture files, while the current bundled libraries also include the editor's richer block/item registry mappings.

## Editor features

- 15 tools: pencil, brush, eraser, fill bucket, eyedropper, line, rectangle, filled rectangle, ellipse, filled ellipse, spray, brighten, darken, replace colour, and pixel noise.
- Brush sizing, undo/redo, horizontal and vertical flip, grid, zoom, and 8×8 to 128×128 canvases.
- PNG/WebP import with original image dimensions, PNG export, separate **Open Colour Picker** button and pop-up, the always-visible drawing-colour strip, the right-hand Colour Palette sidebar, quick swatches, editable HEX value, and live preview.
- Automatic session recovery using IndexedDB, with legacy autosave migration; manually saved projects remain available in My projects.
- **New Project** saves the project currently open to My projects before starting a separate, clean workspace, so switching projects does not overwrite the previous one.
- Separate Minecraft Type and Minecraft Version selectors. Choose from the archived Java release/snapshot list or Bedrock stable/preview sample-pack list; selecting a version loads its matching textures and export compatibility metadata.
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
