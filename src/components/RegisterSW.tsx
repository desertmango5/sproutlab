"use client";

import { useEffect } from "react";

/**
 * Registered in production only — a service worker sitting in front of the
 * dev server fights with hot reload.
 */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () =>
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // An unregistered worker costs offline fallback, nothing else.
      });

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  return null;
}
