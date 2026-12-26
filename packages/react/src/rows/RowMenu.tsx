import type { ReactNode } from "react";
import { Icon } from "../columns/icons.js";
import { useLabels } from "../labels.js";
import { Menu, type MenuEntry } from "../toolbar/Menu.js";
import type { GridToolbarButton } from "../toolbar/types.js";

/** The shortcut with `key` as this device writes it. Only call it in the browser. */
export function keyHint(key: string): string {
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? `⌘ ${key}` : `Ctrl ${key}`;
}

export interface RowMenuProps {
  /** Where the menu opens, in viewport coordinates. */
  at: { x: number; y: number };
  /** Given on a cell that shows an address. */
  onOpenLink: (() => void) | undefined;
  cells: {
    onCopy: () => void;
    onCopyHeaders: () => void;
    /** Absent in a read-only grid; `disabled` when no selected cell can change. */
    edit?: {
      disabled: boolean;
      onCut: () => void;
      onPaste: () => void;
      onClear: () => void;
    };
  };
  /** `value` is what the cell shows; null to clear the column's filter. */
  filter: { value: string | null; onSelect: () => void } | undefined;
  /** Absent when no rows can be added. */
  insert:
    | {
        /** Number of rows the actions are for. */
        count: number;
        /** Number of rows an insert adds. */
        insertCount: number;
        /** New rows have no other place than the end, as with rows from a server. */
        addsAtEnd: boolean;
        onInsert: (side: "above" | "below") => void;
        onDuplicate: () => void;
      }
    | undefined;
  remove: { count: number; onSelect: () => void } | undefined;
  /** Items of the consumer. */
  extra: readonly GridToolbarButton[];
  /** `returnFocus` is false when the user moved on to something else. */
  onClose: (returnFocus: boolean) => void;
}

/** The menu a right-click on a cell opens: the clipboard, the filter and the row actions. */
export function RowMenu({
  at,
  onOpenLink,
  cells: { onCopy, onCopyHeaders, edit },
  filter,
  insert,
  remove,
  extra,
  onClose,
}: RowMenuProps): ReactNode {
  const { rows: labels, filter: filterLabels, server: serverLabels } = useLabels();
  const copy: MenuEntry = {
    id: "copy",
    label: labels.copy,
    icon: <Icon name="copy" />,
    hint: keyHint("C"),
    onSelect: onCopy,
  };
  const quick: MenuEntry[] = edit
    ? [
        {
          id: "cut",
          label: labels.cut,
          icon: <Icon name="cut" />,
          hint: keyHint("X"),
          disabled: edit.disabled,
          onSelect: edit.onCut,
        },
        copy,
        {
          id: "paste",
          label: labels.paste,
          icon: <Icon name="paste" />,
          hint: keyHint("V"),
          disabled: edit.disabled,
          onSelect: edit.onPaste,
        },
      ]
    : [];
  const cellGroup: MenuEntry[] = [
    ...(onOpenLink
      ? [
          {
            id: "openLink",
            label: labels.openLink,
            icon: <Icon name="external" />,
            onSelect: onOpenLink,
          },
        ]
      : []),
    ...(edit ? [] : [copy]),
    {
      id: "copyHeaders",
      label: labels.copyHeaders,
      icon: <Icon name="copyHeaders" />,
      onSelect: onCopyHeaders,
    },
    ...(edit
      ? [
          {
            id: "clear",
            label: labels.clear,
            icon: <Icon name="clearCells" />,
            hint: "Del",
            disabled: edit.disabled,
            onSelect: edit.onClear,
          },
        ]
      : []),
    ...(filter
      ? [
          {
            id: "filter",
            label: filter.value === null ? filterLabels.clear : labels.filterBy(filter.value),
            icon: <Icon name="filter" />,
            onSelect: filter.onSelect,
          },
        ]
      : []),
  ];
  const insertEntry = (side: "above" | "below", label: string): MenuEntry => ({
    id: side,
    label,
    icon: <Icon name={side === "above" ? "insertAbove" : "insertBelow"} />,
    onSelect: () => insert?.onInsert(side),
  });
  const rowGroup: MenuEntry[] = insert
    ? [
        ...(insert.addsAtEnd
          ? [insertEntry("below", serverLabels.addAtEnd(insert.insertCount))]
          : [
              insertEntry("above", labels.insertAbove(insert.insertCount)),
              insertEntry("below", labels.insertBelow(insert.insertCount)),
            ]),
        {
          id: "duplicate",
          label: labels.duplicate(insert.count),
          icon: <Icon name="duplicate" />,
          onSelect: insert.onDuplicate,
        },
      ]
    : [];
  return (
    <Menu
      at={at}
      label={labels.menu}
      className="gridly-row-menu"
      quick={quick}
      groups={[
        cellGroup,
        rowGroup,
        extra.map((item) => ({ ...item, id: `own:${item.id}`, disabled: item.disabled === true })),
        remove
          ? [
              {
                id: "delete",
                label: labels.delete(remove.count),
                icon: <Icon name="trash" />,
                danger: true,
                onSelect: remove.onSelect,
              },
            ]
          : [],
      ]}
      onClose={onClose}
    />
  );
}
