/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "Pretendard",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(80, 227, 194, 0.45), 0 0 28px rgba(80, 227, 194, 0.24)",
        amberGlow:
          "0 0 0 1px rgba(245, 158, 11, 0.46), 0 0 24px rgba(245, 158, 11, 0.2)",
      },
    },
  },
  plugins: [],
};
