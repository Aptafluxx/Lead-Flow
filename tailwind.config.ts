import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./lib/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        brand: "var(--brand)",
        "brand-ink": "var(--brand-ink)",
        danger: "var(--danger)",
        ink: "var(--ink)",
        line: "var(--line)",
        muted: "var(--muted)",
        surface: "var(--surface)",
        tint: "var(--tint)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        heading: ["var(--font-heading)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
