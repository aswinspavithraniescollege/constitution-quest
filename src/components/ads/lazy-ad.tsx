"use client";

import { useState, useEffect, useRef, ReactNode } from "react";

// LazyAd — wraps an ad component and only renders it when it scrolls near
// the viewport. Uses IntersectionObserver. This prevents ads below the fold
// from making any network requests or executing JavaScript until the user
// is about to see them — key for keeping the page fast.
//
// Props:
//   children: the ad component to lazy-load
//   fallbackHeight: height (in px) to reserve while loading, prevents layout shift
//   rootMargin: how far before the viewport to trigger (default 200px)
export function LazyAd({ children, fallbackHeight = 90, rootMargin = "200px" }: {
  children: ReactNode;
  fallbackHeight?: number;
  rootMargin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect(); // only trigger once
        }
      },
      { rootMargin, threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div ref={ref} style={{ minHeight: visible ? "auto" : fallbackHeight }} className="w-full">
      {visible ? children : null}
    </div>
  );
}
