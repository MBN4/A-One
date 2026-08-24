"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { PageHeader, Card, CardBody, CardHeader, Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import type { ImportReport } from "@/components/admin/lib/types";

export default function ProductImportPage() {
  const qc = useQueryClient();
  const [file, setFile] = React.useState<File | null>(null);
  const [report, setReport] = React.useState<ImportReport | null>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const mutation = useMutation({
    mutationFn: (f: File) => adminApi.products.import(f),
    onSuccess: (r) => {
      setReport(r);
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      toast.success(`Imported ${r.imported}, updated ${r.updated}, ${r.failed.length} failed`);
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Import failed"),
  });

  function pick(f: File | null) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please choose a .csv file");
      return;
    }
    setFile(f);
    setReport(null);
  }

  return (
    <div>
      <PageHeader
        title="Import products"
        description="Bulk-create or update products from a CSV file"
        actions={
          <a href={adminApi.products.templateUrl} download>
            <Button variant="outline">Download template</Button>
          </a>
        }
      />

      <Card>
        <CardBody>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              pick(e.dataTransfer.files?.[0] ?? null);
            }}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-10 text-center",
              dragOver ? "border-neutral-500 bg-neutral-50" : "border-neutral-300"
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => pick(e.target.files?.[0] ?? null)}
            />
            <p className="text-sm text-neutral-600">
              {file ? file.name : "Drag & drop a CSV, or click to browse"}
            </p>
            <p className="mt-1 text-xs text-neutral-400">Max 10MB · 5,000 rows</p>
          </div>

          <div className="mt-4 flex gap-2">
            <Button disabled={!file} loading={mutation.isPending} onClick={() => file && mutation.mutate(file)}>
              Upload &amp; import
            </Button>
            {file && (
              <Button variant="ghost" onClick={() => setFile(null)} disabled={mutation.isPending}>
                Clear
              </Button>
            )}
          </div>
        </CardBody>
      </Card>

      {report && (
        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center gap-3">
              <h2 className="font-semibold">Import report</h2>
              {report.failed.length === 0 ? (
                <Badge tone="green">All rows processed</Badge>
              ) : (
                <Badge tone="amber">{report.failed.length} row(s) failed</Badge>
              )}
            </div>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="rounded-md bg-green-50 py-4">
                <p className="text-2xl font-semibold text-green-700">{report.imported}</p>
                <p className="text-xs text-green-700">Imported</p>
              </div>
              <div className="rounded-md bg-blue-50 py-4">
                <p className="text-2xl font-semibold text-blue-700">{report.updated}</p>
                <p className="text-xs text-blue-700">Updated</p>
              </div>
              <div className="rounded-md bg-red-50 py-4">
                <p className="text-2xl font-semibold text-red-700">{report.failed.length}</p>
                <p className="text-xs text-red-700">Failed</p>
              </div>
            </div>

            {report.failed.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-medium text-neutral-700">Failed rows</h3>
                <div className="overflow-hidden rounded-md border border-neutral-200">
                  <table className="w-full text-sm">
                    <thead className="bg-neutral-50 text-left text-xs uppercase text-neutral-500">
                      <tr>
                        <th className="w-20 px-4 py-2 font-medium">Row</th>
                        <th className="px-4 py-2 font-medium">Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.failed.map((f) => (
                        <tr key={f.row} className="border-t border-neutral-100">
                          <td className="px-4 py-2 font-mono">{f.row}</td>
                          <td className="px-4 py-2 text-red-700">{f.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-neutral-500">
                  Fix these rows in your CSV and re-upload — good rows were already saved.
                </p>
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
