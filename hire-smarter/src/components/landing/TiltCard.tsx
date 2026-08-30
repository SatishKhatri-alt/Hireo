/**
 * TiltCard — 3D CSS perspective tilt on hover.
 *
 * Motion spec (from motion.md):
 *  - Tilt up to ±12deg on X and Y axes based on mouse position within card
 *  - Lift: translateZ(8px) + subtle shadow elevation
 *  - Duration: 180ms ease-out on enter, 280ms ease-out on leave
 *  - Reduced-motion: no tilt, no lift — card stays flat
 *  - Glare: a soft radial highlight follows the mouse inside the card
 */

import { useRef, type ReactNode, type MouseEvent } from "react";

const MAX_TILT = 12;         // degrees
const GLARE_OPACITY = 0.08;  // very subtle

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

export function TiltCard({ children, className = "", disabled = false }: TiltCardProps) {
  const cardRef  = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  // Reduced-motion: skip tilt entirely
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (disabled || prefersReduced || !cardRef.current || !glareRef.current) return;

    const rect   = cardRef.current.getBoundingClientRect();
    const cx     = e.clientX - rect.left;
    const cy     = e.clientY - rect.top;
    const pctX   = cx / rect.width;   // 0→1 left→right
    const pctY   = cy / rect.height;  // 0→1 top→bottom

    const rotX =  (pctY - 0.5) * -MAX_TILT * 2; // negative: tilt toward mouse
    const rotY =  (pctX - 0.5) *  MAX_TILT * 2;

    cardRef.current.style.transform  = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(8px)`;
    cardRef.current.style.transition = "transform 180ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 180ms ease-out";

    // Glare highlight
    glareRef.current.style.background = `radial-gradient(circle at ${pctX * 100}% ${pctY * 100}%, rgba(255,255,255,${GLARE_OPACITY}), transparent 60%)`;
    glareRef.current.style.opacity    = "1";
  };

  const handleMouseLeave = () => {
    if (!cardRef.current || !glareRef.current) return;
    cardRef.current.style.transform  = "perspective(800px) rotateX(0deg) rotateY(0deg) translateZ(0px)";
    cardRef.current.style.transition = "transform 280ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 280ms ease-out";
    glareRef.current.style.opacity   = "0";
  };

  return (
    <div
      ref={cardRef}
      className={`relative overflow-hidden ${className}`}
      style={{ transformStyle: "preserve-3d", willChange: "transform" }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children}

      {/* Glare layer */}
      <div
        ref={glareRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0,
          transition: "opacity 180ms ease-out",
          pointerEvents: "none",
          borderRadius: "inherit",
        }}
      />
    </div>
  );
}
