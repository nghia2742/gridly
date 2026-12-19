import type { ReactNode } from "react";

export const metadata = {
  title: "Gridly playground",
  description: "Gridly library demo and integration environment",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
