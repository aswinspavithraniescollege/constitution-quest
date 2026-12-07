"use client";

import { AdsterraBanner, BANNER_728x90, BANNER_320x50, BANNER_300x250 } from "./adsterra-banner";
import { LazyAd } from "./lazy-ad";

// ============================================================
// AdBar — a responsive ad placement that shows:
//   - 728x90 leaderboard on desktop (md and up)
//   - 320x50 mobile banner on small screens
//
// Non-sticky (inline) so it doesn't follow the user or overlap
// with the floating chat FAB at the bottom-right.
//
// Props:
//   variant: "top" | "bottom" — controls styling
//   showRectangle: if true, also shows a 300x250 rectangle (for sidebars)
// ============================================================

export function AdBar({ variant = "top" }: { variant?: "top" | "bottom" }) {
  return (
    <div
      className={`w-full flex justify-center items-center ${
        variant === "top"
          ? "py-2 border-b border-white/5 bg-black/20"
          : "py-2 border-t border-white/5 bg-black/20"
      }`}
      style={{ contain: "layout style paint" }}
    >
      {/* Desktop: 728x90 leaderboard */}
      <div className="hidden md:flex">
        <LazyAd fallbackHeight={90}>
          <AdsterraBanner {...BANNER_728x90} />
        </LazyAd>
      </div>
      {/* Mobile: 320x50 banner */}
      <div className="flex md:hidden">
        <LazyAd fallbackHeight={50}>
          <AdsterraBanner {...BANNER_320x50} />
        </LazyAd>
      </div>
    </div>
  );
}

// AdRectangle — 300x250 medium rectangle, for sidebar placement
export function AdRectangle() {
  return (
    <div className="w-full flex justify-center" style={{ contain: "layout style paint" }}>
      <LazyAd fallbackHeight={250}>
        <AdsterraBanner {...BANNER_300x250} />
      </LazyAd>
    </div>
  );
}
