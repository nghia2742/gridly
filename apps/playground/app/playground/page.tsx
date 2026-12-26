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
    <div className="playground-page mx-auto flex w-full max-w-[1400px] flex-col gap-2 p-2 pt-(--header-height) sm:p-3 sm:pt-(--header-height)">
      <header className="site-enter cell-corner flex flex-col gap-2 rounded-lg bg-brand p-5 text-brand-foreground [--cell-opacity:0.14] sm:px-8 sm:py-6 sm:[@media(height<800px)]:flex-row sm:[@media(height<800px)]:items-baseline sm:[@media(height<800px)]:gap-4 sm:[@media(height<800px)]:py-3">
        <h1 className="text-[clamp(2.25rem,4vw,3rem)] leading-none font-bold tracking-[-0.04em] [@media(height<800px)]:text-3xl">
          Playground
        </h1>
        <p className="text-[1.0625rem] leading-relaxed">One table with every Gridly feature.</p>
      </header>

      <PlayProvider>
        <section
          aria-label="Interactive grid"
          className="site-enter site-enter-delay-1 rounded-lg bg-card p-2 pt-4 sm:p-3 sm:pt-5"
        >
          <PlaygroundGrid gridlyVersion={gridlyVersion} />
        </section>
        <HowToPlay />
      </PlayProvider>
    </div>
  );
}
