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
 * استيراد Excel موحّد (فرز + تشيك):
 * - input داخل label → نقرة المستخدم تفتح المستندات مباشرة (أفضل على سامسونج)
 * - accept بالامتدادات فقط على الجوال لمنع قائمة الكاميرا/الصور
 */
export function FileDropCard({
  label,
  hint,
  file,
  progress,
  onSelect,
  onClear,
}: FileDropCardProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [pickError, setPickError] = React.useState<string | null>(null);
  const accept = spreadsheetAcceptForDevice();
  const defaultHint =
    "يفتح مستندات الجهاز (التنزيلات، الملفات، Drive) — ملف .xlsx أو .xls أو .csv";

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const result = resultFromFileList(e.target.files);
    // السماح بإعادة اختيار نفس الملف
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

  function openNativePicker() {
    setPickError(null);
    const el = inputRef.current;
    if (!el) return;
    el.accept = accept;
    el.setAttribute("accept", accept);
    el.removeAttribute("capture");
    el.click();
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        onChange={handleInputChange}
      />

      {!file ? (
        <button
          type="button"
          onClick={openNativePicker}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 py-8 text-muted-foreground transition-colors hover:border-primary hover:bg-secondary/40"
          )}
        >
          <FileSpreadsheet className="h-7 w-7 text-primary" />
          <span className="text-sm font-bold">{label}</span>
          <span className="px-4 text-center text-[11px] leading-4">{hint ?? defaultHint}</span>
        </button>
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
          <button
            type="button"
            onClick={openNativePicker}
            className="flex min-w-0 flex-1 flex-col items-end gap-0.5 text-right"
          >
            <span className="w-full truncate text-sm font-bold">{file.name}</span>
            <span className="text-xs text-muted-foreground">اضغط لاختيار ملف Excel آخر</span>
          </button>
          <button
            type="button"
            onClick={openNativePicker}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background"
            aria-label="اختيار ملف"
          >
            <FileSpreadsheet className="h-5 w-5 text-primary" />
          </button>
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
