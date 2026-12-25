"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** The page title is still in view this far down, so Next.js leaves the page where it is. */
const NEAR_TOP = 120;

/** Finishes the scroll to the top on a new page, which Next.js skips when little is left. */
export function ScrollToTop() {
  const pathname = usePathname();
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (window.location.hash === "" && window.scrollY < NEAR_TOP) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [pathname]);

  return null;
}
