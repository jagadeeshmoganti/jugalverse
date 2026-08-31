import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        kelp: "#173f35",
        forest: "#07110f",
        tide: "#276b78",
        aqua: "#69dbff",
        coral: "#f9735b",
        pop: "#ff6b5f",
        sun: "#f7c948",
        acid: "#d9ff5a",
        lilac: "#c9b6ff",
        mist: "#f3f7f1",
        ink: "#14231f",
        cloud: "#fbfff7"
      },
      boxShadow: {
        glow: "0 24px 80px rgba(23, 63, 53, 0.22)"
      }
    }
  },
  plugins: []
};

export default config;
