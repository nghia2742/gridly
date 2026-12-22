import type { ReactNode } from "react";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/utils";

export interface ChecklistTask<Id extends string = string> {
  id: Id;
  title: string;
  hint: ReactNode;
  /** A control that helps with the task, shown under the hint. */
  action?: ReactNode;
}

/**
 * Tasks that tick as the reader does them, with a status line under them. It
 * only shows the state: the caller decides when a task is done. The first task
 * that is not done is marked as the current step.
 */
export function TaskChecklist<Id extends string>({
  tasks,
  done,
  status,
}: {
  tasks: ReadonlyArray<ChecklistTask<Id>>;
  done: ReadonlySet<Id>;
  status: ReactNode;
}) {
  const next = tasks.find((task) => !done.has(task.id))?.id;

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1">
        {tasks.map((task) => {
          const finished = done.has(task.id);
          return (
            <li
              key={task.id}
              aria-current={task.id === next ? "step" : undefined}
              className={cn(
                "flex gap-3 rounded-md px-3 py-2.5 transition-colors",
                task.id === next && "bg-primary/10",
              )}
            >
              <span
                data-done={finished || undefined}
                className="mt-0.5 grid size-5 shrink-0 place-items-center border-[1.5px] border-primary transition-colors data-done:bg-primary"
              >
                {finished ? <LineIcon name="active" className="text-primary-foreground" /> : null}
                <span className="sr-only">{finished ? "Done:" : "To do:"}</span>
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{task.title}</p>
                <p className="text-sm text-muted-foreground">{task.hint}</p>
                {task.action}
              </div>
            </li>
          );
        })}
      </ol>
      <p role="status" className="px-3 text-sm text-muted-foreground">
        {status}
      </p>
    </div>
  );
}
