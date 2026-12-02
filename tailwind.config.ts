import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: "var(--color-accent)",
        accentDark: "var(--color-accent-dark)",
        accentHighlight: "var(--color-accent-highlight)",
        accentSoft: "var(--color-accent-soft)",
        background: "var(--color-background)",
        darkSurface: "var(--color-dark-surface)",
        foreground: "var(--color-foreground)",
        line: "var(--color-line)",
        muted: "var(--color-muted)",
        onDark: "var(--color-on-dark)",
        surface: "var(--color-surface)",
        surfaceMuted: "var(--color-surface-muted)"
      },
      boxShadow: {
        "inner-soft": "inset 0 1px 0 rgba(255, 255, 255, 0.7)",
        lift: "var(--shadow-lift)",
        soft: "var(--shadow-soft)"
      },
      fontFamily: {
        body: ["var(--font-body)"],
        display: ["var(--font-display)"]
      }
    }
  },
  plugins: []
};

export default config;
