"use client";

import { useState } from "react";
import { Grid, exportCsv, importCsv, type GridColumnDef } from "@gridly/react";

type User = {
  id: string;
  name: string;
  age: number;
};

const users: User[] = [
  { id: "u1", name: "Alpha", age: 30 },
  { id: "u2", name: "Beta", age: 41 },
  { id: "u3", name: "Gamma", age: 25 },
];

const columns: GridColumnDef[] = [
  { id: "name", accessorKey: "name", header: "Name", editable: true },
  { id: "age", accessorKey: "age", header: "Age", editable: true },
];

export default function Home() {
  const [csvText, setCsvText] = useState("");
  const [importReport, setImportReport] = useState<string[]>([]);
  const [customTheme, setCustomTheme] = useState(false);

  const handleExport = () => {
    setCsvText(exportCsv(users, columns));
  };

  const handleImport = async (file: File | null) => {
    if (file === null) return;
    const text = await file.text();
    const result = importCsv(text, columns, { hasHeaderRow: true });
    if (result.ok) {
      setImportReport([`Imported ${result.rows?.length ?? 0} rows (preview only)`]);
      return;
    }
    setImportReport(
      result.errors.map((error) =>
        error.row === null ? error.message : `Row ${error.row}: ${error.message}`,
      ),
    );
  };

  return (
    <main>
      <h1>Gridly playground</h1>
      <section>
        <h2>Theme customization</h2>
        <p>
          The default stylesheet is optional and driven by CSS variables; this button adds a
          consumer class that overrides theme tokens without Tailwind.
        </p>
        <button
          type="button"
          aria-pressed={customTheme}
          onClick={() => setCustomTheme((active) => !active)}
        >
          {customTheme ? "Use default theme" : "Use custom theme"}
        </button>
      </section>
      <Grid<User>
        data={users}
        columns={columns}
        getRowId={(row) => row.id}
        className={customTheme ? "playground-grid playground-grid--custom" : "playground-grid"}
      />
      <section>
        <h2>CSV import/export</h2>
        <p>
          Export demo uses source data; pass a displayed snapshot to export the currently displayed
          rows.
        </p>
        <button type="button" onClick={handleExport}>
          Export source data as CSV
        </button>
        <input
          type="file"
          accept=".csv"
          aria-label="Import CSV file"
          onClick={(event) => {
            (event.target as HTMLInputElement).value = "";
          }}
          onChange={(event) => void handleImport(event.target.files?.item(0) ?? null)}
        />
        {csvText !== "" ? <pre>{csvText}</pre> : null}
        {importReport.length > 0 ? (
          <ul>
            {importReport.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
        ) : null}
      </section>
    </main>
  );
}
