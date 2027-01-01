import { cn } from "@/lib/utils";

/** Gridly's logo: three cells and an active one. */
export function Logo({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 22 22"
      width={size}
      height={size}
      className={cn("logo-mark", className)}
    >
      <path d="M1 1h9v9H1zM12 1h9v9h-9zM1 12h9v9H1z" fill="currentColor" />
      <rect x="12" y="12" width="9" height="9" className="logo-on" />
    </svg>
  );
}
