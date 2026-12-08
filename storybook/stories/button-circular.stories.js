import { renderLiquid, icons } from "./render"

export default {
  title: "Components/Button circular",
  render: (args, { globals }) => renderLiquid("button-circular/button-circular.liquid", args, globals.locale),
  argTypes: {
    icon: { control: "select", options: icons },
    class: {
      control: "select",
      options: ["", "button-circular--has-background", "is-disabled", "is-active"],
    },
  },
  args: { id: "", icon: "search", label: "Search", class: "" },
}

export const Default = {}
export const WithBackground = { args: { class: "button-circular--has-background" } }
export const Disabled = { args: { class: "is-disabled" } }

export const AllIcons = {
  render: (args, { globals }) =>
    `<div style="display:flex;flex-wrap:wrap;gap:16px">${icons
      .map(icon => renderLiquid("button-circular/button-circular.liquid", { ...args, icon, label: icon }, globals.locale))
      .join("")}</div>`,
}
