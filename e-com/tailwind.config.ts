import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          offwhite: "#F7F5F0",
          "offwhite-alt": "#FAF8F4",
        },
        surface: "#FFFFFF",
        text: {
          primary: "#1F1F1F",
          muted: "#6B6B6B",
        },
        border: "#E8E4DD",
        accent: {
          DEFAULT: "#B98B82",
          dark: "#a5746b",
        },
        "button-dark": "#222222",
        sale: "#D64545",
      },
      fontFamily: {
        // Body (Inter) and display (Poppins) wired to the next/font CSS vars.
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        heading: [
          "var(--font-poppins)",
          "var(--font-inter)",
          "ui-sans-serif",
          "sans-serif",
        ],
      },
      borderRadius: {
        // Subtle rounded corners per the design tokens (6–8px).
        card: "8px",
        control: "6px",
      },
      maxWidth: {
        container: "1280px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(31, 31, 31, 0.04), 0 4px 16px rgba(31, 31, 31, 0.06)",
        drawer: "0 10px 40px rgba(31, 31, 31, 0.18)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-in-left": {
          from: { transform: "translateX(-100%)" },
          to: { transform: "translateX(0)" },
        },
        "slide-in-right": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        "slide-in-up": {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 150ms ease-out",
        "slide-in-left": "slide-in-left 220ms ease-out",
        "slide-in-right": "slide-in-right 250ms ease-out",
        "slide-in-up": "slide-in-up 250ms ease-out",
      },
    },
  },
  plugins: [],
} satisfies Config;
