# Build-time variables

The site is a static build: these values are read while Webpack and Eleventy run,
then their applicable values are embedded in the generated files. Changing a
deployment environment after the image is built does not change the site; rebuild
the image instead.

Production builds download a dotenv file from the backend in
`.gitea/workflows/site.yaml`. `Dockerfile` copies it into the build environment
before it runs `npm run build`, where its required values are validated.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_VERSION` | No | Node image version used by Docker. Defaults to `24.12.0`; CI supplies the version from `.nvmrc`. |
| `SITE` | Yes | Public site URL/identity exposed through `siteConfig`. |
| `ORG` | No | Organization value sent with API requests. Defaults to the browser hostname. |
| `ORG_ACCENT` | No | Primary accent color used when compiling Sass. Defaults to `#f73f13`. |
| `BACKEND` | Yes | Base URL for frontend API requests. Use an empty string only when a local proxy serves `/api`. |
| `PHOTO_SOURCE` | Yes | Base URL used to construct photo image URLs. |
| `PHOTO_BUCKET` | Yes | Photo bucket name sent to the image URL helper. |
| `MAP_TYPE` | No | Map implementation: `openstreet` (the default) or `google`. Invalid values fail the production build. |
| `GOOGLE_MAPS_KEY` | No | Google Maps browser API key. This value is bundled into client-side JavaScript, so restrict it by domain and API rather than treating it as secret. |
| `GOOGLE_MAPS_ID` | No | Google Maps map ID used by the map view. |
| `MAP_CENTER` | No | Default public map center as `latitude,longitude`. |
| `ZOOM_LEVEL` | No | Default public map zoom level, from 0 through 22. |
| `BRANDING_URL` | No | Backend organisation branding asset URL; downloaded during production builds. |
| `LOCALES` | Yes | JSON-encoded array of locale objects, for example `[{"code":"en","text":"English"}]`. It must be valid JSON, not a comma-separated list. |

`ENV` is set by the npm scripts rather than CI configuration: `npm run build`
sets it to `production`; `npm run dev` sets it to `development`. It selects the
Webpack mode, production asset optimization, HTML minification, and cache-busted
asset names.

## Local development

`.eleventy.js` and `webpack.config.js` load `.env`. To work locally, download the
environment from the backend, for example
`https://admin.photohall.ch/api/organisation-settings/view/site-staging-photohall-ch`,
and save it as `.env`. `src/data/siteConfig.js` is committed and reads its values
from `.env`, so it needs no local copy. Do not commit `.env`.

`DEV_API_PROXY_TARGET` is local development configuration, not a Docker build
argument. The downloaded `.env` contains it commented out: uncomment it for local
work. When set, Eleventy proxies browser `/api` requests to that URL to avoid
CORS, and `siteConfig.js` leaves `BACKEND` empty.

Maps use OpenStreetMap by default. Set `MAP_TYPE=google` for local Google Maps
development, then use a personally restricted key and map ID in `.env` as
`GOOGLE_MAPS_KEY` and `GOOGLE_MAPS_ID`. Do not place production credentials in
the repository.

## Adding a variable

1. Add it to `OrganisationSettingsController` and
   `scripts/validate-build-config.js` when it is required.
2. Expose it in `src/data/siteConfig.js.example` only when browser or Eleventy
   code needs it.
3. Add it to `webpack.config.js` `DefinePlugin` when browser JavaScript reads it
   directly through `process.env`.
4. Update this table and rebuild to verify the value is available where expected.
