import { ImageResponse } from "next/og";
import { profile } from "@/lib/data";

export const alt = `${profile.name} — ${profile.roles.slice(0, 2).join(" and ")}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The painted bands of a Dhaka rickshaw hood — the same palette as the
// Rickshaw Run game — as one quiet signature strip.
const BANDS = ["#d7263d", "#12907e", "#f4c430", "#2a5bd7"];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#f4ead3",
          color: "#1c1530",
        }}
      >
        {/* hood bands */}
        <div style={{ display: "flex", flexDirection: "column", borderBottom: "6px solid #1c1530" }}>
          {BANDS.map((c) => (
            <div key={c} style={{ height: 18, background: c }} />
          ))}
        </div>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 80px",
          }}
        >
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700, color: "#12907e" }}>
            {profile.university} · {profile.location}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 18,
              fontSize: 92,
              fontWeight: 800,
              lineHeight: 1.02,
              color: "#d7263d",
              textShadow: "6px 6px 0 #1c1530",
            }}
          >
            {profile.name}
          </div>
          <div style={{ display: "flex", marginTop: 34 }}>
            <div
              style={{
                display: "flex",
                fontSize: 34,
                fontWeight: 800,
                background: "#f4c430",
                border: "4px solid #1c1530",
                boxShadow: "8px 8px 0 #1c1530",
                borderRadius: 14,
                padding: "10px 22px",
              }}
            >
              {profile.roles.join(" · ")}
            </div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "26px 80px",
            background: "#1c1530",
            color: "#fffaf0",
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          <span>Rickshaw Art Edition</span>
          <span style={{ color: "#f4c430" }}>Play Rickshaw Run</span>
        </div>
      </div>
    ),
    size
  );
}
