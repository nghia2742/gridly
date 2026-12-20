"use client";

import { useState } from "react";
import { Grid, exportCsv, importCsv, type GridColumnDef } from "@gridly/react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type ImportReport = { ok: boolean; lines: string[] };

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
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  const [customTheme, setCustomTheme] = useState(false);

  const handleExport = () => {
    setCsvText(exportCsv(users, columns));
  };

  const handleImport = async (file: File | null) => {
    if (file === null) return;
    const text = await file.text();
    const result = importCsv(text, columns, { hasHeaderRow: true });
    if (result.ok) {
      setImportReport({
        ok: true,
        lines: [`Imported ${result.rows?.length ?? 0} rows (preview only)`],
      });
      return;
    }
    setImportReport({
      ok: false,
      lines: result.errors.map((error) =>
        error.row === null ? error.message : `Row ${error.row}: ${error.message}`,
      ),
    });
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">Gridly playground</h1>
      <section className="flex flex-col gap-2">
        <h2 className="font-heading text-lg font-medium">Theme customization</h2>
        <p className="text-sm text-muted-foreground">
          The default stylesheet is optional and driven by CSS variables; this button adds a
          consumer class that overrides theme tokens without Tailwind.
        </p>
        <Button
          type="button"
          variant={customTheme ? "default" : "outline"}
          aria-pressed={customTheme}
          onClick={() => setCustomTheme((active) => !active)}
        >
          {customTheme ? "Use default theme" : "Use custom theme"}
        </Button>
      </section>
      <Grid<User>
        data={users}
        columns={columns}
        getRowId={(row) => row.id}
        className={customTheme ? "playground-grid playground-grid--custom" : "playground-grid"}
      />
      <section className="flex flex-col gap-2">
        <h2 className="font-heading text-lg font-medium">CSV import/export</h2>
        <p className="text-sm text-muted-foreground">
          Export demo uses source data; pass a displayed snapshot to export the currently displayed
          rows.
        </p>
        <Button type="button" variant="outline" onClick={handleExport}>
          Export source data as CSV
        </Button>
        <input
          type="file"
          accept=".csv"
          aria-label="Import CSV file"
          onClick={(event) => {
            (event.target as HTMLInputElement).value = "";
          }}
          onChange={(event) => void handleImport(event.target.files?.item(0) ?? null)}
        />
        {csvText !== "" ? (
          <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-sm">{csvText}</pre>
        ) : null}
        {importReport ? (
          <Alert variant={importReport.ok ? "default" : "destructive"}>
            <AlertTitle>{importReport.ok ? "Import preview" : "Import failed"}</AlertTitle>
            <AlertDescription>
              <ul className="list-inside list-disc">
                {importReport.lines.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}
      </section>
    </main>
  );
}
