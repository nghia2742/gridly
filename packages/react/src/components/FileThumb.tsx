"use client";

import type { ReactNode } from "react";
import { safeFileUrl } from "../cellTypes/files.js";

const IMAGE = /\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#]|$)/i;

export const isPicture = (name: string, type: string | undefined): boolean =>
  IMAGE.test(name) || type?.startsWith("image/") === true;

/** 900 B, 12 KB, 3.4 MB. */
export function sizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Math.round((bytes / 1024 / 1024) * 10) / 10} MB`;
}

/** A small picture of an image file, or the ending of the name of any other. */
export function FileThumb({
  name,
  url,
  type,
}: {
  name: string;
  url?: string;
  type?: string | undefined;
}): ReactNode {
  const ending = /\.([a-z0-9]{1,4})$/i.exec(name)?.[1];
  return (
    <span className="gridly-file-icon" aria-hidden="true">
      {url !== undefined && safeFileUrl(url) && isPicture(name, type) ? (
        <img src={url} alt="" />
      ) : (
        ending?.toUpperCase()
      )}
    </span>
  );
}
