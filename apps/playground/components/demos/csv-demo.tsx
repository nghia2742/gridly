"use client";

import { useState } from "react";
import {
  csvParsers,
  exportCsv,
  importCsv,
  type CsvImportResult,
  type GridColumnDef,
} from "@niano/gridly";
import { LiveCodeBlock } from "@/components/docs/live-code-block";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";

type CsvRow = {
  id: string;
  name: string;
  role: string;
  score: number;
  active: boolean;
};

const csvRows: CsvRow[] = [
  { id: "c1", name: "Maya Chen", role: "Design systems", score: 92, active: true },
  { id: "c2", name: "Jon Bell", role: "Platform", score: 78, active: false },
  { id: "c3", name: "Priya Shah", role: "Data", score: 88, active: true },
  { id: "c4", name: "Luca Rossi", role: "Platform", score: 64, active: false },
];

const csvColumns: GridColumnDef<CsvRow>[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "role", accessorKey: "role", header: "Role" },
  { id: "score", accessorKey: "score", header: "Score", editor: "number" },
  { id: "active", accessorKey: "active", header: "Active" },
];

export function CsvDemo() {
  const [csvText, setCsvText] = useState("");
  const [importReport, setImportReport] = useState<CsvImportResult | null>(null);

  const handleExport = () => {
    setCsvText(exportCsv(csvRows, csvColumns));
  };

  const handleImport = async (file: File | null) => {
    if (file === null) return;
    const text = await file.text();
    setImportReport(
      importCsv(text, csvColumns, {
        hasHeaderRow: true,
        parsers: { active: csvParsers.boolean },
      }),
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={handleExport}>
          <LineIcon name="download" />
          Export source rows as CSV
        </Button>
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-secondary px-4 sm:h-10 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/75 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
          <LineIcon name="upload" />
          <span>Import a CSV file</span>
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Import CSV file"
            className="sr-only"
            onClick={(event) => {
              (event.target as HTMLInputElement).value = "";
            }}
            onChange={(event) => void handleImport(event.target.files?.item(0) ?? null)}
          />
        </label>
      </div>

      {csvText !== "" ? <LiveCodeBlock title="export.csv" code={csvText} /> : null}

      {importReport !== null ? (
        <div
          role={importReport.ok ? "status" : "alert"}
          className={
            importReport.ok
              ? "rounded-lg bg-secondary p-4 text-sm"
              : "rounded-lg bg-destructive/10 p-4 text-sm text-destructive"
          }
        >
          <p className="font-medium">
            {importReport.ok
              ? `Import preview: ${importReport.rows?.length ?? 0} rows`
              : "Import failed — no rows were applied"}
          </p>
          {importReport.ok ? (
            <div className="mt-2">
              <p className="text-muted-foreground">
                Score is converted to a number and Active to a boolean. Cells that cannot be
                converted keep their text and are listed below.
              </p>
              {importReport.unmatched.length > 0 ? (
                <p className="mt-2">Not imported: {importReport.unmatched.join(", ")}</p>
              ) : null}
              {importReport.missing.length > 0 ? (
                <p className="mt-2">Not in the file: {importReport.missing.join(", ")}</p>
              ) : null}
              <ul className="mt-2 list-inside list-disc text-destructive">
                {importReport.errors.map((error) => (
                  <li key={`${error.row ?? "document"}-${error.column ?? ""}`}>{error.message}</li>
                ))}
              </ul>
              <LiveCodeBlock title="rows.json" code={JSON.stringify(importReport.rows, null, 2)} />
            </div>
          ) : (
            <ul className="mt-2 list-inside list-disc">
              {importReport.errors.map((error) => (
                <li key={`${error.row ?? "document"}-${error.message}`}>
                  {error.row === null ? error.message : `Row ${error.row}: ${error.message}`}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
