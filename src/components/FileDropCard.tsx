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
 * استيراد Excel (فرز داتا/إحالة + تشيك):
 *
 * على سامسونج/أندرويد: input فوق الزر داخل <label> بحيث لمسة المستخدم
 * تفعّل منتقي المستندات مباشرة (MIME Excel/CSV) — بدون click() برمجي
 * وبدون accept امتدادات وحده الذي يفتح الكاميرا/الصور.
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
    "يفتح مستندات الجهاز مباشرة (الملفات، التنزيلات، Drive) — .xlsx / .xls / .csv";

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const result = resultFromFileList(e.target.files);
    e.target.value = "";
    if (result.status === "rejected") {
      setPickError("هذا ليس ملف Excel. اختر ملفًا من المستندات ينتهي بـ .xlsx أو .xls أو .csv");
      return;
    }
    if (result.status === "picked") {
      setPickError(null);
      onSelect(result.file);
    }
  }

  function prepareInput() {
    setPickError(null);
    const el = inputRef.current;
    if (!el) return;
    el.accept = accept;
    el.setAttribute("accept", accept);
    el.removeAttribute("capture");
  }

  return (
    <div>
      {!file ? (
        <label
          htmlFor={inputId}
          onClick={prepareInput}
          className={cn(
            "relative flex w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/40 py-8 text-muted-foreground transition-colors hover:border-primary hover:bg-secondary/40"
          )}
        >
          {/*
            input يغطي كامل منطقة اللمس — أندرويد يفتح Intent المستندات
            من اللمسة الأصلية وليس من button.click() البرمجي.
          */}
          <input
            id={inputId}
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleInputChange}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            // لا تستخدم capture أبدًا هنا — يفرض الكاميرا
          />
          <FileSpreadsheet className="pointer-events-none relative z-0 h-7 w-7 text-primary" />
          <span className="pointer-events-none relative z-0 text-sm font-bold">{label}</span>
          <span className="pointer-events-none relative z-0 px-4 text-center text-[11px] leading-4">
            {hint ?? defaultHint}
          </span>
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
            onClick={prepareInput}
            className="relative flex min-w-0 flex-1 cursor-pointer flex-col items-end gap-0.5 text-right"
          >
            <input
              id={inputId}
              ref={inputRef}
              type="file"
              accept={accept}
              onChange={handleInputChange}
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            />
            <span className="pointer-events-none w-full truncate text-sm font-bold">{file.name}</span>
            <span className="pointer-events-none text-xs text-muted-foreground">
              اضغط لاختيار ملف Excel آخر من المستندات
            </span>
          </label>
          <label
            htmlFor={inputId}
            onClick={prepareInput}
            className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-background"
            aria-label="اختيار ملف من المستندات"
          >
            <FileSpreadsheet className="pointer-events-none h-5 w-5 text-primary" />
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
