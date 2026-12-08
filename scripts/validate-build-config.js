const fs = require("fs")
const dotenv = require("dotenv")

if (process.env.BUILD_CONFIG_REQUIRED !== "true") {
  process.exit(0)
}

const config = dotenv.parse(fs.readFileSync(".env"))
const required = ["SITE", "BACKEND", "PHOTO_SOURCE", "PHOTO_BUCKET", "LOCALES"]

required.forEach(name => {
  if (!config[name]) {
    throw new Error(`Missing or invalid configuration value: ${name}`)
  }
})

try {
  if (!Array.isArray(JSON.parse(config.LOCALES))) {
    throw new Error()
  }
} catch (error) {
  throw new Error("Invalid configuration value: LOCALES must be a JSON-encoded array")
}

const mapType = config.MAP_TYPE || "openstreet"
if (!["google", "openstreet"].includes(mapType)) {
  throw new Error("Invalid configuration value: MAP_TYPE must be google or openstreet")
}
