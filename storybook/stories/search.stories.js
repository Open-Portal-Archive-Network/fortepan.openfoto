import { renderLiquid } from "./render"

// These are live: typing asks the backend for suggestions (through Storybook's /api proxy).
// autosuggest and advanced-search-tags have no markup of their own; they run inside these.
export default { title: "Components/Search" }

export const Search = {
  argTypes: { type: { control: "radio", options: ["", "large"] } },
  args: { type: "" },
  render: (args, { globals }) =>
    `<div style="max-width:640px">${renderLiquid("search/search.liquid", args, globals.locale)}</div>`,
}

export const SearchLarge = { ...Search, args: { type: "large" } }

export const SelectizeControl = {
  args: { placeholder: "Add one or more keyword(s)" },
  render: (args, { globals }) =>
    `<div style="max-width:480px">${renderLiquid(
      "selectize-control/selectize-control.liquid",
      { ...args, class: "selectize-control--search" },
      globals.locale
    )}</div>`,
}
