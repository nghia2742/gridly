"use client";

import { useState } from "react";
import { exportCsv, importCsv, type CsvImportResult, type GridColumnDef } from "@gridly/react";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";

type CsvRow = {
  id: string;
  name: string;
  role: string;
  score: number;
};

const csvRows: CsvRow[] = [
  { id: "c1", name: "Maya Chen", role: "Design systems", score: 92 },
  { id: "c2", name: "Jon Bell", role: "Platform", score: 78 },
  { id: "c3", name: "Priya Shah", role: "Data", score: 88 },
  { id: "c4", name: "Luca Rossi", role: "Platform", score: 64 },
];

const csvColumns: GridColumnDef<CsvRow>[] = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "role", accessorKey: "role", header: "Role" },
  { id: "score", accessorKey: "score", header: "Score" },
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
    setImportReport(importCsv(text, csvColumns, { hasHeaderRow: true }));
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

      {csvText !== "" ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Exported CSV</p>
          <pre className="overflow-x-auto rounded-lg bg-foreground p-4 text-[13px] leading-relaxed text-background">
            {csvText}
          </pre>
        </div>
      ) : null}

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
            <p className="mt-1 text-muted-foreground">
              Rows stay as strings keyed by column field; conversion is left to the consumer.
            </p>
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
