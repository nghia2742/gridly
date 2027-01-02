"use client";

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Grid, exportCsv, type GridColumnDef, type GridEditorKind } from "@niano/gridly";
import { readPaste } from "@/components/demos/read-paste";
import { CodeLines } from "@/components/docs/code-tokens";
import { DemoTabsView } from "@/components/docs/demo-tabs-view";
import { DocsSection, DocsTable, StackLabel } from "@/components/docs/docs-page";
import type { highlightLines } from "@/components/docs/highlight";
import { cn } from "@/lib/utils";
import styles from "./cell-types-explorer.module.css";

type Row = { id: string; name: string; value: unknown };

type Setting = { key: string; label: string; choices: Array<[name: string, value: unknown]> };

/** Every setting of each type, in a table under its switches. */
const ALL_SETTINGS: Record<GridEditorKind, Array<[string, string]>> = {
  text: [["maxLength", "Longest text allowed"], ["case", "\"upper\", \"lower\" or \"capitalize\""]],
  longtext: [["maxLength", "Longest text allowed"]],
  link: [["display", "\"domain\" shows only the site's name"]],
  email: [["domains", "The only domains allowed"]],
  phone: [
    ["country", "Country of numbers without a country code, such as \"VN\""],
    ["format", "\"national\", \"international\" or a pattern such as \"#### ### ###\""],
    ["store", "What the row holds: \"national\" or \"international\""],
  ],
  number: [
    ["format", "Currency, percent or decimal"],
    ["min, max", "Range allowed"],
    ["unit", "Text after the number"],
    ["display", "\"bar\" draws a bar behind it"],
  ],
  duration: [["format", "\"h:mm\" or \"h:mm:ss\""], ["unit", "What a number alone means"]],
  rating: [["max", "Highest rating, 5 by default"], ["icon", "\"star\", \"heart\" or \"flag\""], ["color", "Any CSS color"]],
  date: [
    ["dateOrder", "\"dmy\" or \"mdy\" for a pasted 01/02/2026"],
    ["min, max", "Range allowed"],
    ["dateStyle", "\"short\" or \"long\""],
  ],
  datetime: [
    ["dateOrder", "\"dmy\" or \"mdy\" for a pasted 01/02/2026"],
    ["min, max", "Range allowed"],
    ["dateStyle", "\"short\" or \"long\""],
    ["hour12", "12 or 24 hour clock"],
  ],
  time: [["hour12", "12 or 24 hour clock"], ["step", "Minutes between allowed times"], ["min, max", "Range allowed"]],
  checkbox: [["display", "\"switch\""], ["text", "Words shown and read instead of a box"]],
  select: [["options", "The choices, each with a value, label and color"], ["searchable", "A list with a search field"], ["allowNew", "Keep a typed value that is not an option"]],
  multiselect: [["options", "The choices, each with a value, label and color"], ["allowNew", "Keep a typed value that is not an option"]],
  person: [["people", "Who can be picked: id, name, email, avatar"], ["multiple", "Several people per cell"], ["display", "\"both\", \"avatar\" or \"name\""]],
  file: [["upload", "Sends a file and returns its address"], ["accept", "As on a file input"], ["maxFiles", "Files per cell"], ["maxSize", "Bytes per file"], ["display", "\"thumbnail\" shows pictures"]],
};

interface Type {
  header: string;
  /** The values of the three rows of the demo. */
  values: unknown[];
  /** Settings every column of the demo has, and how the code sample names them. */
  fixed?: Record<string, unknown>;
  shows?: string[];
  start?: Record<string, unknown>;
  settings: Setting[];
  paste: string[];
}

