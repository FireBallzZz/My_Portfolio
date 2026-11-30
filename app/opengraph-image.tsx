import { ImageResponse } from "next/og";
import { profile } from "@/lib/data";

export const alt = `${profile.name} — ${profile.roles.slice(0, 2).join(" and ")}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The painted bands of a Dhaka rickshaw hood — the same palette as the
// Rickshaw Run game — as one quiet signature strip.
const BANDS = ["#d7263d", "#1b998b", "#f4d35e", "#2e86de"];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0b14",
          color: "#e9eaf2",
          padding: "72px 80px",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, color: "#8a8fa3" }}>
          {profile.university} · {profile.location}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 600, letterSpacing: -2, lineHeight: 1.05 }}>
            {profile.name}
          </div>
          <div style={{ marginTop: 24, fontSize: 36, color: "#a3a9b8" }}>
            {profile.roles.join(" · ")}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", height: 12, width: 360, borderRadius: 6, overflow: "hidden" }}>
            {BANDS.map((c) => (
              <div key={c} style={{ flex: 1, background: c }} />
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#22d3ee" }}>
            Portfolio + Rickshaw Run
          </div>
        </div>
      </div>
    ),
    size
  );
}
