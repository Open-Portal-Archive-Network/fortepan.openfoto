import { renderLiquid } from "./render"

export default { title: "Components/Cookie consent", parameters: { layout: "fullscreen" } }

// The site hides the banner once a choice is saved in a cookie; clear site cookies to see it again
export const Default = {
  render: (args, { globals }) =>
    `<div style="position:relative;min-height:300px">${renderLiquid(
      "cookie-consent/cookie-consent.liquid",
      {},
      globals.locale
    )}</div>`,
}
