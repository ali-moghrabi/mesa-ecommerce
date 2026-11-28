import { describe, expect, it } from "vitest";
import { generateThemeCss, themeVars } from "./generate-css";
import type { Theme } from "./schema";

const theme: Theme = {
  mode: "both",
  colors: {
    light: { primary: "#1F2A24", accent: "#C2410C", background: "#F7F4EE", text: "#17150F", muted: "#5E5A52" },
    dark: { primary: "#E9E2D3", accent: "#F07A3D", background: "#12130F", text: "#F2EEE6", muted: "#A9A396" },
  },
  fonts: { pair: "editorial", headingCase: "normal", headingTracking: "tight" },
  radius: "soft",
  buttonShape: "pill",
  buttonStyle: "solid",
  shadow: "soft",
  density: "comfortable",
};

describe("generateThemeCss", () => {
  it("matches the snapshot for a known theme", () => {
    expect(generateThemeCss(theme)).toMatchSnapshot();
  });

  it("picks readable foregrounds for primary and accent", () => {
    const css = generateThemeCss(theme);
    expect(css).toContain("--primary-foreground:#ffffff"); // dark green → white text
    expect(css).toMatch(/\.dark\{[^}]*--primary-foreground:#0b0b0c/); // cream → near-black text
  });

  it("forced dark mode puts the dark palette in :root and emits no .dark block", () => {
    const css = generateThemeCss({ ...theme, mode: "dark" });
    expect(css).toContain("--background:#12130F");
    expect(css).not.toContain(".dark{");
  });

  it("maps shape and rhythm tokens", () => {
    expect(themeVars({ ...theme, radius: "sharp", buttonShape: "match" })).toMatchObject({
      "--radius": "0px",
      "--mesa-radius-button": "0px",
    });
    expect(themeVars(theme)["--mesa-radius-button"]).toBe("999px");
    expect(themeVars({ ...theme, density: "airy" })["--mesa-section-y-lg"]).toBe("10rem");
    expect(themeVars({ ...theme, fonts: { ...theme.fonts, headingCase: "uppercase" } })["--mesa-heading-case"]).toBe("uppercase");
  });
});
