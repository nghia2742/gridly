"use client";

import { useRef, useState, type ReactNode } from "react";
import { accepts, entriesOf, nameOf, safeFileUrl } from "../cellTypes/files.js";
import type { PreparedValue } from "../editing/cellValue.js";
import { FLOATING_STYLE, useFloatingPanel } from "../editing/useFloatingPanel.js";
import { isLinkGesture } from "../focus/domFocus.js";
import { useLabels } from "../labels.js";
import { FilePreview } from "./FilePreview.js";
import { FileThumb, sizeText } from "./FileThumb.js";
import { EDITOR_STYLE } from "./EditorError.js";
import type { GridFile, GridFileSettings } from "./types.js";

/** Width of the panel in pixels, as `.gridly-file-editor` has it. */
const PANEL_WIDTH = 320;

export interface FileEditorProps {
  initial: unknown;
  settings: Partial<GridFileSettings>;
  prepare: (value: unknown) => PreparedValue;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  commitOnBlur: boolean;
}

/**
 * Editor of a `file` column: the files with a button to take each out, and one to add more, which
 * the app's `upload` sends. Files can also be dropped on it. "Done" saves, Escape cancels, and
 * leaving the editor saves what has finished uploading.
 */
export function FileEditor({
  initial,
  settings,
  prepare,
  onCommit,
  onCancel,
  commitOnBlur,
}: FileEditorProps): ReactNode {
  const { upload, accept, maxFiles, maxSize } = settings;
  const labels = useLabels();
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  const [start] = useState(() => entriesOf(initial));
  const [files, setFiles] = useState(start);
  // The latest list, for uploads that finish and for leaving the editor.
  const latest = useRef(files);
  /** The files on their way, by name. */
  const [pending, setPending] = useState<File[]>([]);
  const uploading = pending.length;
  const [over, setOver] = useState(false);
  const [shown, setShown] = useState<GridFile | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [address, setAddress] = useState("");
  useFloatingPanel(anchorRef, panelRef, "beside", PANEL_WIDTH);

  const change = (next: GridFile[]) => {
    latest.current = next;
    setFiles(next);
  };

  const finish = (end: () => void) => {
    if (done.current) return;
    done.current = true;
    end();
  };

  /** The list with an address still in its field, which is not to be lost. */
  const withTyped = () =>
    address.trim() === "" ? latest.current : [...latest.current, { name: "", url: address.trim() }];

  const changed = () =>
    latest.current.length !== start.length ||
    latest.current.some((file, index) => file !== start[index]);

  const save = () => {
    if (!changed() && address.trim() === "") return finish(onCancel);
    const prepared = prepare(withTyped());
    if (prepared.ok) finish(() => onCommit(prepared.value));
    else setErrors([prepared.message]);
  };

  const add = async (picked: readonly File[]) => {
    if (upload === undefined || picked.length === 0) return;
    const problems: string[] = [];
    let room = maxFiles === undefined ? Infinity : maxFiles - latest.current.length - uploading;
    const taken = picked.filter((file) => {
      if (!accepts(accept, file.name, file.type)) problems.push(labels.cells.fileType(file.name));
      else if (maxSize !== undefined && file.size > maxSize) {
        problems.push(labels.cells.fileTooLarge(file.name));
      } else if (room < 1) problems.push(labels.cells.tooManyFiles(maxFiles ?? 0));
      else {
        room -= 1;
        return true;
      }
      return false;
    });
    setErrors([...new Set(problems)]);
    setPending((all) => [...all, ...taken]);
    await Promise.all(
      taken.map(async (file) => {
        try {
          const sent = await upload(file);
          // The editor may be gone, and with it the place for the file.
          if (done.current) return;
          change([
            ...latest.current,
            { name: sent.name ?? file.name, url: sent.url, size: file.size, type: file.type },
          ]);
        } catch {
          if (!done.current) setErrors((all) => [...all, labels.cells.uploadFailed(file.name)]);
        } finally {
          if (!done.current) setPending((all) => all.filter((other) => other !== file));
        }
      }),
    );
  };

  const addAddress = () => {
    const url = address.trim();
    if (url === "") return;
    const next = [...latest.current, { name: "", url }];
    const prepared = prepare(next);
    if (!prepared.ok) return setErrors([prepared.message]);
    setErrors([]);
    setAddress("");
    change(next);
  };

  const limits = [
    accept,
    maxSize === undefined ? undefined : labels.cells.fileSizeLimit(sizeText(maxSize)),
    maxFiles === undefined ? undefined : labels.cells.fileCountLimit(maxFiles),
  ].filter(Boolean);

  return (
    <div
      ref={anchorRef}
      className="gridly-editor-form"
      data-gridly-editor=""
      style={EDITOR_STYLE}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape") {
          event.preventDefault();
          finish(onCancel);
        }
      }}
      onBlur={(event) => {
        const editor = event.currentTarget;
        if (editor.contains(event.relatedTarget)) return;
        // The window lost the focus, as when the file dialog opens.
        if (editor.contains(editor.ownerDocument.activeElement)) return;
        // Nor is it left for the preview: a PDF viewer in it takes the focus out of the page.
        if (editor.querySelector("dialog") !== null) return;
        if (!commitOnBlur || (!changed() && address.trim() === "")) return finish(onCancel);
        finish(() => onCommit(prepare(withTyped()).value));
      }}
    >
      <div
        ref={panelRef}
        className="gridly-editor-panel gridly-file-editor"
        data-gridly-tabs=""
        style={FLOATING_STYLE}
        data-drag={over ? "" : undefined}
        onDragOver={(event) => {
          event.preventDefault();
          if (upload !== undefined) setOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          void add([...event.dataTransfer.files]);
        }}
        // Safari does not focus a clicked button, which would look like leaving.
        onMouseDown={(event) => {
          if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
        }}
      >
        {errors.map((error) => (
          <span key={error} role="alert" className="gridly-editor-error">
            {error}
          </span>
        ))}
        {upload === undefined ? null : (
          <div className="gridly-file-drop">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M12 16V5m0 0L7 10m5-5 5 5M5 19h14" />
            </svg>
            <span>
              {labels.cells.dropFiles}{" "}
              <label className="gridly-file-add">
                {labels.cells.addFiles}
                <input
                  type="file"
                  autoFocus
                  multiple={maxFiles !== 1}
                  accept={accept}
                  onChange={(event) => {
                    void add([...(event.target.files ?? [])]);
                    // So that the same file can be picked again.
                    event.target.value = "";
                  }}
                />
              </label>
            </span>
            {limits.length > 0 ? <small>{limits.join(" · ")}</small> : null}
          </div>
        )}
        <ul className="gridly-file-rows">
          {files.map((file, index) => (
            <li key={index}>
              <FileThumb name={nameOf(file)} url={file.url} type={file.type} />
              <span className="gridly-file-info">
                {safeFileUrl(file.url) ? (
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      if (isLinkGesture(event)) return;
                      event.preventDefault();
                      setShown(file);
                    }}
                  >
                    {nameOf(file)}
                  </a>
                ) : (
                  <span>{file.url}</span>
                )}
                {file.size === undefined ? null : <small>{sizeText(file.size)}</small>}
              </span>
              <button
                type="button"
                aria-label={labels.cells.removeFile(nameOf(file))}
                onClick={() => {
                  // The button goes away, and the keyboard would go with it.
                  panelRef.current
                    ?.querySelector<HTMLInputElement>(
                      ".gridly-file-add input, .gridly-file-actions input",
                    )
                    ?.focus();
                  change(latest.current.filter((_, at) => at !== index));
                  setErrors([]);
                }}
              >
                ×
              </button>
            </li>
          ))}
          {pending.map((file, index) => (
            <li key={`pending-${index}`} aria-hidden="true">
              <FileThumb name={file.name} />
              <span className="gridly-file-info">
                <span>{file.name}</span>
                <span className="gridly-file-progress" />
              </span>
            </li>
          ))}
        </ul>
        <div role="status" className="gridly-file-status">
          {uploading > 0 ? labels.cells.uploading(uploading) : null}
        </div>
        <div className="gridly-file-actions">
          {upload === undefined ? (
            <input
              type="url"
              autoFocus
              value={address}
              placeholder={labels.cells.fileAddress}
              aria-label={labels.cells.fileAddress}
              onChange={(event) => setAddress(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                if (address.trim() === "") save();
                else addAddress();
              }}
            />
          ) : null}
          <button type="button" className="gridly-file-done" disabled={uploading > 0} onClick={save}>
            {labels.cells.done}
          </button>
        </div>
        {shown === null ? null : (
          <FilePreview
            files={files.filter((file) => safeFileUrl(file.url))}
            start={files.filter((file) => safeFileUrl(file.url)).indexOf(shown)}
            onClose={() => setShown(null)}
          />
        )}
      </div>
    </div>
  );
}
