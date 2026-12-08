import { renderLiquid } from "./render"

export default {
  title: "Components/Select",
  render: (args, { globals }) => renderLiquid("select/select.liquid", args, globals.locale),
  args: {
    name: "story-select",
    label: "Sort by",
    options: '<option value="asc">Oldest first</option><option value="desc">Newest first</option>',
  },
}

export const Default = {}
