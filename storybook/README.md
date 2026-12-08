# OpenFoto Storybook

Browse the site's real components (`src/components/**/*.liquid`) with the real CSS and Stimulus controllers.

- Needs **Node 18+** (this folder has its own `.nvmrc`: 22); the site itself stays on Node 12.
- Uses `_compiled-assets/main.css` and `main.js`, so run the site's webpack once first
  (`npm run dev` or `npm run webpack` in the repo root, with Node 12). Restyle in `src/`, and the
  watcher rebuilds; reload Storybook to see it.

```
cd storybook
nvm use
npm install
npm run storybook   # http://localhost:6006
```

Add a component: create `stories/<name>.stories.js` and render its template with
`renderLiquid("<folder>/<file>.liquid", args, globals.locale)` from `stories/render.js`.
The toolbar has Theme (light/dark body class) and Locale switches.
