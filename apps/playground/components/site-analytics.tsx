"use client";

import { Analytics } from "@vercel/analytics/next";
import { useEffect, useState } from "react";

/** The key Vercel's own opt-out example uses. */
export const OPT_OUT_KEY = "va-disable";

/** `?analytics=off` stops counting this browser; `?analytics=on` counts it again. */
const PARAM = "analytics";

const MESSAGES = {
  off: "Visits from this browser are no longer counted.",
  on: "Visits from this browser are counted again.",
  blocked: "This browser blocks site storage, so the choice could not be saved.",
};

function isOptedOut() {
  try {
    return localStorage.getItem(OPT_OUT_KEY) !== null;
  } catch {
    return false;
  }
}

/** Drops the event before it leaves the browser when this browser has opted out. */
export function beforeSend<T>(event: T): T | null {
  return isOptedOut() ? null : event;
}

/** Vercel Web Analytics, with an opt-out link so the owner's own visits are not counted. */
export function SiteAnalytics() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const choice = url.searchParams.get(PARAM);
    if (choice !== "off" && choice !== "on") return;
    try {
      if (choice === "off") localStorage.setItem(OPT_OUT_KEY, "1");
      else localStorage.removeItem(OPT_OUT_KEY);
      setMessage(MESSAGES[choice]);
    } catch {
      setMessage(MESSAGES.blocked);
    }
    // Out of the address bar, so a copied link does not opt out whoever opens it.
    url.searchParams.delete(PARAM);
    window.history.replaceState(window.history.state, "", url);
  }, []);

  return (
    <>
      <Analytics beforeSend={beforeSend} />
      <div role="status" className="fixed inset-x-4 bottom-4 z-50 flex justify-center empty:hidden">
        {message ? (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground shadow-lg">
            {message}
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="rounded font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Close
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
