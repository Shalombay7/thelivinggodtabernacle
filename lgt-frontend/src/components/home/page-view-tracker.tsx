"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const VISITOR_KEY = "tlg-analytics-visitor-v1";
const SESSION_KEY = "tlg-analytics-session-v1";
const ATTRIBUTION_KEY = "tlg-analytics-attribution-v1";

function newIdentifier() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function storageId(storage: Storage, key: string) {
  let value = storage.getItem(key);
  if (!value) {
    value = newIdentifier();
    storage.setItem(key, value);
  }
  return value;
}

export function PageViewTracker() {
  const pathname = usePathname();
  const lastTrackedPath = useRef("");

  useEffect(() => {
    if (!pathname || pathname === lastTrackedPath.current || pathname.startsWith("/dashboard") || pathname.startsWith("/api/")) return;
    lastTrackedPath.current = pathname;

    try {
      const visitorId = storageId(window.localStorage, VISITOR_KEY);
      const sessionId = storageId(window.sessionStorage, SESSION_KEY);
      let attribution = window.sessionStorage.getItem(ATTRIBUTION_KEY);
      if (!attribution) {
        const referrer = document.referrer && new URL(document.referrer).origin !== window.location.origin
          ? document.referrer
          : "";
        const params = new URLSearchParams(window.location.search);
        attribution = JSON.stringify({
          referrer,
          campaignSource: params.get("utm_source"),
          campaignMedium: params.get("utm_medium"),
          campaignName: params.get("utm_campaign"),
        });
        window.sessionStorage.setItem(ATTRIBUTION_KEY, attribution);
      }
      const campaign = JSON.parse(attribution) as { referrer?: string; campaignSource?: string | null; campaignMedium?: string | null; campaignName?: string | null };
      void fetch("/api/analytics/track", {
        method: "POST",
        credentials: "same-origin",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pagePath: pathname, visitorId, sessionId, ...campaign }),
      }).catch(() => undefined);
    } catch {
      // Analytics should never interrupt a visitor if browser storage is unavailable.
    }
  }, [pathname]);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/dashboard") || pathname.startsWith("/api/")) return;

    let visitorId: string;
    let sessionId: string;
    try {
      visitorId = storageId(window.localStorage, VISITOR_KEY);
      sessionId = storageId(window.sessionStorage, SESSION_KEY);
    } catch {
      return;
    }

    const heartbeat = () => {
      void fetch("/api/analytics/presence", {
        method: "POST",
        credentials: "same-origin",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pagePath: window.location.pathname, visitorId, sessionId }),
      }).catch(() => undefined);
    };

    heartbeat();
    const interval = window.setInterval(heartbeat, 30_000);
    return () => window.clearInterval(interval);
  }, [pathname]);

  return null;
}
