import { ImageResponse } from "next/og";
import { getConfig } from "@/config/loader";
import { readableOn } from "@/config/color";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Admin favicon: the shop initial, inverted, with an accent dot (tells the tabs apart). */
export default function AdminIcon() {
  const { brand, theme } = getConfig();
  const { text, background, accent } = theme.colors.light;
  const initial = (brand.wordmark ?? brand.name).trim().charAt(0).toUpperCase() || "M";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        background: text,
        color: readableOn(text) === "#ffffff" ? "#ffffff" : background,
        borderRadius: 14,
        fontSize: 36,
        fontWeight: 700,
      }}
    >
      {initial}
      <div
        style={{
          position: "absolute",
          top: 6,
          right: 6,
          width: 16,
          height: 16,
          borderRadius: 8,
          background: accent,
          border: `3px solid ${text}`,
          display: "flex",
        }}
      />
    </div>,
    size,
  );
}
