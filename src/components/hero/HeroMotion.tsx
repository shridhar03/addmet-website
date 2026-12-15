/**
 * Hero background motion: a gold "horizon" arc rising over the solid navy,
 * like light catching the rim of a freshly plated part. A soft glow breathes
 * above the rim and a bright highlight travels slowly along it.
 * Pure SVG + CSS (no video, no extra JS), paused for reduced-motion users.
 */
export function HeroMotion({ className = "" }: { className?: string }) {
  // Upper half of a very wide ellipse, so only a gentle curve shows at the bottom of the hero.
  const arc = "M -500 1500 A 1300 760 0 0 1 2100 1500";
  return (
    <svg
      aria-hidden
      className={`pointer-events-none ${className}`}
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id="hm-rim" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#f5c84b" stopOpacity="0" />
          <stop offset="0.3" stopColor="#d9a72e" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#ffe08a" stopOpacity="1" />
          <stop offset="0.7" stopColor="#d9a72e" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f5c84b" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="hm-glow" cx="0.5" cy="1" r="0.6">
          <stop offset="0" stopColor="#f5c84b" stopOpacity="0.45" />
          <stop offset="0.45" stopColor="#d9a72e" stopOpacity="0.12" />
          <stop offset="1" stopColor="#d9a72e" stopOpacity="0" />
        </radialGradient>
        <filter id="hm-blur" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      {/* atmosphere above the rim */}
      <ellipse className="hm-breathe" cx="800" cy="760" rx="900" ry="300" fill="url(#hm-glow)" />
      {/* the dark body under the horizon */}
      <path d={`${arc} Z`} fill="var(--color-navy-950)" />
      {/* glowing rim */}
      <path className="hm-breathe" d={arc} fill="none" stroke="url(#hm-rim)" strokeWidth="10" filter="url(#hm-blur)" />
      <path d={arc} fill="none" stroke="url(#hm-rim)" strokeWidth="1.6" />
      {/* travelling highlight */}
      <path
        className="hm-sweep"
        d={arc}
        pathLength={1}
        fill="none"
        stroke="#fff4cf"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="0.06 0.94"
      />
    </svg>
  );
}
