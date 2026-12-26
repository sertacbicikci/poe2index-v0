"use client";

import { useEffect, useState } from "react";

// Set this public tracking ID via the environment or the site's configuration
// once the owner has created the Google Analytics web data stream.
const configuredMeasurementId = "G-VQ0D71HF27";
const measurementId =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || configuredMeasurementId;
const enabled =
  /^[G]-[A-Z0-9]+$/.test(measurementId) &&
  process.env.NEXT_PUBLIC_VERCEL_ENV !== "preview";
const preferenceKey = "poe2index:analytics:v1";
type Choice = "granted" | "denied";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
} & Record<`ga-disable-${string}`, boolean | undefined>;

function readChoice(): Choice | null {
  try {
    const value = localStorage.getItem(preferenceKey);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function startAnalytics() {
  const w = window as unknown as AnalyticsWindow;
  w[`ga-disable-${measurementId}`] = false;
  if (document.getElementById("poe2index-google-tag")) {
    w.gtag?.("consent", "update", { analytics_storage: "granted" });
    return;
  }

  const dataLayer = (w.dataLayer ??= []);
  w.gtag = function (..._args: unknown[]) {
    dataLayer.push(arguments);
  };
  w.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  w.gtag("js", new Date());
  // GA4's enhanced measurement tracks Next.js history changes. Do not also
  // send manual page_view events, which would duplicate those views.
  w.gtag("config", measurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  const script = document.createElement("script");
  script.id = "poe2index-google-tag";
  script.async = true;
  script.src =
    "https://www.googletagmanager.com/gtag/js?id=" +
    encodeURIComponent(measurementId);
  document.head.appendChild(script);
}

function stopAnalytics() {
  const w = window as unknown as AnalyticsWindow;
  w[`ga-disable-${measurementId}`] = true;
  const script = document.getElementById("poe2index-google-tag");
  if (!script) return false;
  w.gtag?.("consent", "update", { analytics_storage: "denied" });

  // Remove first-party Analytics cookies for this site, without touching
  // session, forum, or other application storage.
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim() ?? "";
    if (!/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) continue;
    document.cookie = name + "=; Max-Age=0; Path=/";
    document.cookie =
      name + "=; Max-Age=0; Path=/; Domain=" + location.hostname;
    if (location.hostname.endsWith(".poe2index.com")) {
      document.cookie = name + "=; Max-Age=0; Path=/; Domain=poe2index.com";
    }
  }
  return true;
}

export function AnalyticsPreferences() {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const apply = () => {
      const saved = readChoice();
      setChoice(saved);
      setVisible(saved === null);
      if (saved === "granted") startAnalytics();
      else if (stopAnalytics()) location.reload();
    };
    apply();
    const sync = (event: StorageEvent) => {
      if (event.key === preferenceKey || event.key === null) apply();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  if (!enabled) return null;

  function choose(next: Choice) {
    let persisted = false;
    try {
      localStorage.setItem(preferenceKey, next);
      persisted = true;
    } catch {
      // The choice still applies to this tab if storage is unavailable.
    }
    setChoice(next);
    setVisible(false);
    if (next === "granted") startAnalytics();
    else if (stopAnalytics() && persisted) location.reload();
  }

  return (
    <>
      <button className="analytics-settings" onClick={() => setVisible(true)}>
        Cookie settings
      </button>
      {visible && (
        <section
          className="analytics-banner"
          aria-label="Analytics cookie preferences"
          aria-live="polite"
        >
          <div className="analytics-copy">
            <h2>Help improve PoE2Index</h2>
            <p>
              Optional Google Analytics cookies help us understand which pages
              and tools people use. Advertising personalization is disabled. You
              can change your choice anytime in Cookie settings.
            </p>
            {choice !== null && (
              <small>
                Current choice:{" "}
                {choice === "granted"
                  ? "Analytics accepted"
                  : "Analytics declined"}
              </small>
            )}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noreferrer"
            >
              How Google uses this data ↗
            </a>
          </div>
          <div className="analytics-actions">
            <button onClick={() => choose("denied")}>Decline</button>
            <button onClick={() => choose("granted")}>Accept analytics</button>
          </div>
        </section>
      )}
    </>
  );
}
