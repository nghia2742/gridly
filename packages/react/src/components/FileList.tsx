"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { nameOf, safeFileUrl } from "../cellTypes/files.js";
import { isLinkGesture } from "../focus/domFocus.js";
import { FilePreview } from "./FilePreview.js";
import { isPicture } from "./FileThumb.js";
import type { GridFile } from "./types.js";

/**
 * The files of a `file` cell. A click on a file shows it in a preview; Ctrl/Cmd+click opens it
 * in a new tab, as for a link.
 */
export function FileList({
  files,
  thumbnails,
}: {
  files: readonly GridFile[];
  thumbnails: boolean;
}): ReactNode {
  const [shown, setShown] = useState<number | null>(null);
  const linked = files.filter((file) => safeFileUrl(file.url));
  const open = (event: MouseEvent, file: GridFile) => {
    // Not a click on the cell: on touch that could open the editor too.
    event.stopPropagation();
    if (isLinkGesture(event)) return;
    event.preventDefault();
    setShown(linked.indexOf(file));
  };
  return (
    <span className="gridly-files">
      {files.map((file, index) => {
        const name = nameOf(file);
        if (!safeFileUrl(file.url)) return <span key={index}>{file.url}</span>;
        const picture = thumbnails && isPicture(name, file.type);
        return (
          <a
            key={index}
            className="gridly-file"
            data-gridly-link=""
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            title={name}
            tabIndex={-1}
            draggable={false}
            // The cell keeps the focus, so that keys go on working on it after the preview.
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => open(event, file)}
          >
            {picture ? <img className="gridly-thumbnail" src={file.url} alt={name} /> : name}
          </a>
        );
      })}
      {shown === null ? null : (
        <FilePreview files={linked} start={shown} onClose={() => setShown(null)} />
      )}
    </span>
  );
}
