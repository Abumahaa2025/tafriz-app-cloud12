import * as React from "react";
import { FileSpreadsheet, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  resultFromFileList,
  spreadsheetAcceptForDevice,
} from "@/lib/pick-spreadsheet";

interface FileDropCardProps {
  label: string;
  hint?: string;
  file: File | { name: string } | null;
  progress: number | null;
  accept?: string;
  onSelect: (file: File) => void;
  onClear: () => void;
}

/**
 * استيراد Excel موحّد (فرز داتا/إحالة + تشيك):
 * الخانة كاملة قابلة للضغط — كما السابق — وتفتح مستندات Excel مباشرة.
 */
export function FileDropCard({
  label,
  hint,
  file,
  progress,
  onSelect,
  onClear,
}: FileDropCardProps) {
  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [pickError, setPickError] = React.useState<string | null>(null);
  const accept = spreadsheetAcceptForDevice();
  const defaultHint =
    "اضغط هنا لفتح مستندات الجهاز (التنزيلات، الملفات، Drive) — ملف .xlsx أو .xls أو .csv";

  function syncAccept() {
    const el = inputRef.current;
    if (!el) return;
    el.accept = accept;
    el.setAttribute("accept", accept);
    el.removeAttribute("capture");
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const result = resultFromFileList(e.target.files);
    e.target.value = "";
    if (result.status === "rejected") {
      setPickError("هذا ليس ملف Excel. اختر ملفًا ينتهي بـ .xlsx أو .xls أو .csv");
      return;
    }
    if (result.status === "picked") {
      setPickError(null);
      onSelect(result.file);
    }
  }

  return (
    <div>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
        tabIndex={-1}
      />

      {!file ? (
        <label
          htmlFor={inputId}
          onClick={syncAccept}
          className={cn(
            "flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 py-8 text-muted-foreground transition-colors hover:border-primary hover:bg-secondary/40"
          )}
        >
          <FileSpreadsheet className="h-7 w-7 text-primary" />
          <span className="text-sm font-bold text-foreground">{label}</span>
          <span className="px-4 text-center text-[11px] leading-4">{hint ?? defaultHint}</span>
        </label>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-secondary/40 px-4 py-3">
          <button
            type="button"
            onClick={onClear}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-destructive"
            aria-label="إزالة الملف"
          >
            <X className="h-4 w-4" />
          </button>
          <label
            htmlFor={inputId}
            onClick={syncAccept}
            className="flex min-w-0 flex-1 cursor-pointer flex-col items-end gap-0.5 text-right"
          >
            <span className="w-full truncate text-sm font-bold">{file.name}</span>
            <span className="text-xs text-muted-foreground">اضغط لاختيار ملف Excel آخر</span>
          </label>
          <label
            htmlFor={inputId}
            onClick={syncAccept}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-background"
            aria-label="اختيار ملف"
          >
            <FileSpreadsheet className="h-5 w-5 text-primary" />
          </label>
        </div>
      )}

      {pickError && (
        <p className="mt-1 text-center text-[11px] text-amber-700 dark:text-amber-300">{pickError}</p>
      )}

      {progress !== null && (
        <div className="mt-2 flex items-center gap-3">
          <span className="w-12 shrink-0 text-xs text-muted-foreground">
            {progress < 100 ? "يرفع..." : "تم"}
          </span>
          <Progress value={progress} className="flex-1" />
        </div>
      )}
    </div>
  );
}
