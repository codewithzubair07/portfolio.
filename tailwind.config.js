/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        px: {
          bg: "var(--px-bg)",
          surface: "var(--px-surface)",
          alt: "var(--px-surface-alt)",
          ink: "var(--px-ink)",
          muted: "var(--px-muted)",
          border: "var(--px-border)",
          hairline: "var(--px-hairline)",
          accent: "var(--px-accent)",
          "accent-ink": "var(--px-accent-ink)",
          ok: "var(--px-ok)",
          amber: "var(--px-amber)",
          blue: "var(--px-blue)",
        },
      },
      fontFamily: {
        body: ["'Inter'", "system-ui", "sans-serif"],
        display: ["'Silkscreen'", "'Pixelify Sans'", "monospace"],
        pixel: ["'Pixelify Sans'", "'Silkscreen'", "monospace"],
        grotesk: ["'Space Grotesk'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      boxShadow: {
        px: "4px 4px 0px var(--px-shadow)",
        "px-sm": "2px 2px 0px var(--px-shadow)",
        "px-lg": "6px 6px 0px var(--px-shadow)",
      },
      keyframes: {
        "cursor-blink": {
          "0%, 49%": { opacity: "1" },
          "50%, 100%": { opacity: "0" },
        },
        "px-float": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-3px)" },
        },
      },
      animation: {
        "cursor-blink": "cursor-blink 1s step-end infinite",
        "px-float": "px-float 2.4s steps(3, end) infinite",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
  ],
};
