import { describe, it, expect } from "vitest";
import { exportCsv, importCsv, csvParsers } from "./csv.js";
import type { GridColumnDef } from "../components/types.js";

type User = { id: string; name: string; age: number };

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "age", accessorKey: "age", header: "Age" },
];

const users: User[] = [
  { id: "u1", name: "Alpha", age: 30 },
  { id: "u2", name: "Beta", age: 41 },
];

describe("exportCsv", () => {
  it("exports rows with a header row by default", () => {
    const csv = exportCsv(users, columns);
    expect(csv.split("\n")[0]).toBe("Name,Age");
    expect(csv.split("\n").length).toBe(3);
  });

  it("falls back to column ids for the header when header text is absent", () => {
    const csv = exportCsv(users, [{ id: "name" }, { id: "age" }]);
    expect(csv.split("\n")[0]).toBe("name,age");
  });

  it("falls back to column ids for empty-string headers", () => {
    const csv = exportCsv(users, [
      { id: "name", header: "" },
      { id: "age", header: "" },
    ]);
    expect(csv.split("\n")[0]).toBe("name,age");
  });

  it("stringifies cells: null empty, numbers plain, objects JSON", () => {
    const csv = exportCsv(
      [{ id: "u1", name: null, age: 30, tags: { a: 1 } } as unknown as User],
      [
        { id: "name", accessorKey: "name" },
        { id: "age", accessorKey: "age" },
        { id: "tags", accessorKey: "tags" },
      ],
    );
    const lines = csv.split("\n");
    expect(lines[1]).toBe(',30,"{""a"":1}"');
  });

  it("quotes fields containing commas through the core dialect", () => {
    const csv = exportCsv([{ id: "u1", name: "Alpha, Beta", age: 30 } as unknown as User], columns);
    expect(csv.split("\n")[1]).toBe('"Alpha, Beta",30');
  });

  it("omits the header row when includeHeader false", () => {
    const csv = exportCsv(users, columns, { includeHeader: false });
    expect(csv.startsWith("Alpha,30")).toBe(true);
    expect(csv.split("\n").length).toBe(2);
  });

  it("leaves out hidden columns, unless asked to include them", () => {
    const columnVisibility = { age: false };
    expect(exportCsv(users, columns, { columnVisibility })).toBe("Name\nAlpha\nBeta");
    expect(exportCsv(users, columns, { columnVisibility, includeHiddenColumns: true })).toBe(
      "Name,Age\nAlpha,30\nBeta,41",
    );
    expect(exportCsv(users, columns, { columnVisibility: { name: true } })).toBe(
      "Name,Age\nAlpha,30\nBeta,41",
    );
  });

  it("preserves row order and accesses fields through accessorKey fallback", () => {
    const csv = exportCsv(users, [{ id: "name" }, { id: "age" }]);
    const lines = csv.split("\n");
    expect(lines[1]).toBe("Alpha,30");
    expect(lines[2]).toBe("Beta,41");
  });
});

