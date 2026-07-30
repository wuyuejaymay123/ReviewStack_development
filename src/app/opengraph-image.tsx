import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "ReviewStack — AI-assisted resume review with evidence — humans make the hiring call.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(145deg, #f4f7f5 0%, #e3ece7 45%, #d5e4dc 100%)",
          color: "#13241c",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 36,
            fontWeight: 700,
            letterSpacing: "-0.02em",
            color: "#0f6b5c",
          }}
        >
          ReviewStack
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 58,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: "-0.03em",
              maxWidth: 980,
            }}
          >
            AI-assisted resume review with evidence
          </div>
          <div style={{ fontSize: 28, color: "#3d5248", maxWidth: 900 }}>
            Humans make the hiring call — no auto-reject.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
