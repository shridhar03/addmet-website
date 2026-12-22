import { BrandLogo } from "./BrandLogo";

/**
 * A solid-looking 3D ADD MET badge for page headers: the logo is stacked in
 * thin layers to give it real thickness, floats gently, and turns and drifts
 * across the header as the page scrolls (CSS scroll-driven animation).
 */
const LAYERS = 10;

export function LogoBadge3D({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none [perspective:1100px] ${className}`}>
      <div className="badge-drift">
        <div className="badge-turn relative w-full [transform-style:preserve-3d]">
          <div className="animate-[badgeFloat_6s_ease-in-out_infinite] [transform-style:preserve-3d]">
            {Array.from({ length: LAYERS }, (_, i) => (
              <div
                key={i}
                className={i === 0 ? "relative" : "absolute inset-0"}
                style={{ transform: `translateZ(${-i * 2.2}px)`, filter: i === 0 ? "drop-shadow(0 24px 30px rgba(0,0,0,0.45))" : `brightness(${0.62 - i * 0.025})` }}
              >
                {i === 0 ? <BrandLogo animate delay={0.4} className="h-auto w-full" /> : (
                  // The layers behind are only seen edge-on; a lazy file keeps the page small and is skipped on phones.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/brand/addmet-logo.svg`} alt="" width={1384} height={362} loading="lazy" className="h-auto w-full" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
