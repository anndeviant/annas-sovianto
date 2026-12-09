"use client";

import { useEffect } from "react";

type AssetWarmupProps = {
  /** Image URLs below the fold, in page order. */
  urls: string[];
};

type Connection = { saveData?: boolean };

/**
 * Downloads and decodes the below-the-fold images in the background, one at a
 * time while the browser is idle, once the page has loaded. The photos total
 * about 1 MB, so by the time you scroll to Journey, Proof of work or On the
 * record they are already in memory and appear at once, instead of everything
 * loading and decoding in the same moment you reach it.
 */
export default function AssetWarmup({ urls }: AssetWarmupProps) {
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    if (connection?.saveData) {
      return;
    }

    let cancelled = false;
    // Keep the decoded images referenced so the browser does not drop them.
    const kept: HTMLImageElement[] = [];

    const idle = () =>
      new Promise<void>((resolve) => {
        const ric = (window as Window & { requestIdleCallback?: Window["requestIdleCallback"] }).requestIdleCallback;
        if (typeof ric === "function") {
          ric(() => resolve(), { timeout: 1500 });
        } else {
          window.setTimeout(resolve, 150);
        }
      });

    const run = async () => {
      for (const url of urls) {
        if (cancelled) {
          return;
        }
        await idle();
        const image = new Image();
        image.decoding = "async";
        image.fetchPriority = "low";
        image.src = url;
        kept.push(image);
        try {
          await image.decode();
        } catch {
          // A broken URL just skips; the normal <img> will show its own fallback.
        }
      }
    };

    const start = () => {
      void run();
    };
    if (document.readyState === "complete") {
      // Give the hero a moment of calm first.
      const timer = window.setTimeout(start, 800);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }
    window.addEventListener("load", start, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", start);
    };
  }, [urls]);

  return null;
}
