import { renderLiquid } from "./render"

export default {
  title: "Components/Input",
  render: (args, { globals }) => renderLiquid("input/input.liquid", args, globals.locale),
  argTypes: { type: { control: "select", options: ["text", "email", "password", "search"] } },
  args: { name: "story-input", label: "Email", type: "text", class: "" },
}

export const Default = {}
export const Password = { args: { label: "Password", type: "password" } }
