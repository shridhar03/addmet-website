import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

/**
 * Official ADD MET logo (red "ADD" pill + blue "MET" panel), drawn as vector
 * artwork so it stays crisp at any size. `animate` plays the filling intro.
 */
export function Logo({ className = "", href = "/", animate = false, delay = 0 }: {
  variant?: "full" | "mark"; className?: string; priority?: boolean; href?: string | null; animate?: boolean; delay?: number;
}) {
  const img = <BrandLogo animate={animate} delay={delay} className={className} title="ADD MET Surface Technology" />;
  if (!href) return img;
  return (
    <Link href={href} aria-label="ADD MET Surface Technology — home" className="inline-flex shrink-0">
      {img}
    </Link>
  );
}
