import { ImageResponse } from "next/og";
import { meta } from "@/data/championship";

export const ogSize = { width: 1200, height: 630 };
export const ogAlt = `${meta.name} — Stats & Calendrier · Saison ${meta.season}`;
export const ogContentType = "image/png";

/** Carte visuelle pour partage Twitter / Facebook / LinkedIn. */
export function brandShareImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(145deg, #04160f 0%, #072419 42%, #0d3b2e 78%, #1a5c45 100%)",
          color: "#f4faf6",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                width: 56,
                height: 56,
                borderRadius: 16,
                background: "#f5c518",
                color: "#072419",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: -1,
              }}
            >
              {meta.shortName}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 28,
                fontWeight: 600,
                letterSpacing: 4,
                textTransform: "uppercase",
                color: "rgba(244,250,246,0.72)",
              }}
            >
              Province de Luxembourg
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              marginTop: 28,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 92,
                fontWeight: 800,
                lineHeight: 0.95,
                letterSpacing: -3,
              }}
            >
              {meta.name}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 40,
                fontWeight: 600,
                color: "#f5c518",
                letterSpacing: -0.5,
              }}
            >
              Stats & Calendrier
            </div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              maxWidth: 720,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 28,
                color: "rgba(244,250,246,0.82)",
                lineHeight: 1.3,
              }}
            >
              Classement · Résultats · Joueurs · Temps de jeu
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 24,
                color: "rgba(244,250,246,0.55)",
              }}
            >
              {`Saison ${meta.season}`}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "14px 22px",
              borderRadius: 999,
              background: "rgba(244,250,246,0.1)",
              border: "1px solid rgba(244,250,246,0.18)",
              fontSize: 22,
              fontWeight: 600,
            }}
          >
            kick-stats.vercel.app
          </div>
        </div>
      </div>
    ),
    { ...ogSize }
  );
}
