# ez4dev

A static React app with six browser tools for game and web developers. Vite builds the site, Tailwind handles utility styles, and React Router handles navigation. No application server, API credentials or database are required.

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

Publish the contents of `dist/` at the root of a static site. The build generates a page with English metadata and crawlable instructions for each route. Both directory indexes and extensionless HTML routes are supported. Hosts with SPA rewrites should serve matching files before the fallback. A compatible `_redirects` file is included.

The browser requests Plus Jakarta Sans and JetBrains Mono from Google Fonts. All tool code, including JSZip and the GIF encoder, is bundled locally. Language and theme are saved in local storage. Inputs remain in the current workspace and are discarded when switching tools or reloading.

The advertisement rectangle reserves 336 × 250 pixels, with a compact 320 × 140 layout on shorter desktop screens. It contains no advertising script. Before enabling ads, configure the publisher account and update the privacy page to reflect the actual integrations.

## Tests

```sh
npx playwright install firefox
npm test
```

Playwright starts a local Vite server if needed. To test the production build in PowerShell, run `npm run build`, then `$env:TEST_BUILD = '1'` and `npm test`. For Chromium, install its Playwright browser and run `npx playwright test --browser chromium`.

## Adding tools

1. Create a default-exported React component under `src/tools/` that accepts `lang` and renders `Workbench`. Image tools can use `useImage` for file selection, dropping and sample restoration.
2. Register a lazy import, unique slug, module ID, code, and English and Turkish metadata in `src/toolsRegistry.js`. This populates the index, tool menu, route, and static build.
3. Add usage steps, shortcuts and FAQs under the same slug in `src/guides.js`. Add a matching icon in `src/PixelArt.jsx`.
4. Cover the new workspace in `tests/` and run the build and tests.
