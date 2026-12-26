import type { Config } from "tailwindcss";
const v = (n: string) => `var(--${n})`;
const names = ["canvas","surface","raised","paper","overlay","primary","muted","ink","ink-muted","saffron","chili","herb","gold","error","error-ink","success-ink","control","control-ink"];
export default {
  content: ["./app/**/*.tsx", "./components/**/*.tsx"],
  theme: { extend: {
    colors: Object.fromEntries(names.map((n) => [n, v(n)])),
    fontFamily: { display: ["'Fraunces Variable'", "serif"], sans: ["var(--font-geist-sans)", "sans-serif"] },
    borderRadius: { control: "6px", bubble: "16px", ticket: "2px" },
    boxShadow: { modal: "0 24px 64px -16px rgba(0,0,0,.6), 0 2px 8px rgba(0,0,0,.4)" },
  } },
} satisfies Config;
