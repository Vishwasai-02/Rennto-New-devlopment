/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        rennto: {
          primary: "#4A00E0",
          light: "#8E2DE2",
          accent: "#6A5ACD",
          dark: "#3B00B3",
          bg: "#FFFFFF",
          canvas: "#F7F8F5",
        },
      },
    },
  },
  plugins: [],
};
