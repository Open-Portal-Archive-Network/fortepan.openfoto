# OpenFoto (Fortepan fork) — working guide

This is the OpenFoto fork of the Fortepan.hu frontend. The lead developer is **Enzo Angiulli**; the person working with Claude here is **Dana**, an interaction designer (HTML/CSS, some JS). Write code the way Enzo does (see "Code style" and the reference files below), and explain changes to Dana in plain language. Point out when Cursor or GitHub Desktop would help Dana.

## Stack at a glance

- **Eleventy 3** (static site generator) renders `src/` → `_dist/`. Templates are **Liquid**.
- **Webpack 5** bundles `src/site.js` (JS + SCSS) → `_compiled-assets/main.js|main.css`, which Eleventy copies into `_dist/`. No Babel: JS ships as written.
- **Stimulus 2** (`stimulus` package) for all behaviour. No React/Vue/jQuery.
- **Sass** (dart-sass via sass-loader) + PostCSS/Autoprefixer.
- Backend: a Drupal/Elasticsearch-style REST API (`/api/...`). Photos come from CloudFront (`PHOTO_SOURCE`) via `photoRes()` in `src/js/utils.js`.
- Maps: **OpenStreetMap via Leaflet** (`MAP_TYPE=openstreet`). Google Maps support still exists in the code but OpenFoto doesn't use it; don't add Google keys or Google-specific fixes.
- Hosting: Enzo's server. Branches named `site-*` pushed to the **Gitea** remote build and deploy automatically (`.gitea/workflows/site.yaml`, `Dockerfile`, `nginx.conf`). `netlify.toml`/`functions/` are legacy. Content editors used Forestry CMS (`.forestry/`, `*-cms.md` pages, `src/data/notifications.json`).
- Node **24.12.0** (`.nvmrc`, installed via nvm). npm, not pnpm.
- Build settings are documented in Enzo's **`AGENTS.md`** (table of every variable, how to add one). Read it before touching config.

## Commands

