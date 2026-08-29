import { useRef, useState } from 'react';
import { CheckCircle2Icon, DownloadIcon, UploadIcon, XCircleIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { downloadJson, readJsonFile } from '@/lib/jsonFile';

interface RowResult {
  index: number;
  label: string;
  ok: boolean;
  message?: string;
}

interface JsonImportExportProps {
  /** e.g. "accounts" — used in filenames, labels, and toasts. */
  entityLabelPlural: string;
  /** Sample rows written to the downloaded template file. */
  template: unknown[];
  /**
   * Called once per row, in order. Return a short label identifying the row
   * (e.g. the name/description) on success; throw an Error with a readable
   * message on failure. Rows are imported sequentially so partial failures
   * are easy to attribute to a specific row and don't overwhelm the API.
   */
  importRow: (row: unknown, index: number) => Promise<string>;
}

/**
 * "Download template" + "Import JSON" controls, reused across every list
 * page. Import validation/business logic itself lives in each entity's
 * existing create mutation (via `importRow`) — this component only handles
 * the file I/O and per-row result reporting, so there is no duplicated
 * validation between the manual form and bulk import.
 */
export function JsonImportExport({
  entityLabelPlural,
  template,
  importRow,
}: JsonImportExportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [results, setResults] = useState<RowResult[] | null>(null);

  function handleDownloadTemplate() {
    downloadJson(`${entityLabelPlural}-template.json`, template);
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  async function handleFileSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow re-selecting the same file next time
    if (!file) return;

    setIsImporting(true);
    try {
      const parsed = await readJsonFile(file);
      if (!Array.isArray(parsed)) {
        toast.error('Expected a JSON array of rows — see the downloaded template for the shape.');
        return;
      }
      if (parsed.length === 0) {
        toast.error('The file has no rows to import.');
        return;
      }

      const rowResults: RowResult[] = [];
      for (let index = 0; index < parsed.length; index += 1) {
        try {
          const label = await importRow(parsed[index], index);
          rowResults.push({ index, label, ok: true });
        } catch (error) {
          rowResults.push({
            index,
            label: `Row ${index + 1}`,
            ok: false,
            message: error instanceof Error ? error.message : 'Import failed',
          });
        }
      }

      setResults(rowResults);
      const succeeded = rowResults.filter((r) => r.ok).length;
      const failed = rowResults.length - succeeded;
      if (failed === 0) {
        toast.success(`Imported ${succeeded} ${entityLabelPlural}`);
      } else {
        toast.warning(
          `Imported ${succeeded} of ${rowResults.length} ${entityLabelPlural} — ${failed} failed`,
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Import failed');
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={handleDownloadTemplate}
        title={`Download a ${entityLabelPlural} JSON template`}
      >
        <DownloadIcon />
        Template
      </Button>
      <Button variant="outline" onClick={handleImportClick} disabled={isImporting}>
        <UploadIcon />
        {isImporting ? 'Importing…' : 'Import JSON'}
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleFileSelected}
      />

      <Dialog open={!!results} onOpenChange={(open) => !open && setResults(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import results</DialogTitle>
            <DialogDescription>
              {results?.filter((r) => r.ok).length ?? 0} of {results?.length ?? 0} rows imported
              successfully.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 space-y-1.5 overflow-y-auto">
            {results?.map((result) => (
              <div key={result.index} className="flex items-start gap-2 text-sm">
                {result.ok ? (
                  <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-positive" />
                ) : (
                  <XCircleIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
                )}
                <div>
                  <span className="font-medium">
                    Row {result.index + 1}: {result.label}
                  </span>
                  {result.message && (
                    <p className="text-xs text-muted-foreground">{result.message}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setResults(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
