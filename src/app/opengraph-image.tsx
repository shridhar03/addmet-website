import { ImageResponse } from "next/og";
import { LogoSvgStatic } from "@/components/brand/LogoSvgStatic";

export const dynamic = "force-static";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "ADD MET Surface Technology";

export default function OpengraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#071426", color: "#ffffff" }}>
      <LogoSvgStatic width={760} />
      <div style={{ marginTop: 44, fontSize: 38, letterSpacing: 8, color: "#f5c84b" }}>SURFACE TECHNOLOGY</div>
      <div style={{ marginTop: 14, fontSize: 26, color: "rgba(255,255,255,0.7)" }}>Chemical nickel & advanced coatings · Kolhapur</div>
    </div>,
    size,
  );
}
