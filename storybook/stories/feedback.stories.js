import { renderLiquid } from "./render"

export default { title: "Components/Feedback" }

// The loader is hidden until a loader:show event names its id, like the site does
export const Loader = {
  render: (args, { globals }) => {
    setTimeout(() => document.dispatchEvent(new CustomEvent("loader:show", { detail: { id: "loaderStory" } })), 100)
    return `<div style="position:relative;height:200px">${renderLiquid(
      "loader/loader.liquid",
      { id: "loaderStory" },
      globals.locale
    )}</div>`
  },
}

export const Snackbar = {
  argTypes: { status: { control: "radio", options: ["success", "error"] } },
  args: { message: "Photo added to your list", status: "success" },
  render: (args, { globals }) => {
    setTimeout(() => document.dispatchEvent(new CustomEvent("snackbar:show", { detail: args })), 100)
    return renderLiquid("snackbar/snackbar.liquid", {}, globals.locale)
  },
}
