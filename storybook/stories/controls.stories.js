import { renderLiquid, renderTemplateContent } from "./render"

// button and toggle-switch have only styles (no .liquid); this markup is copied from where the site uses them
export default { title: "Components/Controls" }

export const Button = {
  argTypes: {
    variant: { control: "radio", options: ["button--primary", "button--secondary", "button--light-transparent"] },
    size: { control: "radio", options: ["", "button--medium"] },
    wide: { control: "boolean" },
  },
  args: { label: "Allow cookies", variant: "button--primary", size: "button--medium", wide: false },
  render: ({ label, variant, size, wide }) =>
    `<button class="button ${variant} ${size} ${wide ? "button--wide" : ""}">${label}</button>`,
}

export const AllButtons = {
  render: () =>
    `<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center">${[
      "button--primary",
      "button--secondary",
      "button--light-transparent",
    ]
      .map(variant => `<button class="button ${variant} button--medium">${variant.replace("button--", "")}</button>`)
      .join("")}</div>`,
}

export const ToggleSwitch = {
  args: { selected: false },
  render: ({ selected }) => {
    const wrapper = document.createElement("div")
    wrapper.innerHTML = `<span class="toggle-switch${selected ? " is-selected" : ""}"></span>`
    // The lists dialog toggles is-selected on click; same here so it can be tried out
    wrapper.firstChild.addEventListener("click", e => e.currentTarget.classList.toggle("is-selected"))
    return wrapper
  },
}

export const BackgroundIcon = {
  parameters: { layout: "fullscreen" },
  render: (args, { globals }) =>
    `<div style="position:relative;height:400px">${renderLiquid(
      "background-icon/background-icon.liquid",
      {},
      globals.locale
    )}</div>`,
}

// Shown inside a thumbnail when a photo has the 18+ tag
export const AgeRestriction = {
  render: (args, { globals }) =>
    `<div class="photos-thumbnail is-visible is-loaded no-image age-restricted" style="width:240px">
      <div class="photos-thumbnail__image" style="height:160px">${renderTemplateContent(
        "age-restriction/age-restriction-template.liquid",
        {},
        globals.locale
      )}</div>
    </div>`,
}