describe("importCsv", () => {
  it("maps cells positionally to columns in declaration order", () => {
    const result = importCsv("Alpha,30\nBeta,41", columns);
    expect(result.ok).toBe(true);
    expect(result.rows).toEqual([
      { name: "Alpha", age: "30" },
      { name: "Beta", age: "41" },
    ]);
    expect(result.header).toBeNull();
  });

  it("resolves fields through accessorKey falling back to column id", () => {
    const result = importCsv("x,y", [{ id: "name", accessorKey: "nm" }, { id: "age" }]);
    expect(result.rows).toEqual([{ nm: "x", age: "y" }]);
  });

  it("consumes and validates the header row when hasHeaderRow", () => {
    const result = importCsv("Name,Age\nAlpha,30", columns, { hasHeaderRow: true });
    expect(result.ok).toBe(true);
    expect(result.header).toEqual(["Name", "Age"]);
    expect(result.rows).toEqual([{ name: "Alpha", age: "30" }]);
  });

  it("rejects a header row with the wrong field count with an actionable error", () => {
    const result = importCsv("Name,Age,Extra\nAlpha,30", columns, { hasHeaderRow: true });
    expect(result.ok).toBe(false);
    expect(result.rows).toBeNull();
    expect(result.errors[0]?.row).toBe(1);
    expect(result.errors[0]?.message).toContain("3");
    expect(result.errors[0]?.message).toContain("2");
  });

  it("rejects ragged data rows with row-indexed errors (header line counted)", () => {
    const result = importCsv("Name,Age\nAlpha\nBeta,41,extra", columns, { hasHeaderRow: true });
    expect(result.ok).toBe(false);
    expect(result.rows).toBeNull();
    expect(result.errors.map((error) => error.row)).toEqual([2, 3]);
    expect(result.errors[0]?.message).toContain("expected 2");
  });

  it("rejects ragged data rows without header using document line numbers", () => {
    const result = importCsv("Alpha,30\nBeta", columns);
    expect(result.ok).toBe(false);
    expect(result.errors[0]?.row).toBe(2);
    expect(result.errors[0]?.message).toContain("found 1");
  });

  it("collects every malformed row instead of failing fast", () => {
    const result = importCsv("a\nb\nc", columns);
    expect(result.errors.length).toBe(3);
    expect(result.errors.map((error) => error.row)).toEqual([1, 2, 3]);
  });

  it("accepts an empty document as zero rows", () => {
    const result = importCsv("", columns);
    expect(result.ok).toBe(true);
    expect(result.rows).toEqual([]);
  });

  it("accepts a header-only document as zero data rows", () => {
    const result = importCsv("Name,Age", columns, { hasHeaderRow: true });
    expect(result.ok).toBe(true);
    expect(result.rows).toEqual([]);
    expect(result.header).toEqual(["Name", "Age"]);
  });

  it("rejects an empty document when a header row is required", () => {
    const result = importCsv("", columns, { hasHeaderRow: true });
    expect(result.ok).toBe(false);
    expect(result.errors[0]?.row).toBeNull();
    expect(result.errors[0]?.message).toContain("empty");
  });

  it("keeps quoted commas inside one cell", () => {
    const result = importCsv('"Alpha, Beta",30', columns);
    expect(result.ok).toBe(true);
    expect(result.rows).toEqual([{ name: "Alpha, Beta", age: "30" }]);
  });

  it("stores __proto__-style fields as own data properties", () => {
    const result = importCsv("x", [{ id: "__proto__" }]);
    expect(result.ok).toBe(true);
    const record = result.rows?.[0];
    expect(record).toBeDefined();
    expect(Object.prototype.hasOwnProperty.call(record, "__proto__")).toBe(true);
    expect((record as Record<string, string>)["__proto__"]).toBe("x");
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("csv round-trips through the grid helpers", () => {
  it("importCsv(exportCsv(rows)) maps back the same cells", () => {
    const csv = exportCsv(users, columns);
    const result = importCsv(csv, columns, { hasHeaderRow: true });
    expect(result.ok).toBe(true);
    expect(result.rows).toEqual([
      { name: "Alpha", age: "30" },
      { name: "Beta", age: "41" },
    ]);
  });

  it("quoted special characters survive export then import", () => {
    const rows = [{ id: "u1", name: 'He said "hi", ok', age: 30 } as unknown as User];
    const csv = exportCsv(rows, columns);
    const result = importCsv(csv, columns, { hasHeaderRow: true });
    expect(result.ok).toBe(true);
    expect(result.rows).toEqual([{ name: 'He said "hi", ok', age: "30" }]);
  });
});

describe("importCsv typed conversion", () => {
  const typed: GridColumnDef[] = [
    { id: "name", accessorKey: "name", header: "Name" },
    { id: "age", accessorKey: "age", header: "Age", editor: "number" },
  ];

  it("keeps text columns as strings", () => {
    const result = importCsv("1,2", [{ id: "a" }, { id: "b" }]);
    expect(result.rows).toEqual([{ a: "1", b: "2" }]);
  });

  it("converts number-editor columns by default, like paste", () => {
    const result = importCsv("Ada, 36 \nBob,4.5", typed);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { name: "Ada", age: 36 },
      { name: "Bob", age: 4.5 },
    ]);
  });

  it("keeps raw text and reports row and column for text that is not a number", () => {
    const result = importCsv("Name,Age\nAda,abc\nBob,\nCy,7", typed, { hasHeaderRow: true });
    expect(result.ok).toBe(true);
    expect(result.rows).toEqual([
      { name: "Ada", age: "abc" },
      { name: "Bob", age: "" },
      { name: "Cy", age: 7 },
    ]);
    expect(result.errors).toEqual([
      { row: 2, column: "age", message: "Row 2, column Age: Invalid number" },
      { row: 3, column: "age", message: "Row 3, column Age: Invalid number" },
    ]);
  });

  it("does not report a value the column validator rejects (the form does)", () => {
    const columns: GridColumnDef[] = [
      { id: "age", editor: "number", validate: (v) => ((v as number) < 0 ? "Too small" : null) },
    ];
    const result = importCsv("-1", columns);
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([{ age: -1 }]);
  });

  it("uses a parser over the default and keys values by accessorKey", () => {
    const columns: GridColumnDef[] = [
      { id: "when", accessorKey: "joined", editor: "number" },
      { id: "ok", accessorKey: "active" },
    ];
    const result = importCsv("2024-05-01,TRUE", columns, {
      parsers: { when: csvParsers.isoDate, ok: csvParsers.boolean },
    });
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([{ joined: new Date("2024-05-01"), active: true }]);
  });

  it("reports a throwing parser and keeps the text", () => {
    const columns: GridColumnDef[] = [{ id: "ok" }, { id: "when" }];
    const result = importCsv("yes,2024-13-45\ntrue,2024-05-01", columns, {
      parsers: { ok: csvParsers.boolean, when: csvParsers.isoDate },
    });
    expect(result.ok).toBe(true);
    expect(result.rows?.[0]).toEqual({ ok: "yes", when: "2024-13-45" });
    expect(result.errors.map((e) => [e.row, e.column, e.message])).toEqual([
      [1, "ok", "Row 1, column ok: Invalid boolean"],
      [1, "when", "Row 1, column when: Invalid ISO date"],
    ]);
  });

  it("reports a parser that throws a non-Error", () => {
    const result = importCsv("x", [{ id: "a" }], {
      parsers: {
        a: () => {
          throw "boom";
        },
      },
    });
    expect(result.errors[0]?.message).toBe("Row 1, column a: Invalid value");
    expect(result.rows).toEqual([{ a: "x" }]);
  });

  it("passes blank text to parsers and keeps null/undefined results", () => {
    const result = importCsv(",", [{ id: "a" }, { id: "b" }], {
      parsers: {
        a: (t) => (t === "" ? null : t),
        b: (t) => (t === "" ? undefined : t),
        zzz: () => 1,
      },
    });
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([{ a: null, b: undefined }]);
  });

  it("ignores inherited parser names", () => {
    const result = importCsv("x", [{ id: "toString" }], { parsers: {} });
    expect(result.rows).toEqual([{ toString: "x" }]);
  });

  it("still rejects ragged rows without converting", () => {
    const result = importCsv("a\nAda,1", typed);
    expect(result.ok).toBe(false);
    expect(result.rows).toBeNull();
  });
});

describe("csvParsers", () => {
  it("number accepts finite numbers only", () => {
    expect(csvParsers.number(" 1.5 ")).toBe(1.5);
    for (const bad of ["", " ", "x", "Infinity"]) expect(() => csvParsers.number(bad)).toThrow();
  });

  it("isoDate requires an ISO shape", () => {
    expect(csvParsers.isoDate("2024-05-01T10:30:00Z").toISOString()).toBe(
      "2024-05-01T10:30:00.000Z",
    );
    for (const bad of [
      "",
      "May 1 2024",
      "2024-02-31x",
      "2024-13-01",
      "2024-02-31",
      "2024-02-30T10:00:00Z",
      "2024-05-01T10:00",
    ]) {
      expect(() => csvParsers.isoDate(bad)).toThrow();
    }
  });
});

describe("typed round trip", () => {
  it("exports Date as ISO text and boolean as true/false, and imports them back", () => {
    const rows = [{ when: new Date("2024-05-01T10:30:00Z"), ok: false, n: 3 }];
    const columns: GridColumnDef[] = [{ id: "when" }, { id: "ok" }, { id: "n", editor: "number" }];
    const csv = exportCsv(rows, columns, { includeHeader: false });
    expect(csv).toBe("2024-05-01T10:30:00.000Z,false,3");
    const back = importCsv(csv, columns, {
      parsers: { when: csvParsers.isoDate, ok: csvParsers.boolean },
    });
    expect(back.errors).toEqual([]);
    expect(back.rows).toEqual(rows);
  });

  it("exports an invalid Date as empty", () => {
    expect(exportCsv([{ d: new Date("x") }], [{ id: "d" }], { includeHeader: false })).toBe("");
  });
});
