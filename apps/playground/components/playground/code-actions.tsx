"use client";

import { useId } from "react";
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
  const noteId = useId();
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        className="max-sm:gap-1.5 max-sm:px-2"
        onClick={() => onShowCodeChange(!showCode)}
      >
        <LineIcon name={showCode ? "rows" : "code"} />
        {showCode ? "Show table" : "Show code"}
      </Button>
      <Button
        type="button"
        variant="secondary"
        className="max-sm:gap-1.5 max-sm:px-2"
        aria-label="Open in StackBlitz, in a new tab"
        aria-describedby={note === null ? undefined : noteId}
        title="Opens this setup as a real project"
        onClick={() => openStackblitz(stackblitzProject(settings, version))}
      >
        StackBlitz
        <LineIcon name="external" className="max-sm:hidden" />
      </Button>
      {note === null ? null : (
        <p id={noteId} className="w-full text-[0.8125rem] text-muted-foreground">
          {note}
        </p>
      )}
    </>
  );
}
