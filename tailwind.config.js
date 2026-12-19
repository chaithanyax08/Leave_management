/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#172033",
        muted: "#778198",
        canvas: "#f6f7fb",
        brand: {
          50: "#eff5ff",
          100: "#dce9ff",
          500: "#4778e8",
          600: "#3565d4",
          700: "#294fae",
        },
      },
      boxShadow: {
        card: "0 12px 40px rgba(32, 48, 82, .06)",
      },
    },
  },
  plugins: [],
};
