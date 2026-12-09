# OpenFoto Storybook

Browse the site's real components (`src/components/**/*.liquid`) with the real CSS and Stimulus controllers.
Every folder in `src/components` has a story.

- Needs **Node 18+** (this folder has its own `.nvmrc`: 22); the site itself runs on Node 24.
- Uses `_compiled-assets/main.css` and `main.js`, so run the site's webpack once first
  (`npm run dev` or `npm run webpack` in the repo root). Restyle in `src/`, and the
  watcher rebuilds; reload Storybook to see it.
- Reads the repo's `.env` (downloaded from the backend). Only public settings reach the stories
  (photo source, map center and zoom), and `/api` is proxied to `DEV_API_PROXY_TARGET` like the
  site's dev server, so search, autosuggest and the map get real data. Restart Storybook after
  changing `.env`.

```
cd storybook
nvm use
npm install
npm run storybook   # http://localhost:6006
```

## Live and static stories

- **Live** (the site's controllers run): search, selectize control, dialogs, cookie consent, loader,
  snackbar, image loader, map view, theme, scrollview, toggle switch.
- **Static** (real markup filled with sample photos from `stories/samples.js`): thumbnail, carousel,
  sidebar, timeline, map markers. Their controllers read from the site's photo manager, which needs a
  whole search page, so these stories leave `data-controller` out.

## Adding a component

Create `stories/<name>.stories.js` and render its template with
`renderLiquid("<folder>/<file>.liquid", args, globals.locale)` from `stories/render.js`.
For markup inside a `<template>` tag use `renderTemplateContent`, and for photo URLs `photoUrl(photo, width)`.
The toolbar has Theme (light/dark body class) and Locale switches.
