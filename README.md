# Auto Detailing Sites

A multi-page site for [autodetailingsites.com](https://autodetailingsites.com). It is a small studio that sells websites to auto detailers. Prices, navigation, and the contact email live in `src/site.config.json`.

## Edit

1. Change prices, the public email, or the nav in `src/site.config.json`.
2. Change page copy in `src/pages/`.
3. Change questions in `src/faqs.json`.
4. Run `node build.mjs`. Output goes to `dist/`.

Do not put a personal name, a home address, or a personal email in the repo. The public address is `hello@autodetailingsites.com`.

The quote form keeps the Netlify form name `website-review`. In the Netlify dashboard, point the form notification at the studio inbox. That setting stays in Netlify, not in this repository.

Google Analytics and the Meta pixel load only after a visitor scrolls, clicks, or types. The measurement IDs are in `src/script.js`.

Newsreader and Figtree are self-hosted under the SIL Open Font License.

The social image at `public/og-image.jpg` repeats the three prices. If you change prices, update that image so shares stay accurate.

## Deploy

Netlify builds with `node build.mjs` and publishes `dist/`. See `netlify.toml`.

Canonical URLs use `https://autodetailingsites.com`.

## Preview

From the repo root, after a build:

```bash
python3 -m http.server 4173 --directory dist
```

On Windows, `preview-server.ps1` serves the `dist` folder and falls back to `404.html`.
