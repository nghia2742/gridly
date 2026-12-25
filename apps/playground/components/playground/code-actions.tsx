"use client";

import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";
import { openStackblitz } from "./open-stackblitz";
import type { PlaygroundSettings } from "./settings";
import { stackblitzNote, stackblitzProject } from "./stackblitz-project";

/** The code of the current settings: shown in place of the table, or as a project to edit. */
export function CodeActions({
  settings,
  version,
  showCode,
  onShowCodeChange,
}: {
  settings: PlaygroundSettings;
  /** The Gridly version the project installs from npm. */
  version: string;
  showCode: boolean;
  onShowCodeChange: (show: boolean) => void;
}) {
  const note = stackblitzNote(settings, version);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-1">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => onShowCodeChange(!showCode)}>
          <LineIcon name={showCode ? "rows" : "code"} />
          {showCode ? "Show table" : "Show code"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => openStackblitz(stackblitzProject(settings, version))}
        >
          <LineIcon name="external" />
          Open in StackBlitz
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        StackBlitz opens this setup as a real project, in a new tab.
        {note !== null ? ` ${note}` : ""}
      </p>
    </div>
  );
}
