/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "#FFFFFF",
          secondary: "#F8FAFC",
        },
        royal: {
          DEFAULT: "#5278E8",
          hover: "#4165D6",
          soft: "#EEF2FF",
        },
        navy: {
          DEFAULT: "#172033",
          muted: "#475569",
        },
        emergency: {
          DEFAULT: "#E92335",
          critical: "#DC3545",
          soft: "#FEF2F2",
        },
        success: {
          DEFAULT: "#20A477",
          soft: "#ECFDF5",
        },
        aiblue: {
          DEFAULT: "#60A5FA",
          soft: "#EFF6FF",
        },
        border: {
          DEFAULT: "#E5EAF2",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(23, 32, 51, 0.05), 0 6px 18px rgba(82, 120, 232, 0.04)",
        soft: "0 10px 30px rgba(23, 32, 51, 0.07)",
      },
    },
  },
  plugins: [],
};