const picture = (color: string) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><rect width='40' height='40' fill='${color}'/></svg>`,
  );

const NAMES = ["Maya Chen", "Luis Ortiz", "Aiko Tanaka"];
const people = [
  { id: "u1", name: "Maya Chen", email: "maya@acme.com", avatar: picture("#6a9fd8") },
  { id: "u2", name: "Luis Ortiz", email: "luis@acme.com" },
  { id: "u3", name: "Aiko Tanaka", email: "aiko@acme.com" },
];
const statuses = [
  { value: "todo", label: "To do", color: "#6b7280" },
  { value: "doing", label: "In progress", color: "#2563eb" },
  { value: "done", label: "Done", color: "#16a34a" },
];
const upload = async (file: File) => ({ url: URL.createObjectURL(file) });

const setting = (key: string, label: string, choices: Setting["choices"]): Setting => ({
  key,
  label,
  choices,
});
const onOff = (key: string, label: string) =>
  setting(key, label, [
    ["Off", undefined],
    ["On", true],
  ]);
const dateStyle = setting("dateStyle", "Style", [
  ["Medium", undefined],
  ["Short", "short"],
  ["Long", "long"],
]);

const TYPES: Record<GridEditorKind, Type> = {
  text: {
    header: "Code",
    values: ["ab-01", "cd-02", "ef-03"],
    settings: [
      setting("case", "Letter case", [
        ["As typed", undefined],
        ["UPPER", "upper"],
        ["Capitalized", "capitalize"],
      ]),
      setting("maxLength", "Max length", [
        ["None", undefined],
        ["5", 5],
      ]),
    ],
    paste: ["  ab-07  ", "a very long code"],
  },
  longtext: {
    header: "Notes",
    values: ["Call on Monday.\nAsk about the invoice.", "Prefers email.", ""],
    settings: [
      setting("maxLength", "Max length", [
        ["None", undefined],
        ["20", 20],
      ]),
    ],
    paste: ["Line one\nLine two"],
  },
  link: {
    header: "Website",
    values: ["https://www.example.com/team/maya", "github.com", ""],
    settings: [
      setting("display", "Show", [
        ["Address", undefined],
        ["Domain", "domain"],
      ]),
    ],
    paste: ["example.com/docs", "not a link"],
  },
  email: {
    header: "Email",
    values: ["maya@acme.com", "luis@gmail.com", "aiko@acme.com"],
    settings: [
      setting("domains", "Allowed domains", [
        ["Any", undefined],
        ["acme.com", ["acme.com"]],
      ]),
    ],
    paste: ["maya@acme.com", "maya@gmail.com", "maya at acme"],
  },
  phone: {
    header: "Phone",
    values: ["4155550132", "2125550198", "+442079460958"],
    start: { country: "US" },
    settings: [
      setting("country", "Country", [
        ["US", "US"],
        ["VN", "VN"],
        ["None", undefined],
      ]),
      setting("format", "Format", [
        ["National", undefined],
        ["International", "international"],
        ["Dotted", "###.###.####"],
      ]),
    ],
    paste: ["(415) 555-0132", "+1 415 555 0132", "415.555.0132", "555-01"],
  },
  number: {
    header: "Progress",
    values: [35, 80, 12],
    settings: [
      setting("display", "Show", [
        ["Number", undefined],
        ["Bar", "bar"],
      ]),
      setting("format", "Format", [
        ["Plain", undefined],
        ["Currency", { style: "currency", currency: "USD" }],
        ["Percent", { style: "percent" }],
      ]),
      setting("unit", "Unit", [
        ["None", undefined],
        ["kg", "kg"],
        ["%", "%"],
      ]),
      setting("max", "Maximum", [
        ["None", undefined],
        ["100", 100],
      ]),
    ],
    paste: ["42", "120", "forty"],
  },
  duration: {
    header: "Time spent",
    values: [5400, 2700, 28800],
    settings: [
      setting("format", "Format", [
        ["h:mm", undefined],
        ["h:mm:ss", "h:mm:ss"],
      ]),
      setting("unit", "A bare number is", [
        ["Minutes", undefined],
        ["Hours", "hours"],
      ]),
    ],
    paste: ["1:30", "1h30", "90m", "2"],
  },
  rating: {
    header: "Rating",
    values: [4, 2, 5],
    settings: [
      setting("max", "Out of", [
        ["5", undefined],
        ["10", 10],
      ]),
      setting("icon", "Icon", [
        ["Star", undefined],
        ["Heart", "heart"],
        ["Flag", "flag"],
      ]),
      setting("color", "Color", [
        ["Amber", undefined],
        ["Red", "#dc2626"],
      ]),
    ],
    paste: ["4", "4/5", "★★★★", "6"],
  },
  date: {
    header: "Start date",
    values: ["2026-01-02", "2026-03-15", "2026-11-30"],
    settings: [
      dateStyle,
      setting("dateOrder", "01/02 means", [
        ["Ask", undefined],
        ["Month first", "mdy"],
        ["Day first", "dmy"],
      ]),
    ],
    paste: ["Mar 14, 2026", "14/03/2026", "01/02/2026"],
  },
  datetime: {
    header: "Meeting",
    values: ["2026-01-02T08:30", "2026-03-15T14:00", "2026-11-30T17:45"],
    settings: [
      dateStyle,
      setting("hour12", "Clock", [
        ["12 hour", undefined],
        ["24 hour", false],
      ]),
    ],
    paste: ["2026-03-14 9:00", "Mar 14, 2026 9:00 PM"],
  },
  time: {
    header: "Starts at",
    values: ["08:30", "13:00", "17:45"],
    settings: [
      setting("hour12", "Clock", [
        ["12 hour", undefined],
        ["24 hour", false],
      ]),
      setting("step", "Step", [
        ["Any minute", undefined],
        ["15 min", 15],
      ]),
    ],
    paste: ["8:30", "8h30", "8:30 PM", "25:00"],
  },
  checkbox: {
    header: "Active",
    values: [true, false, true],
    settings: [
      setting("display", "Style", [
        ["Box", undefined],
        ["Switch", "switch"],
      ]),
      setting("text", "Words", [
        ["None", undefined],
        ["Yes / No", { checked: "Yes", unchecked: "No" }],
      ]),
    ],
    paste: ["yes", "0", "maybe"],
  },
  select: {
    header: "Status",
    values: ["todo", "doing", "done"],
    fixed: { options: statuses },
    shows: ["options: statuses"],
    settings: [onOff("searchable", "Search"), onOff("allowNew", "Allow new values")],
    paste: ["done", "In Progress", "Blocked"],
  },
  multiselect: {
    header: "Tags",
    values: [["todo"], ["doing", "done"], []],
    fixed: { options: statuses },
    shows: ["options: statuses"],
    settings: [onOff("allowNew", "Allow new values")],
    paste: ["To do, Done", "Done, Blocked"],
  },
  person: {
    header: "Owner",
    values: ["u1", "u2", "u3"],
    fixed: { people },
    shows: ["people: team"],
    settings: [
      setting("display", "Show", [
        ["Avatar and name", undefined],
        ["Avatar", "avatar"],
        ["Name", "name"],
      ]),
      onOff("multiple", "Several people"),
    ],
    paste: ["Maya Chen", "luis@acme.com", "Sam"],
  },
  file: {
    header: "Attachment",
    values: [
      [
        { name: "logo.svg", url: "/corner-cells.svg" },
        { name: "brief.pdf", url: "/demo/brief.pdf" },
      ],
      [],
      [{ name: "cover.svg", url: "/page-cells.svg" }],
    ],
    fixed: { upload },
    shows: ["upload: uploadFile"],
    settings: [
      setting("display", "Show", [
        ["Name", undefined],
        ["Thumbnail", "thumbnail"],
      ]),
      setting("maxFiles", "Files per cell", [
        ["Any", undefined],
        ["One", 1],
      ]),
    ],
    paste: ["https://example.com/brief.pdf", "brief.pdf"],
  },
};

const tag = (color: string, text: string) => (
  <span className="gridly-tag" style={{ "--gridly-tag-tint": color } as CSSProperties}>
    {text}
  </span>
);

/** How each type looks at rest, in the picker. */
const SAMPLES: Record<GridEditorKind, ReactNode> = {
  text: "Maya Chen",
  longtext: "Call Monday…",
  link: <u>example.com</u>,
  email: <u>m@acme.com</u>,
  phone: "(415) 555-0132",
  number: (
    <span className={styles.bar}>
      <i />
    </span>
  ),
  duration: "1:30",
  rating: (
    <span className={styles.stars}>
      ★★★★<s>★</s>
    </span>
  ),
  date: "Mar 14, 2026",
  datetime: "Mar 14, 9:00 AM",
  time: "8:30 AM",
  checkbox: <span className="gridly-checkbox" data-checked="true" />,
  select: tag("#16a34a", "Done"),
  multiselect: (
    <>
      {tag("#2563eb", "Design")} {tag("#6b7280", "Web")}
    </>
  ),
  person: (
    <span className="gridly-person">
      <span className="gridly-avatar">MC</span>Maya
    </span>
  ),
  file: <u>contract.pdf</u>,
};

const GROUPS: Array<[string, GridEditorKind[]]> = [
  ["Text", ["text", "longtext", "link", "email", "phone"]],
  ["Numbers", ["number", "duration", "rating"]],
  ["Dates and times", ["date", "datetime", "time"]],
  ["Choices", ["checkbox", "select", "multiselect", "person"]],
  ["Files", ["file"]],
];

function literal(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(literal).join(", ")}]`;
  if (typeof value === "object" && value !== null) {
    const entries = Object.entries(value).map(([key, entry]) => `${key}: ${literal(entry)}`);
    return `{ ${entries.join(", ")} }`;
  }
  return JSON.stringify(value);
}

