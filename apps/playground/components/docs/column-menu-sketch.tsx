import type { ReactNode } from "react";

// The icons of the real menu, on a 16 by 16 canvas.
const PATHS = {
  filter: "M2.5 3.5h11L9.5 8.5V13l-3-1.5v-3z",
  sortAsc: "M8 13V3.5M4.5 7 8 3.5 11.5 7",
  sortDesc: "M8 3v9.5M4.5 9 8 12.5 11.5 9",
  check: "M3.5 8.3 6.7 11.5 12.5 4.8",
  pin: "M4 2.5h8M5.5 2.5v6M10.5 2.5v6M3.5 8.5h9M8 8.5v5",
  pinLeft: "M2.8 3v10M13.5 8H6M9 5 6 8l3 3",
  pinRight: "M13.2 3v10M2.5 8H10M7 5l3 3-3 3",
  move: "M2 8h12M4.8 5.2 2 8l2.8 2.8M11.2 5.2 14 8l-2.8 2.8",
  moveLeft: "M13 8H3.5M7 4.5 3.5 8 7 11.5",
  moveRight: "M3 8h9.5M9 4.5 12.5 8 9 11.5",
  width: "M2.5 3v10M13.5 3v10M5 8h6M6.8 6l-2 2 2 2M9.2 6l2 2-2 2",
  minus: "M4 8h8",
  plus: "M4 8h8M8 4v8",
  search: "M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM10.3 10.3l3.2 3.2",
  eye: "M2 8c.7-1.8 2.7-4.2 6-4.2s5.3 2.4 6 4.2c-.7 1.8-2.7 4.2-6 4.2S2.7 9.8 2 8zM8 6.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z",
  eyeOff: "m2.5 2.5 11 11M6.3 4a7 7 0 0 1 1.7-.2c3.3 0 5.3 2.4 6 4.2a7.6 7.6 0 0 1-1.7 2.5M4.2 5.3A7.6 7.6 0 0 0 2 8c.7 1.8 2.7 4.2 6 4.2 1 0 1.9-.2 2.7-.6",
  columns: "M2.5 3h11v10h-11zM6.2 3v10M9.8 3v10",
  chevronLeft: "M10 3.5 5.5 8l4.5 4.5",
  chevronRight: "M6 3.5 10.5 8 6 12.5",
};

function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

function Item({
  pressed,
  disabled,
  children,
}: {
  pressed?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="gridly-column-menu-item" aria-pressed={pressed} aria-disabled={disabled}>
      {children}
    </span>
  );
}

/** One setting, with its controls at the right end. */
function Row({
  title,
  icon,
  children,
}: {
  title: string;
  icon: keyof typeof PATHS;
  children: ReactNode;
}) {
  return (
    <div className="gridly-column-menu-section">
      <Icon name={icon} />
      <span>{title}</span>
      <div className="gridly-column-menu-controls">{children}</div>
    </div>
  );
}

/** An empty input, drawn as its placeholder. */
function Field({ icon, text }: { icon: keyof typeof PATHS; text: string }) {
  return (
    <div className="gridly-column-menu-field">
      <Icon name={icon} />
      <span className="gridly-filter-input">{text}</span>
    </div>
  );
}

const Button = ({ icon }: { icon: keyof typeof PATHS }) => (
  <Item>
    <Icon name={icon} />
  </Item>
);

/** The conditions of a text column. */
const conditions = [
  "Contains",
  "Does not contain",
  "Equals",
  "Starts with",
  "Is empty",
  "Is not empty",
];

/** The menu of the Team column in a grid of Name, Team and Score, sorted by Team. */
function Settings() {
  return (
    <>
      <div className="gridly-column-menu-header">
        <strong>Team</strong>
        <span className="gridly-column-menu-title">Column 2 of 3</span>
      </div>
      <div className="gridly-column-filter">
        <div className="gridly-column-filter-condition">
          <Icon name="filter" />
          <select tabIndex={-1}>
            {conditions.map((condition) => (
              <option key={condition}>{condition}</option>
            ))}
          </select>
        </div>
        <div className="gridly-column-filter-values">
          <div className="gridly-column-menu-field">
            <span className="gridly-filter-input">Value…</span>
          </div>
        </div>
      </div>
      <div className="gridly-column-menu-group">
        <Item pressed>
          <Icon name="sortAsc" />
          Sort A to Z
          <Icon name="check" />
        </Item>
        <Item>
          <Icon name="sortDesc" />
          Sort Z to A
        </Item>
      </div>
      <div className="gridly-column-menu-group">
        <Row title="Pin" icon="pin">
          <Button icon="pinLeft" />
          <Button icon="pinRight" />
        </Row>
        <Row title="Move" icon="move">
          <Button icon="moveLeft" />
          <span className="gridly-column-menu-value">2 of 3</span>
          <Button icon="moveRight" />
        </Row>
        <Row title="Width" icon="width">
          <Button icon="minus" />
          <span className="gridly-column-menu-value">
            <span>160</span>
            <span>px</span>
          </span>
          <Button icon="plus" />
        </Row>
        <Item>
          <Icon name="width" />
          Fit to content
        </Item>
      </div>
      <div className="gridly-column-menu-group">
        <Item>
          <Icon name="eyeOff" />
          Hide column
        </Item>
        <Item>
          <Icon name="columns" />
          All columns <span className="gridly-column-menu-title">3 of 3</span>
          <Icon name="chevronRight" />
        </Item>
      </div>
    </>
  );
}

/** The list of columns, with Team hidden. */
function Columns() {
  return (
    <>
      <div className="gridly-column-menu-header">
        <Item>
          <Icon name="chevronLeft" />
          All columns
        </Item>
        <Item>Show all</Item>
      </div>
      <Field icon="search" text="Find a column…" />
      <div className="gridly-column-menu-columns">
        {["Name", "Team", "Score"].map((name) => (
          <span key={name} className="gridly-column-menu-check">
            <input type="checkbox" checked={name !== "Team"} readOnly tabIndex={-1} />
            {name}
            <Icon name={name === "Team" ? "eyeOff" : "eye"} />
          </span>
        ))}
      </div>
    </>
  );
}

/**
 * The column menu as a picture: the classes of the real one, so the theme styles
 * both, with nothing to focus or press. `column-menu-sketch.test.tsx` compares
 * its words with the real menu.
 */
export function ColumnMenuSketch({ view }: { view: "settings" | "columns" }) {
  return (
    // `demo-grid` gives it the tokens of the site's grids.
    <div aria-hidden="true" inert className="demo-grid column-menu-sketch">
      <div className="gridly-column-menu">{view === "settings" ? <Settings /> : <Columns />}</div>
    </div>
  );
}
