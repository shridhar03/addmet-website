"use client";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import { BrandLogo } from "./BrandLogo";

/**
 * A solid-looking 3D ADD MET badge for page headers: the logo is stacked in
 * thin layers to give it real thickness, floats gently, and turns and drifts
 * across the header as the page scrolls.
 */
const LAYERS = 10;

export function LogoBadge3D({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const smooth = useSpring(scrollY, { stiffness: 120, damping: 24, mass: 0.4 });
  const rotateY = useTransform(smooth, [0, 500], [-22, 200]);
  const x = useTransform(smooth, [0, 500], [0, -260]);
  const y = useTransform(smooth, [0, 500], [0, 60]);
  const opacity = useTransform(smooth, [250, 480], [1, 0]);

  return (
    <motion.div
      ref={ref}
      aria-hidden
      className={`pointer-events-none [perspective:1100px] ${className}`}
      style={reduce ? undefined : { x, y, opacity }}
    >
      <motion.div
        className="relative w-full [transform-style:preserve-3d]"
        style={reduce ? { rotateY: -18, rotateX: 6 } : { rotateY, rotateX: 8 }}
      >
        <div className="animate-[badgeFloat_6s_ease-in-out_infinite] [transform-style:preserve-3d]">
          {Array.from({ length: LAYERS }, (_, i) => (
            <div
              key={i}
              className={i === 0 ? "relative" : "absolute inset-0"}
              style={{ transform: `translateZ(${-i * 2.2}px)`, filter: i === 0 ? "drop-shadow(0 24px 30px rgba(0,0,0,0.45))" : `brightness(${0.62 - i * 0.025})` }}
            >
              <BrandLogo animate={i === 0} delay={0.4} className="h-auto w-full" />
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
