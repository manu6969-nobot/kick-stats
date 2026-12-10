import { ImageResponse } from "next/og";
import { meta } from "@/data/championship";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #072419 0%, #1a5c45 100%)",
          color: "#f5c518",
          fontSize: 64,
          fontWeight: 800,
          letterSpacing: -2,
          fontFamily: "sans-serif",
          borderRadius: 36,
        }}
      >
        {meta.shortName}
      </div>
    ),
    { ...size }
  );
}
