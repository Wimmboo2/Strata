import { ImageResponse } from "next/og";

export const alt = "Strata";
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
          justifyContent: "center",
          background: "#f5ead8",
          color: "#201e1d",
          padding: "80px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 22,
              background: "#c67139",
              color: "#f5ead8",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 52,
              marginRight: 24
            }}
          >
            S
          </div>
          <div style={{ fontSize: 84, display: "flex" }}>Strata</div>
        </div>
        <div style={{ marginTop: 28, fontSize: 36, display: "flex", maxWidth: 860 }}>
          Track personal projects with status, labels, and live activity from public GitHub repos.
        </div>
      </div>
    ),
    { ...size }
  );
}
