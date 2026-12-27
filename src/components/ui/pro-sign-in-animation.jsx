"use client";

import { Fragment, useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

const RING_SIZES = [300, 372, 452, 542, 644, 758, 884, 1000];

export function ProSignInAnimation({
  children,
  className = "",
  showRings = true,
  hovering = false,
}) {
  const portalRef = useRef(null);
  const gradientId = useId().replace(/:/g, "");

  useEffect(() => {
    const portal = portalRef.current;
    if (!portal) return undefined;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) {
      portal.style.setProperty("--tx", "0px");
      portal.style.setProperty("--ty", "0px");
      return undefined;
    }

    let frame = null;
    let px = 0;
    let py = 0;
    let targetX = 0;
    let targetY = 0;

    const handlePointerMove = (event) => {
      if (!window.innerWidth || !window.innerHeight) return;
      targetX = (event.clientX / window.innerWidth) * 2 - 1;
      targetY = (event.clientY / window.innerHeight) * 2 - 1;
    };

    const animate = () => {
      px += (targetX - px) * 0.05;
      py += (targetY - py) * 0.05;

      portal.style.setProperty("--tx", `${(px * -14).toFixed(2)}px`);
      portal.style.setProperty("--ty", `${(py * -10).toFixed(2)}px`);

      frame = window.requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    frame = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  useEffect(() => {
    const portal = portalRef.current;
    if (!portal) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return;

    const targetRate = hovering ? 4.5 : 1;
    const animated = portal.querySelectorAll(
      ".bechedaw-portal-arc, .bechedaw-portal-wave"
    );

    animated.forEach((el) => {
      if (typeof el.getAnimations !== "function") return;
      el.getAnimations().forEach((animation) => {
        animation.playbackRate = targetRate;
      });
    });
  }, [hovering, showRings]);

  return (
    <div
      ref={portalRef}
      className={cn(
        "bechedaw-portal relative flex min-h-[calc(100vh-4rem)] w-full flex-col overflow-hidden bg-[#F3EBDD] text-[#1E1411]",
        hovering ? "is-hovering" : "",
        className
      )}
    >
      <style>{`
        .bechedaw-portal {
          --tx: 0px;
          --ty: 0px;
        }
        .bechedaw-portal-glow {
          position: absolute;
          left: 50%;
          top: 50%;
          width: min(82vw, 760px);
          height: min(82vw, 760px);
          border-radius: 9999px;
          background: radial-gradient(
            circle,
            rgba(255, 106, 43, 0.24) 0%,
            rgba(140, 127, 115, 0.14) 44%,
            rgba(243, 235, 221, 0) 74%
          );
          filter: blur(28px);
          opacity: 0.85;
          transform: translate3d(
            calc(-50% + var(--tx) * 0.75),
            calc(-50% + var(--ty) * 0.75),
            0
          ) scale(1);
          transition: opacity 0.35s ease, transform 0.35s ease;
          will-change: transform, opacity;
          pointer-events: none;
        }
        .bechedaw-portal.is-hovering .bechedaw-portal-glow {
          opacity: 1;
          transform: translate3d(
            calc(-50% + var(--tx) * 0.75),
            calc(-50% + var(--ty) * 0.75),
            0
          ) scale(1.12);
        }
        .bechedaw-portal-rings {
          position: absolute;
          left: 50%;
          top: 50%;
          width: max(135vw, 135vh);
          height: max(135vw, 135vh);
          min-width: 880px;
          min-height: 880px;
          max-width: 1900px;
          max-height: 1900px;
          transform: translate3d(
            calc(-50% + var(--tx)),
            calc(-50% + var(--ty)),
            0
          );
          will-change: transform;
          pointer-events: none;
        }
        .bechedaw-portal-wave {
          fill: none;
          stroke: rgba(255, 106, 43, 0.38);
          stroke-width: 1.75;
          transform-origin: 1000px 1000px;
          animation: bechedaw-portal-wave 8s cubic-bezier(0.16, 1, 0.3, 1) infinite;
        }
        .bechedaw-portal-wave-b {
          animation-delay: -4s;
        }
        .bechedaw-portal.is-hovering .bechedaw-portal-wave {
          stroke: rgba(255, 106, 43, 0.58);
        }
        .bechedaw-portal-base {
          fill: none;
          stroke: rgba(140, 127, 115, 0.28);
          stroke-width: 1.5;
          transition: stroke 0.3s ease;
        }
        .bechedaw-portal.is-hovering .bechedaw-portal-base {
          stroke: rgba(255, 106, 43, 0.34);
        }
        .bechedaw-portal-arc {
          fill: none;
          stroke-width: 2.5;
          stroke-linecap: round;
          opacity: 0.9;
          transform-origin: 1000px 1000px;
          transition: opacity 0.3s ease, stroke-width 0.3s ease;
          animation: bechedaw-portal-orbit var(--duration, 28s) linear infinite;
        }
        .bechedaw-portal.is-hovering .bechedaw-portal-arc {
          opacity: 1;
          stroke-width: 3.25;
        }
        .bechedaw-portal-arc.is-reverse {
          animation-direction: reverse;
        }
        @keyframes bechedaw-portal-orbit {
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes bechedaw-portal-wave {
          0% {
            transform: scale(1);
            opacity: 0;
          }
          12% {
            opacity: 0.72;
          }
          100% {
            transform: scale(3.3);
            opacity: 0;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .bechedaw-portal-wave,
          .bechedaw-portal-arc {
            animation: none;
          }
          .bechedaw-portal-wave {
            opacity: 0;
          }
        }
      `}</style>

      <div aria-hidden="true" className="bechedaw-portal-glow" />

      {showRings ? (
        <svg
          className="bechedaw-portal-rings"
          viewBox="0 0 2000 2000"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={gradientId}
              gradientUnits="userSpaceOnUse"
              x1="300"
              y1="300"
              x2="1700"
              y2="1700"
            >
              <stop offset="0%" stopColor="#FF6A2B" />
              <stop offset="55%" stopColor="#E8541B" />
              <stop offset="100%" stopColor="#8C7F73" />
            </linearGradient>
          </defs>

          <circle className="bechedaw-portal-wave" cx="1000" cy="1000" r="300" />
          <circle
            className="bechedaw-portal-wave bechedaw-portal-wave-b"
            cx="1000"
            cy="1000"
            r="300"
          />

          {RING_SIZES.map((radius, index) => {
            const arcLength = 14 + (index % 3) * 6;

            return (
              <Fragment key={radius}>
                <circle
                  className="bechedaw-portal-base"
                  cx="1000"
                  cy="1000"
                  r={radius}
                />
                <circle
                  className={cn(
                    "bechedaw-portal-arc",
                    index % 2 ? "is-reverse" : ""
                  )}
                  cx="1000"
                  cy="1000"
                  r={radius}
                  stroke={`url(#${gradientId})`}
                  pathLength="100"
                  strokeDasharray={`${arcLength} ${100 - arcLength}`}
                  style={{
                    "--duration": `${22 + index * 7}s`,
                    animationDelay: `${-index * 4.5}s`,
                  }}
                />
              </Fragment>
            );
          })}
        </svg>
      ) : null}

      <div className="relative z-10 flex w-full flex-1 flex-col">{children}</div>
    </div>
  );
}

export default ProSignInAnimation;
