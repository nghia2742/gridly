"use client";

import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";
import { openStackblitz } from "./open-stackblitz";
import type { PlaygroundSettings } from "./settings";
import { stackblitzNote, stackblitzProject } from "./stackblitz-project";

/** Turns the current settings into a project the reader can edit. */
export function OpenInStackblitz({
  settings,
  version,
}: {
  settings: PlaygroundSettings;
  /** The Gridly version the project installs from npm. */
  version: string;
}) {
  const note = stackblitzNote(settings, version);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-1">
      <Button
        type="button"
        variant="secondary"
        onClick={() => openStackblitz(stackblitzProject(settings, version))}
      >
        <LineIcon name="code" />
        Open in StackBlitz
      </Button>
      <p className="text-sm text-muted-foreground">
        Edit this setup as a real project, in a new tab.
        {note !== null ? ` ${note}` : ""}
      </p>
    </div>
  );
}
