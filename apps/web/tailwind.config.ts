import type { Config } from "tailwindcss";
export default {
  content: { relative: true, files: ["./src/**/*.{js,ts,jsx,tsx,mdx}"] },
  theme: {
    extend: {
      colors: {
        zinc: { 400: "#b6b5b6", 500: "#a4a1a1", 600: "#948f8d", 700: "#847e7b" },
        teal: { 100: "#ffdfaa", 200: "#e5b878", 300: "#d0a063" }
      }
    }
  },
  plugins: [],
} satisfies Config;