- `npm run dev` → clean, webpack, download branding (logo from `BRANDING_URL`), then webpack watch + `eleventy --serve` on **http://localhost:8080**. The app's preview config is `.claude/launch.json` (`fortepan-dev`, runs Node 24 from nvm).
- `npm run build` → validates config (`scripts/validate-build-config.js`), then a production build into `_dist/`.
- Changes to `.eleventy.js`, `webpack.config.js` or `.env` need a server restart (webpack watch doesn't re-read its config). Changes to `src/data/*.js` rebuild both Eleventy and webpack.

## Folder map

```
src/
  site.js            webpack entry: imports scss/styles.scss, js/stimulus, analytics, redirects
  api/               fetch wrappers per domain: search.js, lists.js, auth.js, tags.js, autosuggest.js
  components/<name>/ <name>.liquid + <name>-controller.js + <name>.scss  (auto-registered)
  layouts/<name>/    page layouts, same trio; base/base.liquid is the root layout
  pages/<locale>/    markdown pages per locale (en, hu, it, pl, fr); front matter picks layout + permalink
  data/              Eleventy global data, ALSO imported by browser JS (see warning below)
    siteConfig.js    committed; reads every site-specific value from process.env (.env),
                     plus fixed breakpoints. No real values or keys in this file
    lang.js          all UI strings: { hu: {...}, en: {...}, it, pl, fr }
  js/                app.js (body-class app state), utils.js, photo-manager.js, list-manager.js, stimulus.js
  scss/              globals: utils (rem()), breakpoints, colors, typography, helpers, layout, scopes
  static/            copied as-is (images/icons/24/*.svg used via inlineSVG)
plugins/inlineSVG.js custom Liquid tag {% inlineSVG src:"..." class:"..." %}
```

## How a feature is built (follow this pattern)

Use Enzo's map feature (commit `5eece40`) as the reference: `src/components/mapview/`, `src/components/mapmarker/`, `src/layouts/map/`, `src/pages/*/map.md`.

1. **Component folder** `src/components/foo/` with:
   - `foo.liquid`: markup with `data-controller="foo"`, targets as `data-foo-target="name"`, actions as `data-action="click->foo#onClick"`. Reusable markup that JS clones goes in `<template id="foo-template">`.
   - `foo-controller.js`: `export default class extends Controller`. Declare targets with `static get targets() { return ["name"] }` (getter form, **not** class fields). Use `connect()` for setup.
   - `foo.scss`: BEM-ish block `.foo`, elements `&__part`, modifiers/states `is-visible`, `is-selected`, `is-single`.
   - Controllers in `components/` and `layouts/` are auto-registered by `src/js/stimulus.js`; `foo/foo-controller.js` becomes the identifier `foo`. SCSS is auto-imported by the glob in `scss/styles.scss`. Nothing needs registering by hand.
2. **Include it** from a layout: `{% include foo/foo.liquid %}`.
3. **New page**: add `src/pages/<locale>/foo.md` for **every** locale with front matter `layout`, `title`, `permalink: /<locale>/foo/`. `en`/`hu`/`it`/`pl` get `locale` from `<locale>.11tydata.json`; `fr`'s data file is misnamed (`fr/en.11tydata.json`), so **fr pages set `locale: fr` in front matter**.
4. **Strings**: add keys to every locale in `src/data/lang.js` (group feature strings in a nested object like `map: { menu_label, no_results }`). In Liquid: `{{ lang[locale].key }}`, with `| default: lang.en.key` if a locale might lack it. In JS: `lang("key")` from `js/utils` (returns the key itself if missing).
5. **Nav links** live in `src/components/header-nav/header-nav.liquid` (desktop top links plus a `--hide-on-desktop` copy in the menu).

## Communication between pieces

- **Events, not imports**, between controllers: `trigger("mapview:show", { ...detail })` from `js/utils`, listened to in markup with `data-action="mapview:show@document->mapview#show"`. Event names are `component:verb`.
- **Global app state = classes on `<body>`**: `appState("is-map")`, `setAppState`, `removeAppState`, `toggleAppState` from `js/app`. Examples: `is-dev`, `is-map`, `theme--light`/`theme--dark`. CSS can key off these.
- Common UI events: `loader:show` / `loader:hide` (`{ id: "loaderBase" }`), `snackbar:show` (`{ message, status: "error", autoHide }`), `snackbar:hide`.
- Data loading goes through `js/photo-manager.js` → `api/search.js`. URL state through `getURLParams()`.

## Code style (match Enzo)

- Prettier: **no semicolons**, double quotes, 2 spaces, 120-char lines, trailing commas (es5). ESLint airbnb-base + prettier.
- Imports: `stimulus` first, external packages, blank line, then relative imports (`../../js/utils`, etc.).
- Module constants in `UPPER_SNAKE` at the top (`MAX_INDIVIDUAL_MARKERS`, `MARKER_PHOTO_LIMIT`).
- Bound handlers are stored in `connect()`: `this.boundLoad = this.load.bind(this)`.
- Event handlers named `onSomething`; call `e.preventDefault()` / `e.stopPropagation()` explicitly.
- `async/await` is fine; prefer `Promise.all` for parallel loads. Keep optional chaining out to match existing code.
- Comments are sparse, short and explain *why*.
- SCSS: sizes with `rem(16px)` (defined in `scss/utils.scss`); colors from `scss/colors.scss` (`$light-base`, `$dark-secondary`, `$primary`, ...); breakpoints `@media screen and (max-width: ($breakpoint-desktop - 1px))`; theme variants with `.theme--light &` / `.theme--dark &`; fonts via mixins `font-body`, `font-heading-bold`, `font-heading-demi` and classes `.h1`/`.h3`/`.caption`.
- Commit messages: short, often prefixed `Feat:` / `Fix:` / `chore:` (e.g. "Feat: Geotagging Map View").

## ⚠️ Gotchas

- **`src/data/*.js` runs in two places**: Node (Eleventy build) and the browser (webpack imports `siteConfig.js` and `lang.js`). Never `require` Node-only modules (`dotenv`, `fs`) there. In the browser `process` doesn't exist: every `process.env.X` that `siteConfig.js` reads **must be listed in webpack's `DefinePlugin`**, or the page throws "process is not defined" and all JS stops (no photos, search or map). See `AGENTS.md` "Adding a variable".
- `torem()` exists on `master` (fortepan.hu) but not on this line; code copied from master must be converted to `rem()`.
- `api/lists.js` and `api/tags.js` still switch to `config.BACKEND_DEV` / `DRUPAL_HOST_DEV` via `appState("is-dev")`, but those values no longer exist in `siteConfig.js`; `api/search.js` uses `config.BACKEND`. Check this before working on lists or tags.
- `getOrg()` (`js/utils`) returns `ORG` from `.env` or else the browser hostname; it is sent with API requests to pick the organisation.
- Ignore the Forestry-generated commits and `notifications.json` churn; content editors own those.

## Local dev setup specific to this fork (as of 2026-12)

- **`.env` comes from the backend.** Download https://admin.photohall.ch/api/organisation-settings/view/site-staging-photohall-ch, save it as `.env` (git-ignored), and remove the `#` before `DEV_API_PROXY_TARGET`. Back up the old one first (`.env.backup`, excluded locally via `.git/info/exclude`). Org admins change map center, zoom, locales etc. in the backend, so re-download to pick up changes, then restart the dev server.
- With `DEV_API_PROXY_TARGET` set, `BACKEND` becomes `""` and the Eleventy dev server proxies `/api` to it (`https://admin.photohall.ch`) to avoid CORS. Localhost therefore shows the **Photohall staging** collection.
- Uncomment `ORG` in `.env` to make localhost act exactly like that org's site.
- The staging settings list only `it`, `fr`, `rm` as `LOCALES`; `en` pages still exist and are the default, and there are no `rm` pages yet.
- Remotes: `origin` = GitHub (everyday work, PRs), `gitea` = Enzo's private repo that deploys `site-*` branches (Dana's sign-in is in the macOS keychain), `upstream` = original Fortepan (read only). GitHub Desktop only shows `origin`; push to Gitea from the terminal, and confirm with Dana before pushing any `site-*` branch, since it goes live.
- Enzo's newest work is often on Gitea (`update`, `site-staging-photohall-ch`) before it reaches GitHub's `openfoto-edits`: fetch both remotes when checking for his latest.

## Working with Dana

- Work on a branch per change, named `openfoto-…` with dashes. `openfoto-edits` is the shared working branch; `master` is upstream.
- Never put keys or secrets in committed files; check diffs for them before committing. Never print `.env` values that are keys.
- Before calling something done: check it in the browser preview (`localhost:8080`), including the console for errors.
- Explain what changed and why in plain terms; mention the files so Dana can open them in Cursor and review the diff in GitHub Desktop.
- Session summaries live in `SESSION-NOTES.md` (repo root, git-ignored, survives branch switches). Read it at the start of a session; when Dana asks for a summary, append a new dated section at the bottom. Never put summaries in this file.
