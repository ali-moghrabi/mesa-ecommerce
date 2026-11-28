import { ImageResponse } from "next/og";
import { getConfig } from "@/config/loader";
import { readableOn } from "@/config/color";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Favicon: the brand initial on the primary colour (until a shop sets brand.favicon). */
export default function Icon() {
  const { brand, theme } = getConfig();
  const primary = theme.colors.light.primary;
  const initial = (brand.wordmark ?? brand.name).trim().charAt(0).toUpperCase() || "M";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: primary,
        color: readableOn(primary),
        borderRadius: 14,
        fontSize: 38,
        fontWeight: 700,
      }}
    >
      {initial}
    </div>,
    size,
  );
}
