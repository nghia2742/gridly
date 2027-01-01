import type { ReactNode } from "react";

/** Each page fades in when it opens. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-in">{children}</div>;
}
