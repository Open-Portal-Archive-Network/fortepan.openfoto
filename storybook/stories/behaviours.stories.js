import { renderLiquid } from "./render"

// theme and scrollview have no markup of their own: they add behaviour to other elements
export default { title: "Components/Behaviours" }

// Same wiring as the dark mode link in header-nav; it changes the theme on <body>
export const Theme = {
  render: () =>
    `<button class="button button--secondary button--medium" data-controller="theme"
      data-action="click->theme#toggleTheme">Toggle light / dark</button>`,
}

// Same wiring as layouts/article: scrolling turns and fades the background logo
export const Scrollview = {
  parameters: { layout: "fullscreen" },
  render: (args, { globals }) =>
    `<div style="position:relative;height:100vh">
      ${renderLiquid("background-icon/background-icon.liquid", {}, globals.locale)}
      <div class="scrollview" data-controller="scrollview" data-action="scroll->scrollview#handleScroll"
        style="position:relative;height:100vh;overflow:auto">
        <div style="height:300vh;padding:48px"><h3 class="h3">Scroll down</h3></div>
      </div>
    </div>`,
}
