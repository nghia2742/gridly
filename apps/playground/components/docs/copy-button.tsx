"use client";

import { useEffect, useRef, useState } from "react";

const LABELS = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

export function CopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<keyof typeof LABELS>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), 2000);
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="min-h-9 rounded-sm px-3 text-sm font-medium text-code-foreground/80 transition-colors hover:bg-code-foreground/10 hover:text-code-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-code-foreground active:translate-y-px"
    >
      <span aria-live="polite">{LABELS[status]}</span>
    </button>
  );
}
