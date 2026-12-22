"use client";

import { useState, type ClipboardEvent, type KeyboardEvent, type SyntheticEvent } from "react";
import type { GridForm } from "@niano/gridly";
import { FormDemo, type Product } from "@/components/demos/form-demo";
import { Keys } from "@/components/docs/docs-page";
import { shortcutOf } from "@/components/docs/gestures";
import { TaskChecklist, type ChecklistTask } from "@/components/docs/task-checklist";
import { Button } from "@/components/ui/button";

/** Three stock values, two of them invalid. */
const SAMPLE_BLOCK = ["abc", "-5", "20"].join("\n");

type Task = "paste" | "fix" | "save";

const TASKS: ChecklistTask<Task>[] = [
  {
    id: "paste",
    title: "Paste a block with errors",
    hint: (
      <>
        Copy the sample, then press <Keys>Ctrl/Cmd + V</Keys>
      </>
    ),
  },
  {
    id: "fix",
    title: "Fix the errors",
    hint: (
      <>
        Choose each one in the list, then press <Keys>F2</Keys>
      </>
    ),
  },
  { id: "save", title: "Save", hint: "One call with every changed row" },
];

/** What the reader did last: only that may tick a task. */
type Gesture = "paste-block" | "edit" | "other";

const inGrid = (event: SyntheticEvent) =>
  (event.target as Element).closest(".gridly-grid") !== null;

function Checklist({
  form,
  gesture,
  saves,
  discards,
}: {
  form: GridForm<Product>;
  gesture: Gesture;
  saves: number;
  discards: number;
}) {
  const errorKeys = form.errors.map((error) => `${error.rowId}:${error.columnId}`).join("|");
  const [seen, setSeen] = useState({ data: form.data, errorKeys, saves, discards });
  const [done, setDone] = useState<ReadonlySet<Task>>(new Set());
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");

  // Worked out while rendering, from what changed since the last render.
  if (
    seen.data !== form.data ||
    seen.errorKeys !== errorKeys ||
    seen.saves !== saves ||
    seen.discards !== discards
  ) {
    setSeen({ data: form.data, errorKeys, saves, discards });
    const next = new Set(done);
    if (seen.discards !== discards) {
      next.clear();
      setCopied("no");
    } else if (seen.data !== form.data && gesture !== "other") {
      const before = seen.errorKeys.split("|").filter(Boolean);
      const after = errorKeys.split("|").filter(Boolean);
      if (gesture === "paste-block" && after.some((key) => !before.includes(key))) {
        next.add("paste");
      } else if (done.has("paste") && before.length > 0 && after.length === 0) {
        next.add("fix");
      }
    }
    if (seen.saves !== saves && done.has("fix")) next.add("save");
    setDone(next);
  }

  const copySample = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_BLOCK);
    } catch {
      setCopied("failed");
      return;
    }
    setCopied("yes");
    // Ready to paste: the first stock cell takes the focus.
    form.goToCell({ rowId: "r1", columnId: "stock" });
  };

  const waitingForPaste = !done.has("paste");

  return (
    <TaskChecklist
      tasks={TASKS.map((task) =>
        task.id === "paste"
          ? {
              ...task,
              action: (
                <Button
                  type="button"
                  variant="secondary"
                  className="mt-2"
                  onClick={() => void copySample()}
                >
                  Copy a block with errors
                </Button>
              ),
            }
          : task,
      )}
      done={done}
      status={
        done.size === TASKS.length
          ? "All three done."
          : waitingForPaste && copied === "failed"
            ? "The browser did not allow copying. Type abc and -5 in two spreadsheet cells and copy them."
            : waitingForPaste && copied === "yes"
              ? "Copied. Now paste into a Stock cell."
              : `${done.size} of ${TASKS.length} done.`
      }
    />
  );
}

/** The finished table of the walkthrough, with three tasks to try on it. */
export function BulkEditTour() {
  const [gesture, setGesture] = useState<Gesture>("other");
  const [saves, setSaves] = useState(0);
  const [discards, setDiscards] = useState(0);

  const handleKey = (event: KeyboardEvent) => {
    if (!inGrid(event)) return;
    const shortcut = shortcutOf(event);
    // Undo, redo and cut change cells, but are not one of the tasks.
    setGesture(shortcut === null || shortcut === "copy" ? "edit" : "other");
  };

  const handlePaste = (event: ClipboardEvent) => {
    const text = event.clipboardData.getData("text/plain").trimEnd();
    setGesture(/[\t\n]/.test(text) ? "paste-block" : "edit");
  };

  return (
    <div
      onKeyDownCapture={handleKey}
      onPointerDownCapture={(event) => {
        if (inGrid(event)) setGesture("edit");
      }}
      onPasteCapture={handlePaste}
      // Buttons outside the grid, such as Undo, do not count as the reader's edit.
      onClickCapture={(event) => {
        if (!inGrid(event)) setGesture("other");
      }}
    >
      <FormDemo
        errorList
        submit
        asyncSku
        undoRedo
        onSaved={() => setSaves((count) => count + 1)}
        onDiscard={() => setDiscards((count) => count + 1)}
        aside={(form) => (
          <Checklist form={form} gesture={gesture} saves={saves} discards={discards} />
        )}
      />
    </div>
  );
}
