const THEMES = ["theme--light", "theme--dark"]

export default {
  globalTypes: {
    theme: {
      description: "Site theme (body class)",
      defaultValue: "theme--light",
      toolbar: { title: "Theme", icon: "mirror", items: THEMES, dynamicTitle: true },
    },
    locale: {
      description: "Language for lang.js strings",
      defaultValue: "en",
      toolbar: { title: "Locale", icon: "globe", items: ["en", "hu", "it", "pl", "fr"], dynamicTitle: true },
    },
  },
  decorators: [
    (story, context) => {
      // The site keys theme styles off a class on <body>
      document.body.classList.remove(...THEMES)
      document.body.classList.add(context.globals.theme)
      document.body.dataset.lang = context.globals.locale
      return story()
    },
  ],
  parameters: { layout: "padded" },
}