/** The highlighter is large, so it is loaded once the page is there. */
function useHighlight() {
  const [highlight, setHighlight] = useState<typeof highlightLines | null>(null);
  useEffect(() => {
    let gone = false;
    import("@/components/docs/highlight").then(
      (module) => {
        if (!gone) setHighlight(() => module.highlightLines);
      },
      () => {},
    );
    return () => {
      gone = true;
    };
  }, []);
  return highlight;
}

const oneLine = (text: string) => text.replaceAll("\n", "⏎");

/** What a value looks like in the row: files by their names, which is what differs. */
const stored = (value: unknown) =>
  JSON.stringify(
    Array.isArray(value)
      ? value.map((entry) => (entry as { name?: string }).name ?? entry)
      : value,
  );

const getRowId = (row: Row) => row.id;

function Chosen({ type }: { type: GridEditorKind }) {
  const { header, values, fixed, shows = [], start = {}, settings, paste } = TYPES[type];
  const [chosen, setChosen] = useState<Record<string, unknown>>(start);
  const highlight = useHighlight();
  const many = type === "person" && chosen.multiple === true;
  const percent = (chosen.format as { style?: string } | undefined)?.style === "percent";

  const set = Object.entries(chosen).filter(([, value]) => value !== undefined);
  const extra = { ...fixed, ...Object.fromEntries(set) };
  const column = {
    id: "value",
    header,
    width: 280,
    editable: true,
    editor: Object.keys(extra).length > 0 ? { type, ...extra } : type,
  } as GridColumnDef<Row>;
  const columns: GridColumnDef<Row>[] = [{ id: "name", header: "Name", width: 160 }, column];
  const rows = useMemo(
    () =>
      values.map((value, index) => ({
        id: String(index),
        name: NAMES[index]!,
        // A percent holds 0.35 for 35%.
        value: many ? [value] : percent ? (value as number) / 100 : value,
      })),
    [values, many, percent],
  );

  const parts = [...shows, ...set.map(([key, value]) => `${key}: ${literal(value)}`)];
  const editor =
    parts.length > 0
      ? `{\n    type: "${type}",\n${parts.map((part) => `    ${part},\n`).join("")}  }`
      : `"${type}"`;
  const code = `const column = {\n  id: "value",\n  header: "${header}",\n  editable: true,\n  editor: ${editor},\n};`;
  const title = `${type}.tsx`;
  const lines = highlight?.(code, title);

  const reads = paste.map((text) => {
    const result = readPaste(column, text);
    return result.ok
      ? {
          text,
          value: stored(result.value),
          copy: exportCsv([{ id: "", name: "", value: result.value }], [column], {
            includeHeader: false,
          }),
        }
      : { text, error: result.message };
  });

  return (
    <>
      <DocsSection title="Settings" anchors={["columns"]}>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {settings.map(({ key, label, choices }) => (
            <fieldset key={key} className={styles.setting}>
              <legend>{label}</legend>
              <div className={styles.segments}>
                {choices.map(([name, value]) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={JSON.stringify(chosen[key]) === JSON.stringify(value)}
                    onClick={() => setChosen({ ...chosen, [key]: value })}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <DemoTabsView
          label={`The ${type} type`}
          files={[{ title, code, body: lines ? <CodeLines lines={lines} /> : code }]}
        >
          <div className="min-w-0">
            <Grid<Row>
              key={`${many}-${percent}`}
              data={rows}
              columns={columns}
              getRowId={getRowId}
              onSubmit={() => {}}
              aria-label={`A ${type} column`}
              className="demo-grid"
              height={178}
            />
          </div>
        </DemoTabsView>
        <DocsTable head={["Setting", "What it does"]} rows={ALL_SETTINGS[type].map(([key, meaning]) => [<code key={key}>{key}</code>, meaning])} />
      </DocsSection>

      <DocsSection title="What a paste reads" anchors={["pasted-dates-and-amounts"]}>
        <p>
          Text copied from a spreadsheet, read with the settings above. What cannot be read stays in
          the cell as an error.
        </p>
        <div className="table-scroll table-stack">
          <table aria-label="What a paste reads">
            <thead>
              <tr>
                <th className="sm:w-1/3">Pasted text</th>
                <th className="sm:w-1/3">Your row gets</th>
                <th className="sm:w-1/3">Copies as</th>
              </tr>
            </thead>
            <tbody>
              {reads.map((read) => (
                <tr key={read.text}>
                  <td>
                    <code className="whitespace-pre-wrap">{oneLine(read.text)}</code>
                  </td>
                  {read.error !== undefined ? (
                    <td colSpan={2} className="text-(--gridly-color-error)">
                      {read.error}
                    </td>
                  ) : (
                    <>
                      <td>
                        <StackLabel>Your row gets</StackLabel>
                        <code className="break-all">{read.value}</code>
                      </td>
                      <td className="break-all">
                        <StackLabel>Copies as</StackLabel>
                        {oneLine(read.copy)}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocsSection>
    </>
  );
}

/** Every built-in type: pick one, change its settings, paste into it. */
export function CellTypesExplorer() {
  const [type, setType] = useState<GridEditorKind>("phone");
  return (
    <>
      <div id="try-it" className={cn(styles.picker, "mt-6")} role="group" aria-label="Cell type">
        {GROUPS.map(([group, names]) => (
          <div className={styles.group} key={group}>
            <div className={styles.groupName}>{group}</div>
            <div className={styles.cells}>
              {names.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === type}
                  onClick={() => setType(name)}
                >
                  <span className={styles.sample} aria-hidden="true">
                    {SAMPLES[name]}
                  </span>
                  <span className={styles.name}>{name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Chosen key={type} type={type} />
    </>
  );
}
