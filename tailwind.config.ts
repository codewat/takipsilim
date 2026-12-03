import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        twilight: {
          950: "#070914",
          900: "#0D1126",
          800: "#151B38",
          700: "#1E274D",
        },
        blood: {
          500: "#D93848",
          600: "#B82334",
        },
        lantern: {
          300: "#FDE293",
          400: "#F7C552",
          500: "#E5A024",
        },
        mystic: {
          400: "#38D6B4",
          500: "#1DB092",
        },
      },
      fontFamily: {
        display: ["Cinzel", "Palatino Linotype", "Georgia", "serif"],
        sans: ["Plus Jakarta Sans", "system-ui", "-apple-system", "sans-serif"],
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.7" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        "pulse-glow": "pulseGlow 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
