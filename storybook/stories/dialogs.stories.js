import { renderLiquid } from "./render"

// Each dialog stays hidden until its show event, just like on the site
export default { title: "Components/Dialogs", parameters: { layout: "fullscreen" } }

const dialog = (file, event) => ({
  render: (args, { globals }) => {
    setTimeout(() => document.dispatchEvent(new CustomEvent(event, { detail: {} })), 100)
    return `<div style="position:relative;min-height:600px">${renderLiquid(
      `dialog/${file}/${file}.liquid`,
      {},
      globals.locale
    )}</div>`
  },
})

export const Search = dialog("search", "dialogSearch:show")
export const AdvancedSearch = dialog("advanced-search", "dialogAdvancedSearch:show")
export const Share = dialog("share", "dialogShare:show")
export const Download = dialog("download", "dialogDownload:show")
export const AgeRestriction = dialog("age-restriction", "dialogAgeRestriction:show")
export const Lists = dialog("lists", "dialogLists:show")
export const SignIn = dialog("signin", "dialogSignin:show")
export const SignUp = dialog("signup", "dialogSignup:show")
export const ResetPasswordRequest = dialog("reset-password-request", "dialogResetPasswordRequest:show")
export const ResetPassword = dialog("reset-password", "dialogResetPassword:show")
