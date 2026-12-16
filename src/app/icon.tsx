import { ImageResponse } from "next/og";
import { LogoSvgStatic } from "@/components/brand/LogoSvgStatic";

export const dynamic = "force-static";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff", borderRadius: 12 }}>
      <LogoSvgStatic width={62} />
    </div>,
    size,
  );
}
