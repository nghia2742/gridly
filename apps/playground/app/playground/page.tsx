import type { Metadata } from "next";
import { PlaygroundGrid } from "@/components/demos/playground-grid";
import { HowToPlay } from "@/components/playground/how-to-play";
import { PlayProvider } from "@/components/playground/play-steps";
// The version "Open in StackBlitz" installs. Imported here, on the server, so only
// the string reaches the browser.
import { version as gridlyVersion } from "../../../../packages/react/package.json";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "Every Gridly feature in one grid you can configure: editing, selection, clipboard, fill, undo, sorting, filtering, pinning, resizing, moving and hiding columns, theming, CSV and bulk-edit forms with async validation.",
};

export default function PlaygroundPage() {
  return (
    <div className="pg">
      <PlayProvider>
        <section aria-label="Interactive grid" className="pg-card">
          <PlaygroundGrid gridlyVersion={gridlyVersion} />
        </section>
        <HowToPlay />
      </PlayProvider>
    </div>
  );
}
