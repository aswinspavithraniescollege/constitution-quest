"use client";

import Script from "next/script";

// ============================================================
// AdsterraNative — renders the Adsterra Native Banner.
//
// The native banner doesn't use atOptions — it loads a script
// that populates a container div with native ad content. We use
// next/script with strategy="lazyOnload" so it loads during idle
// time and doesn't block page rendering.
//
// The container div must have the exact ID that Adsterra expects.
// ============================================================

const NATIVE_KEY = "805ebe6c0c92b1bd2ad50593270834e6";
const CONTAINER_ID = `container-${NATIVE_KEY}`;
const SCRIPT_SRC = `https://bauval.org/21/${NATIVE_KEY}`;

export function AdsterraNative() {
  return (
    <div className="w-full overflow-hidden rounded-xl" style={{ contain: "layout style paint" }}>
      <Script
        id="adsterra-native"
        src={SCRIPT_SRC}
        strategy="lazyOnload"
        data-cfasync="false"
        async
      />
      <div id={CONTAINER_ID} className="w-full" />
    </div>
  );
}
