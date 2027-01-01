"use client";

import type { MouseEvent, ReactNode } from "react";
import { nameOf, safeFileUrl } from "../cellTypes/files.js";
import { isLinkGesture } from "../focus/domFocus.js";
import type { GridFile } from "./types.js";

const IMAGE = /\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#]|$)/i;

/**
 * The files of a `file` cell. As with a link, a click selects the cell and Ctrl/Cmd+click opens
 * the file.
 */
export function FileList({
  files,
  thumbnails,
}: {
  files: readonly GridFile[];
  thumbnails: boolean;
}): ReactNode {
  const open = (event: MouseEvent) => {
    if (isLinkGesture(event)) event.stopPropagation();
    else event.preventDefault();
  };
  return (
    <span className="gridly-files">
      {files.map((file, index) => {
        const name = nameOf(file);
        if (!safeFileUrl(file.url)) return <span key={index}>{file.url}</span>;
        const picture = thumbnails && (IMAGE.test(name) || file.type?.startsWith("image/"));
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
            onClick={open}
          >
            {picture ? <img className="gridly-thumbnail" src={file.url} alt={name} /> : name}
          </a>
        );
      })}
    </span>
  );
}
