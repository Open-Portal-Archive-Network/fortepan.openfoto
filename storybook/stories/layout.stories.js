import { renderLiquid } from "./render"

export default { title: "Layout pieces", parameters: { layout: "fullscreen" } }

export const HeaderNav = {
  render: (args, { globals }) => renderLiquid("header-nav/header-nav.liquid", args, globals.locale),
}

export const Footer = {
  render: (args, { globals }) => renderLiquid("footer/footer.liquid", args, globals.locale),
}
