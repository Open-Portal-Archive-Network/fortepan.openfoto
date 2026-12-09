import { Liquid } from "liquidjs"

import { templates, svgs, lang, siteConfig } from "virtual:openfoto-site"

export { siteConfig }

// Same idea as plugins/inlineSVG.js, but reads the SVGs bundled by .storybook/main.js
const engine = new Liquid({
  dynamicPartials: false,
  strictFilters: false,
  strictVariables: false,
  extname: ".liquid",
  fs: {
    readFileSync: file => templates[file],
    existsSync: file => file in templates,
    resolve: (root, file) => file,
    contains: () => true,
  },
})

engine.registerTag("inlineSVG", {
  parse(token) {
    this.rawArgs = token.args
  },
  *render(ctx) {
    const args = {}
    for (const arg of this.rawArgs.split(" ")) {
      const [key, value] = arg.split(":")
      args[key] = this.liquid.evalValueSync(value, ctx)
    }
    const svg = svgs[args.src]
    if (!svg) return `<!-- inlineSVG: ${args.src} not found -->`
    const attributes = Object.keys(args)
      .filter(key => key !== "src")
      .map(key => `${key}="${args[key]}"`)
      .join(" ")
    return svg.replace("<svg ", `<svg ${attributes} `)
  },
})

// Shortcodes defined in .eleventy.js
engine.registerTag("now", { parse() {}, render: () => String(Date.now()) })
engine.registerTag("date", {
  parse(token) {
    this.rawArgs = token.args.split(/[\s,]+/).filter(Boolean)
  },
  *render(ctx) {
    const timestamp = this.liquid.evalValueSync(this.rawArgs[0], ctx)
    const locale = this.liquid.evalValueSync(this.rawArgs[1], ctx)
    const format = new Intl.DateTimeFormat(locale === "hu" ? "hu-HU" : "en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    })
    return format.format(new Date(parseInt(timestamp, 10)))
  },
})

// Render a component's .liquid file (path relative to src/components) with story args
export const renderLiquid = (file, args = {}, locale = "en") =>
  engine.parseAndRenderSync(templates[file], { lang, locale, siteConfig, ...args })

// Inner markup of a <template> tag, so stories can show what the site's JS clones from it
export const renderTemplateContent = (file, args = {}, locale = "en") => {
  const holder = document.createElement("div")
  holder.innerHTML = renderLiquid(file, args, locale)
  return Array.from(holder.querySelectorAll("template"))
    .map(template => template.innerHTML)
    .join("")
}

// Same image URL as photoRes() in src/js/utils.js
export const photoUrl = (photo, width = 240) =>
  `${siteConfig.PHOTO_SOURCE}/${btoa(
    JSON.stringify({ bucket: siteConfig.PHOTO_BUCKET, key: photo, edits: { resize: { width } } })
  )}`

export const icons = Object.keys(svgs)
  .filter(src => src.startsWith("src/static/images/icons/24/icon-"))
  .map(src => src.replace(/.*icon-(.*)\.svg$/, "$1"))
