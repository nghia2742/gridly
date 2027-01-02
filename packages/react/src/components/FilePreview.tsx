"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { nameOf } from "../cellTypes/files.js";
import { useLabels } from "../labels.js";
import { isPicture, sizeText } from "./FileThumb.js";
import type { GridFile } from "./types.js";

/** Text files are cut here, in characters. */
const TEXT_LIMIT = 100_000;

export type PreviewKind = "image" | "video" | "audio" | "pdf" | "text" | undefined;

/** How the browser itself can show a file; undefined when it cannot. */
export function previewKind(file: GridFile): PreviewKind {
  const path = file.url.split(/[?#]/)[0] ?? "";
  const name = nameOf(file);
  const type = file.type ?? "";
  const is = (prefix: string, endings: RegExp) =>
    type === "" ? endings.test(name) || endings.test(path) : type.startsWith(prefix);
  if (isPicture(name, file.type) || isPicture(path, file.type)) return "image";
  if (is("video/", /\.(?:mp4|webm|ogv|mov)$/i)) return "video";
  if (is("audio/", /\.(?:mp3|wav|ogg|m4a)$/i)) return "audio";
  // Framed only when the address says PDF too: a name alone must not put a page in a frame.
  if (type === "" || type === "application/pdf") {
    if (/\.pdf$/i.test(path) || (file.url.startsWith("blob:") && /\.pdf$/i.test(name))) {
      return "pdf";
    }
  }
  const plain = /^(?:text\/(?:plain|csv|markdown)|application\/json)$/;
  if (type === "" ? /\.(?:txt|csv|md|json|log)$/i.test(name) : plain.test(type)) return "text";
  return undefined;
}

/** The text of a file, or null while it loads and when it cannot be read. */
function useText(url: string | undefined, onFail: () => void): string | null {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (url === undefined) return;
    const abort = new AbortController();
    setText(null);
    fetch(url, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(response.statusText);
        setText((await response.text()).slice(0, TEXT_LIMIT));
      })
      .catch(() => {
        if (!abort.signal.aborted) onFail();
      });
    return () => abort.abort();
  }, [url]);
  return text;
}

/** A frame shows the server's error page, so a PDF that is gone is asked after first. */
function useMissing(url: string | undefined, onMissing: () => void): void {
  useEffect(() => {
    if (url === undefined || url.startsWith("blob:")) return;
    const abort = new AbortController();
    fetch(url, { method: "HEAD", signal: abort.signal }).then(
      (response) => {
        if (response.status === 404 || response.status === 410) onMissing();
      },
      // Another site may not allow the question; the frame can still show it.
      () => {},
    );
    return () => abort.abort();
  }, [url]);
}

const stop = (event: SyntheticEvent) => event.stopPropagation();

/**
 * Nothing done in the preview is a gesture of the grid or of the editor it is opened from,
 * although it is inside them.
 */
const OWN_EVENTS = {
  onClick: stop,
  onDoubleClick: stop,
  onMouseDown: stop,
  onMouseUp: stop,
  onMouseOver: stop,
  onPointerDown: stop,
  onPointerUp: stop,
  onPointerMove: stop,
  onTouchStart: stop,
  onTouchEnd: stop,
  onContextMenu: stop,
  onKeyUp: stop,
  onCopy: stop,
  onCut: stop,
  onPaste: stop,
  onDragStart: stop,
  onDragOver: stop,
  onDrop: stop,
};

/** The files of a cell, one at a time, in a dialog over the page. */
export function FilePreview({
  files,
  start,
  onClose,
}: {
  files: readonly GridFile[];
  start: number;
  onClose: () => void;
}): ReactNode {
  const labels = useLabels().cells;
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(start);
  const [failed, setFailed] = useState<string | null>(null);
  const file = files[Math.min(index, files.length - 1)];

  // A layout effect: its cleanup runs while the dialog is still there, which gives the focus back.
  useLayoutEffect(() => {
    const element = dialog.current;
    if (element === null) return;
    if (typeof element.showModal === "function") element.showModal();
    else element.setAttribute("open", "");
    // `showModal` picks the first link, where Enter would open a tab.
    closeButton.current?.focus();
    // The page behind stays where it is.
    const page = element.ownerDocument.documentElement;
    const { overflow } = page.style;
    page.style.overflow = "hidden";
    return () => {
      page.style.overflow = overflow;
      // Closing gives the focus back to where it was.
      element.close?.();
    };
  }, []);

  let kind = file === undefined || failed === file.url ? undefined : previewKind(file);
  // Some phones have no viewer of their own, and would show an empty frame.
  if (kind === "pdf" && navigator.pdfViewerEnabled === false) kind = undefined;
  const fail = () => setFailed(file?.url ?? null);
  const text = useText(kind === "text" ? file?.url : undefined, fail);
  useMissing(kind === "pdf" ? file?.url : undefined, fail);
  if (file === undefined) return null;
  const name = nameOf(file);
  const step = (by: number) => setIndex((index + by + files.length) % files.length);

  return (
    <dialog
      ref={dialog}
      className="gridly-preview"
      aria-label={name}
      data-gridly-editor=""
      {...OWN_EVENTS}
      onClick={(event) => {
        event.stopPropagation();
        // A click beside the box; the second click of a double click is left alone.
        if (event.target === event.currentTarget && event.detail <= 1) onClose();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
        // A player moves in its file with the arrows.
        if (files.length < 2 || event.target instanceof HTMLMediaElement) return;
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <div className="gridly-preview-box">
        <div className="gridly-preview-bar">
          <span className="gridly-preview-name">
            {name}
            <small>
              {[
                files.length > 1 ? `${index + 1} / ${files.length}` : undefined,
                file.size === undefined ? undefined : sizeText(file.size),
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </span>
          <a href={file.url} target="_blank" rel="noopener noreferrer">
            {labels.openFile}
          </a>
          <a href={file.url} download={name} target="_blank" rel="noopener noreferrer">
            {labels.downloadFile}
          </a>
          <button ref={closeButton} type="button" aria-label={labels.closePreview} onClick={onClose}>
            ×
          </button>
        </div>
        <div className="gridly-preview-body" key={file.url}>
          {kind === "image" ? (
            <img src={file.url} alt={name} onError={fail} />
          ) : kind === "video" ? (
            <video src={file.url} controls onError={fail} />
          ) : kind === "audio" ? (
            <audio src={file.url} controls onError={fail} />
          ) : kind === "pdf" ? (
            <iframe src={file.url} title={name} />
          ) : kind === "text" ? (
            <pre tabIndex={0}>{text ?? "…"}</pre>
          ) : (
            <p>{labels.noPreview}</p>
          )}
        </div>
        {files.length > 1 ? (
          <div className="gridly-preview-steps">
            <button type="button" onClick={() => step(-1)}>
              ‹ {labels.previousFile}
            </button>
            <button type="button" onClick={() => step(1)}>
              {labels.nextFile} ›
            </button>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
