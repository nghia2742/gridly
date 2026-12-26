/*
 * The frame of a feature page: title and lead (`DocsPage`), the live demo, "How to use it",
 * topic sections, "Options" and "Good to know". `frame.test.tsx` checks it on every such page.
 */
import type { ReactNode } from "react";
import { Details } from "@/components/docs/details";
import { DocsSection } from "@/components/docs/docs-page";

/** The demo at the top of a page, with one line on what to try. It has no heading. */
export function TopDemo({ hint, children }: { hint?: ReactNode; children: ReactNode }) {
  return (
    <div id="try-it" className="mt-6 flex min-w-0 flex-col gap-2">
      {hint ? <p className="docs-caption text-muted-foreground">{hint}</p> : null}
      {children}
    </div>
  );
}

/** The smallest steps that make the feature work: three at most. */
export function HowToUse({ steps }: { steps: Array<{ text: ReactNode; code?: ReactNode }> }) {
  return (
    <DocsSection title="How to use it">
      {/* The wrapper keeps the list out of reach of the docs' styles for prose lists. */}
      <div>
        <ol className="flex flex-col gap-3">
          {steps.map(({ text, code }, index) => (
            <li key={index} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2">
              <span
                aria-hidden="true"
                className="flex size-6 items-center justify-center rounded-full bg-secondary text-sm font-semibold"
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <p>{text}</p>
                {code}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </DocsSection>
  );
}

/** Each prop or field, what it does and what it is when left out. */
export function Options({
  rows,
  head = "Prop",
}: {
  rows: ReadonlyArray<readonly [name: ReactNode, does: ReactNode, fallback: ReactNode]>;
  head?: string;
}) {
  return (
    <DocsSection title="Options">
      <div className="table-scroll table-stack">
        <table>
          <thead>
            <tr>
              <th className="sm:w-1/3">{head}</th>
              <th>What it does</th>
              <th className="sm:w-1/5">Default</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, does, fallback], index) => (
              <tr key={index}>
                <td>{typeof name === "string" ? <code>{name}</code> : name}</td>
                <td>{does}</td>
                <td>
                  <span aria-hidden="true" className="text-muted-foreground sm:hidden">
                    Default:{" "}
                  </span>
                  {fallback}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DocsSection>
  );
}

export interface GoodToKnowItem {
  question: string;
  answer: ReactNode;
  /** Anchor, for links to a section that used to be on its own. */
  id?: string;
}

/** The rare cases, each closed under its question. */
export function GoodToKnow({ items }: { items: GoodToKnowItem[] }) {
  return (
    <DocsSection title="Good to know">
      {items.map(({ question, answer, id }) => (
        <Details key={question} summary={question} {...(id ? { id } : {})}>
          {answer}
        </Details>
      ))}
    </DocsSection>
  );
}
