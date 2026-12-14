import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./lib/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        cream: "var(--cream)",
        teal: "rgb(var(--teal-rgb) / <alpha-value>)",
        "teal-hover": "var(--teal-hover)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        surface: "rgb(var(--surface-rgb) / <alpha-value>)",
        error: "var(--error)",
        "error-soft": "var(--error-soft)",
        success: "var(--success)",
      },
      boxShadow: {
        card: "var(--card-shadow)",
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
