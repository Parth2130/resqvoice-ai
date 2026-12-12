/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "#FFFFFF",
          secondary: "#F4F8FC",
        },
        royal: {
          DEFAULT: "#1E73BE",
          hover: "#175C99",
          soft: "#EBF4FC",
        },
        navy: {
          DEFAULT: "#123B66",
          text: "#263445",
          muted: "#718096",
        },
        emergency: {
          DEFAULT: "#E63946",
          critical: "#C92A37",
          soft: "#FEF2F2",
        },
        warning: {
          DEFAULT: "#FF9F43",
          soft: "#FFF7ED",
        },
        success: {
          DEFAULT: "#239B77",
          soft: "#ECFDF5",
        },
        aiblue: {
          DEFAULT: "#1E73BE",
          soft: "#EBF4FC",
        },
        border: {
          DEFAULT: "#E2E8F0",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(18, 59, 102, 0.06), 0 4px 14px rgba(30, 115, 190, 0.05)",
        soft: "0 10px 28px rgba(18, 59, 102, 0.09)",
      },
    },
  },
  plugins: [],
};
