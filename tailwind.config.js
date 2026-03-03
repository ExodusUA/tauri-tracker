/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#CF4326", // (primary)
        secondary: "#18181B", // (zinc-900)
        title: "#111827", // (foreground)
        subtitle: "#D1D5DB", // (secondary-foreground)
        muted: "#6B7280", // (muted-foreground)
      },
      pointerEvents: {
        'none': 'none'
      }
    },
  },
  plugins: [],
}

