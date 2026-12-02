import { ImageResponse } from "next/og";

// Generates the social-share preview image (1200x630 PNG) from JSX at build time.
export const alt = "TaskFlow: plan, track and ship as a team";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "linear-gradient(135deg, #312e81 0%, #4f46e5 60%, #6366f1 100%)",
        color: "white",
      }}
    >
      <div style={{ fontSize: 40, opacity: 0.85 }}>TaskFlow</div>
      <div style={{ fontSize: 76, fontWeight: 700, marginTop: 16, lineHeight: 1.1 }}>
        Plan, track and ship as a team.
      </div>
    </div>,
    size,
  );
}
