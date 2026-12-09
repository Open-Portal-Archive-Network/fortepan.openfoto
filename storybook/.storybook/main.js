import { createRequire } from "module"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const require = createRequire(import.meta.url)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const VIRTUAL_ID = "virtual:openfoto-site"

// Public site settings the stories may use; keys and secrets are never passed on
const PUBLIC_SETTINGS = ["SITE", "PHOTO_SOURCE", "PHOTO_BUCKET", "MAP_TYPE", "MAP_CENTER", "ZOOM_LEVEL"]

// Reads the site's .env (downloaded from the backend) without adding a dotenv dependency here
const readEnv = () => {
  const file = path.join(ROOT, ".env")
  if (!fs.existsSync(file)) return {}
  return Object.fromEntries(
    fs
      .readFileSync(file, "utf8")
      .split("\n")
      .map(line => line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.replace(/^(['"])(.*)\1$/, "$2")])
  )
}

const ENV = readEnv()

const walk = (dir, ext) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return walk(full, ext)
    return full.endsWith(ext) ? [full] : []
  })

// Exposes the site's real Liquid templates, inline SVGs and lang.js to the stories.
// lang.js is CommonJS and lives outside this folder, so it is read here in Node.
const openfotoSite = () => ({
  name: "openfoto-site",
  resolveId(id) {
    return id === VIRTUAL_ID ? `\0${VIRTUAL_ID}` : null
  },
  load(id) {
    if (id !== `\0${VIRTUAL_ID}`) return null

    const templates = {}
    ;["components", "layouts"].forEach(folder => {
      walk(path.join(ROOT, "src", folder), ".liquid").forEach(file => {
        this.addWatchFile(file)
        // Eleventy's older liquidjs tolerates {{ a || 'b' }}; the new one needs a filter
        templates[path.relative(path.join(ROOT, "src", folder), file)] = fs
          .readFileSync(file, "utf8")
          .replace(/\{\{\s*([\w.]+)\s*\|\|\s*([^}]+?)\s*\}\}/g, "{{ $1 | default: $2 }}")
      })
    })

    const svgs = {}
    walk(path.join(ROOT, "src/static/images"), ".svg").forEach(file => {
      svgs[path.relative(ROOT, file)] = fs.readFileSync(file, "utf8")
    })

    const langFile = path.join(ROOT, "src/data/lang.js")
    this.addWatchFile(langFile)
    delete require.cache[langFile]
    const lang = require(langFile)

    const siteConfig = Object.fromEntries(PUBLIC_SETTINGS.map(key => [key, ENV[key] || ""]))

    return `export const templates = ${JSON.stringify(templates)}
export const svgs = ${JSON.stringify(svgs)}
export const lang = ${JSON.stringify(lang)}
export const siteConfig = ${JSON.stringify(siteConfig)}`
  },
})

export default {
  stories: ["../stories/**/*.stories.js"],
  addons: ["@storybook/addon-essentials"],
  framework: { name: "@storybook/html-vite", options: {} },
  // main.css / main.js come from the site's own webpack build (npm run dev or npm run webpack)
  staticDirs: [
    { from: "../../_compiled-assets", to: "/" },
    { from: "../../src/static", to: "/" },
  ],
  viteFinal(config) {
    config.plugins = [...(config.plugins || []), openfotoSite()]
    // Same as the site's dev server: send /api to the backend so search, autosuggest and the map get real data
    if (ENV.DEV_API_PROXY_TARGET) {
      config.server = config.server || {}
      config.server.proxy = { "/api": { target: ENV.DEV_API_PROXY_TARGET, changeOrigin: true } }
    }
    return config
  },
}
