import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // From the logo: leaf green, and the teal of its waves
        brand: {
          50: "#eef7f2",
          100: "#d9ede2",
          200: "#b5dcc7",
          300: "#86c4a5",
          400: "#52a580",
          500: "#338866",
          600: "#226d51",
          700: "#1b5843",
          800: "#174737",
          900: "#123a2e",
        },
        tide: {
          100: "#d2edf1",
          200: "#a9dce4",
          300: "#74c4d0",
          400: "#45a7b8",
          500: "#2c8b9d",
          600: "#246f80",
          700: "#215a69",
          800: "#1d4a56",
        },
        paper: "#f6f8f4",
      },
    },
  },
  plugins: [],
};
export default config;
