"use client";

import { useMemo } from "react";

// ============================================================
// AdsterraBanner — renders a single Adsterra banner ad in an
// isolated <iframe>. Each banner gets its own iframe so the
// `atOptions` global variable doesn't conflict between multiple
// banner ads on the same page.
//
// Props:
//   adKey:  the Adsterra key (e.g. "4c878919a0c9fe3f5756d1f20537bf91")
//   width:  ad width in px (728, 320, 300)
//   height: ad height in px (90, 50, 250)
//
// The iframe uses loading="lazy" so it doesn't load until near
// the viewport, and sandbox attributes for security.
// ============================================================

type BannerSize = {
  adKey: string;
  width: number;
  height: number;
};

// Pre-configured ad units (from the Adsterra dashboard)
export const BANNER_728x90: BannerSize = {
  adKey: "4c878919a0c9fe3f5756d1f20537bf91",
  width: 728,
  height: 90,
};

export const BANNER_320x50: BannerSize = {
  adKey: "b2a9f3c9354699d265820779168b2613",
  width: 320,
  height: 50,
};

export const BANNER_300x250: BannerSize = {
  adKey: "37edd33efb67c11e87351e02928a371a",
  width: 300,
  height: 250,
};

export function AdsterraBanner({ adKey, width, height }: BannerSize) {
  // Build the iframe srcDoc — a complete HTML doc with the ad code.
  // Using srcDoc isolates the ad's JavaScript (atOptions) from the main page.
  const srcDoc = useMemo(() => {
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { margin: 0; padding: 0; overflow: hidden; background: transparent; }
</style>
</head>
<body>
<script type="text/javascript">
  atOptions = {
    'key' : '${adKey}',
    'format' : 'iframe',
    'height' : ${height},
    'width' : ${width},
    'params' : {}
  };
</script>
<script type="text/javascript" src="https://bauval.org/22/${adKey}"></script>
</body>
</html>`;
  }, [adKey, width, height]);

  return (
    <iframe
      srcDoc={srcDoc}
      width={width}
      height={height}
      style={{
        border: 0,
        overflow: "hidden",
        display: "block",
        margin: "0 auto",
        maxWidth: "100%",
      }}
      title="Advertisement"
      loading="lazy"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    />
  );
}
