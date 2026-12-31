# Digger

Make a pixel-art banner for your profile, a repository preview, or your desktop. Pick a landscape, add a tiny traveler, then drag your message into place.

**[Get Digger.html](downloads/Digger.html)** · Choose **Download raw file** on GitHub and open the saved file in a modern browser. The editor, artwork, icons, and fonts work offline.

![Digger showing a traveler at Alpine Lake and six landscape choices](docs/editor.png)

## Make a banner

1. Choose **Scene** and pick Alpine Lake, Cherry Vale, Red Canyon, Starfall Bay, Palm Cove, or Neon City. Keep the same scene, size, sky settings, and seed to reproduce a landscape. Enter a seed from 1 to 99,999 or use the refresh button for another variation.
2. In **Character**, choose the traveler, fox, cat, wizard, robot, or no character. Switch sides and adjust the scale.
3. In **Text**, edit the heading and subtitle. Choose a typeface, color, and outline. Drag the lettering or focus the preview and press the arrow keys. Hold Shift for larger steps.
4. Select **Size**, rename the design using the pencil, and click **Export PNG**. The download uses your design name.

| Preset | PNG dimensions |
| --- | ---: |
| Profile banner | 1500 × 500 |
| Wide header | 1600 × 400 |
| GitHub social preview | 1280 × 640 |
| Desktop wallpaper | 1920 × 1080 |

To make a GitHub repository card, export the social preview size and upload the PNG under **Settings → General → Social preview** in your repository.

## Saving and undo

The editor autosaves your current design in this browser. **My designs** stores up to 16 editable snapshots. Use Ctrl/⌘ + Z to undo and Ctrl/⌘ + Shift + Z to redo, including after a shuffle, reset, or snapshot load.

Local storage depends on the browser and file location. Moving the file or clearing browser data can make snapshots unavailable. If storage is disabled, you can still edit and export. Keep a PNG of any finished artwork you want to retain.

## Development

Use Node.js 22 or 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

The source entry point is `index.html`. Vite bundles the standalone editor into `dist/index.html` with `npm run build`. To refresh the downloadable copy after testing, run

```sh
npm test
cp dist/index.html downloads/Digger.html
```

Tests use Playwright Core with an installed Chrome or Chromium browser. Set `CHROMIUM_PATH` to the browser executable if it isn't detected. The tests serve only the built document, block external requests, exercise editing and storage, check narrow layouts, and compare downloaded PNGs with the preview canvas.

## How it works

- [Landscape renderer](app/landscape.ts) draws seeded mountains, skylines, clouds, water reflections, and foreground details on a small canvas. [Palettes](app/palettes.ts) control the colors.
- [Sprites](app/sprites.ts) are drawn from character grids. The [compositor](app/render.ts) enlarges the landscape with nearest-neighbor scaling and draws the character and type at export resolution.
- [Design state and history](app/model.ts) keep the controls, snapshots, and undo steps consistent.

The standalone HTML includes the license notices for [Lucide](https://lucide.dev/) icons and the DM Sans, Press Start 2P, Silkscreen, and VT323 fonts distributed through [Fontsource](https://fontsource.org/). Several Lucide icons were selected with Supericons.
