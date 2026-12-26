import type { Metadata } from "next";
import Link from "next/link";
import { DemoTabs } from "@/components/docs/demo-tabs";
import { DocsPage, DocsSection, DocsTable } from "@/components/docs/docs-page";
import { GoodToKnow, HowToUse, Options, TopDemo } from "@/components/docs/frame";
import { FindDemo } from "@/components/demos/find-demo";
import { findCode } from "@/components/demos/demo-code";
import { Keys } from "@/components/keys";

export const metadata: Metadata = {
  title: "Find and replace",
  description:
    "Search the grid with Ctrl/Cmd + F, move through the matches and replace them.",
};

export default function FindDocsPage() {
  return (
    <DocsPage title="Find and replace" lead="Search the whole grid with a key, and replace what you find.">
      <TopDemo
        hint={
          <>
            Click a cell, press <Keys>Ctrl/Cmd + F</Keys> and search for <code>open</code>.
          </>
        }
      >
        <DemoTabs label="Find and replace" title="orders.tsx" code={findCode}>
          <FindDemo />
        </DemoTabs>
      </TopDemo>

      <HowToUse
        steps={[
          {
            text: (
              <>
                Nothing to set up. With the focus in the grid, press <Keys>Ctrl/Cmd + F</Keys>.
              </>
            ),
          },
          {
            text: (
              <>
                Make columns <code>editable</code> to get Replace.
              </>
            ),
          },
        ]}
      />

      <DocsSection title="Move through matches">
        <p>Matches are marked in the rows and columns that are shown.</p>
        <DocsTable
          head={["Key", "Does"]}
          rows={[
            [<Keys key="k">Enter</Keys>, "Next match."],
            [<Keys key="k">Shift + Enter</Keys>, "Previous match."],
            [<Keys key="k">Escape</Keys>, "Closes the bar."],
          ]}
        />
      </DocsSection>

      <DocsSection title="Replace">
        <p>
          Replace all is one undo step. A new text that does not fit the column stays in the cell as
          an error.
        </p>
      </DocsSection>

      <Options
        rows={[["find", "The find bar. Set false to leave the keys to the browser.", "On"]]}
      />

      <GoodToKnow
        items={[
          {
            question: "What text is searched?",
            answer: (
              <>
                What the cell shows and what a copy would give: both <code>1,200</code> and{" "}
                <code>1200.5</code> find $1,200.50. Select labels count. With a custom{" "}
                <code>cell</code> only the stored value is searched. Checkboxes are left out. Match
                case and whole cell narrow it.
              </>
            ),
          },
          {
            question: "What does Replace change?",
            answer:
              "The text a copy would give, so a match only in the shown text is not replaced. In a multi-select each choice is replaced on its own. Locked cells and rows a filter hides are not changed.",
          },
          {
            question: "Can a button of mine open the bar?",
            answer: "Not yet.",
          },
          {
            question: "Does it search rows from a server?",
            answer: (
              <>
                Only the loaded ones, and the grid says so. <Link href="/docs/server-data">Server data</Link>
              </>
            ),
          },
        ]}
      />
    </DocsPage>
  );
}
