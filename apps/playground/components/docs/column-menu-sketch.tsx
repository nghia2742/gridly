import type { ReactNode } from "react";

// The icons of the real menu, on a 16 by 16 canvas.
const PATHS = {
  sortAsc: "M8 13V3.5M4.5 7 8 3.5 11.5 7",
  sortDesc: "M8 3v9.5M4.5 9 8 12.5 11.5 9",
  clear: "m4 4 8 8M12 4l-8 8",
  moveLeft: "M13 8H3.5M7 4.5 3.5 8 7 11.5",
  moveRight: "M3 8h9.5M9 4.5 12.5 8 9 11.5",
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

const Segments = ({ children }: { children: ReactNode }) => (
  <div className="gridly-column-menu-segments">{children}</div>
);

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="gridly-column-menu-section">
      <span className="gridly-column-menu-title">{title}</span>
      {children}
    </div>
  );
}

/** An input as text, with what it shows and what sits inside its right end. */
function Field({ text, unit, empty }: { text: string; unit?: string; empty?: boolean }) {
  return (
    <div className="gridly-column-menu-field">
      <span className="gridly-filter-input" data-empty={empty}>
        {text}
      </span>
      {unit ? <span>{unit}</span> : null}
    </div>
  );
}

/** The menu of the Team column in a grid of Name, Team and Score, sorted by Team. */
function Settings() {
  return (
    <>
      <Row title="Sort">
        <Segments>
          <Item pressed>
            <Icon name="sortAsc" />
            Asc
            <Icon name="clear" />
          </Item>
          <Item>
            <Icon name="sortDesc" />
            Desc
          </Item>
        </Segments>
      </Row>
      <Row title="Filter">
        <Field text="Contains…" empty />
      </Row>
      <Row title="Pin">
        <Segments>
          <Item>Left</Item>
          <Item pressed>None</Item>
          <Item>Right</Item>
        </Segments>
      </Row>
      <Row title="Move">
        <Segments>
          <Item>
            <Icon name="moveLeft" />
          </Item>
          <span className="gridly-column-menu-position">2 of 3</span>
          <Item>
            <Icon name="moveRight" />
          </Item>
        </Segments>
      </Row>
      <Row title="Width">
        <Field text="160" unit="px" />
        <Segments>
          <Item>Reset</Item>
        </Segments>
      </Row>
      <div className="gridly-column-menu-footer">
        <Item>Hide column</Item>
        <Item>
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
      <Field text="Find a column…" empty />
      <div className="gridly-column-menu-columns">
        {["Name", "Team", "Score"].map((name) => (
          <span key={name} className="gridly-column-menu-check">
            <input type="checkbox" checked={name !== "Team"} readOnly tabIndex={-1} />
            {name}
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
