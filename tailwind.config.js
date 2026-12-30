/** @type {import('tailwindcss').Config} */
module.exports = {
  // Disable dark mode entirely so OS preference or stale classes never override #F9F5E9
  darkMode: ["class", ".theme-disabled"],
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./public/**/*.svg"],
  theme: {
    extend: {
      typography: {
        quoteless: {
          css: {
            "blockquote p:first-of-type::before": { content: "none" },
            "blockquote p:first-of-type::after": { content: "none" },
          },
        },
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
