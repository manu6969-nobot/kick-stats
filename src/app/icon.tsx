import { ImageResponse } from "next/og";
import { meta } from "@/data/championship";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#072419",
          color: "#f5c518",
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: -1,
          fontFamily: "sans-serif",
        }}
      >
        {meta.shortName}
      </div>
    ),
    { ...size }
  );
}
