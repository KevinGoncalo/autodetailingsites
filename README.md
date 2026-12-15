# Auto Detailing Sites

A multi-page site for [autodetailingsites.com](https://autodetailingsites.com). It is a small studio that sells websites to auto detailers. Prices and navigation live in `src/site.config.json`.

## Edit

1. Change prices or the nav in `src/site.config.json`.
2. Change page copy in `src/pages/`.
3. Change questions in `src/faqs.json`.
4. Run `node build.mjs`. Output goes to `dist/`.

Do not put a personal name, a home address, or any email address in the site. The quote form is the only contact path.

The quote form keeps the Netlify form name `website-review`. It posts to `/thank-you/` and uses a honeypot field named `company_website`. Form notification recipients are set in the Netlify dashboard, not in this repository.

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
