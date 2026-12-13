# ez4dev

[ez4dev](https://aicommands79-debug.github.io/ez4dev-source/) is a static React app for game and web developers. Vite builds the site, Tailwind handles utility styles, and React Router handles navigation. No application server, API credentials or database are required.

The [catalog](https://aicommands79-debug.github.io/ez4dev-source/tools/) supports English and Turkish search, categories and alphabetical sorting. The home page rotates three suggestions daily. Workspaces include keyboard shortcuts, zoom, touch controls and undo/redo.

- **Sprites and images** · Sprite slicer, pixel art scaler, tile tester, palette and contrast, atlas builder, image converter, SVG optimizer, EXIF and GPS inspector.
- **Audio and motion** · Retro effects, WAV trimming and loop testing, cubic Bézier editor.
- **Text and data** · JSON and Base64, CSV and TSV conversion, JSON and text diff, Markdown preview, JavaScript regular expressions.
- **Maps and codes** · Tiled map inspector and QR code generator.

## Local development

Use Node.js 22.12+ or a newer supported Node release.

```sh
npm ci
npm run dev
```

## Production

```sh
npm run build
npm run preview
```

Push to `main` to deploy `dist/` through GitHub Actions. Vite uses the GitHub Pages base path `/ez4dev-source/`. The build generates a page with English metadata and crawlable instructions for each route. Both directory indexes and extensionless HTML routes are supported. Hosts with SPA rewrites should serve matching files before the fallback. A compatible `_redirects` file is included.

The browser requests Plus Jakarta Sans and JetBrains Mono from Google Fonts. All tool code, including JSZip and the GIF encoder, is bundled locally. Language and theme are saved in local storage. Inputs remain in the current workspace and are discarded when switching tools or reloading.

The 336 × 250 advertising slot scales down proportionally on narrow displays. It contains no advertising script. Before enabling ads, configure the publisher account and update the privacy page to reflect the actual integrations.

## Tests

```sh
npx playwright install firefox chromium
npm test
```

Playwright starts a local Vite server if needed. To test the production build in PowerShell, run `npm run build`, then `$env:TEST_BUILD = '1'` and `npm test`. For Chromium, install its Playwright browser and run `npx playwright test --browser chromium`.

Run `npm run test:accessibility` for Chromium layout and axe checks in both languages and themes. The default Firefox suite includes these checks as well.

## Adding tools

1. Create a default-exported React component under `src/tools/` that accepts `lang` and renders `Workbench`. Image tools can use `useImage` for file selection, dropping and sample restoration.
2. Register a lazy import, unique slug, module ID, code, category, search keywords and English and Turkish metadata in `src/toolsRegistry.js`. This populates the catalog, home suggestions, quick switcher, route and static build.
3. Add usage steps, shortcuts and FAQs under the same slug in `src/guides.js`. Add a matching icon in `src/PixelArt.jsx`.
4. Cover the new workspace in `tests/` and run the build and tests.
