import * as React from "react";
import { FileSpreadsheet, FolderOpen, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  isMobileFilePicker,
  isSamsungFilePicker,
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
 * استيراد Excel (فرز داتا/إحالة + تشيك).
 * على الجوال: زر «من المستندات» يفعّل input بـ MIME مستند فقط.
 * على سامسونج: نوجّه المستخدم لاختيار «ملفاتي» إن ظهرت قائمة النظام.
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
  const mobile = isMobileFilePicker();
  const samsung = isSamsungFilePicker();
  const accept = spreadsheetAcceptForDevice();
  const defaultHint = mobile
    ? samsung
      ? "اضغط «من المستندات»، ثم اختر «ملفاتي / My Files» أو Downloads — لا تختار الكاميرا أو المعرض"
      : "يفتح مستندات الجهاز (الملفات / التنزيلات / Drive) — ملف Excel أو CSV"
    : "اختر ملف .xlsx أو .xls أو .csv";

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const result = resultFromFileList(e.target.files);
    e.target.value = "";
    if (result.status === "rejected") {
      setPickError("هذا ملف غير مدعوم. من المستندات اختر Excel (.xlsx) أو CSV — وليس صورة من الكاميرا");
      return;
    }
    if (result.status === "picked") {
      setPickError(null);
      onSelect(result.file);
    }
  }

  function prepareInput(e: React.MouseEvent) {
    setPickError(null);
    const el = inputRef.current;
    if (!el) return;
    el.accept = accept;
    el.setAttribute("accept", accept);
    el.removeAttribute("capture");
    // تأكيد قبل الفتح على الجوال: بعض أجهزة سامسونج تعرض قائمة؛ المستخدم يعرف يختار الملفات
    if (mobile && samsung) {
      // لا preventDefault — نريد تفعيل label/input الأصلي
      void e;
    }
  }

  const fileInput = (
    <input
      id={inputId}
      ref={inputRef}
      type="file"
      accept={accept}
      onChange={handleInputChange}
      className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
      tabIndex={-1}
    />
  );

  return (
    <div className="flex flex-col gap-2">
      {fileInput}

      {!file ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 px-4 py-6 text-muted-foreground">
          <FileSpreadsheet className="h-7 w-7 text-primary" />
          <span className="text-sm font-bold text-foreground">{label}</span>
          <span className="text-center text-[11px] leading-4">{hint ?? defaultHint}</span>
          <label
            htmlFor={inputId}
            onClick={prepareInput}
            className={cn(
              "mt-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
            )}
          >
            <FolderOpen className="h-4 w-4" />
            من المستندات / الملفات
          </label>
          {samsung && (
            <p className="text-center text-[10px] font-bold leading-4 text-amber-800 dark:text-amber-200">
              إن ظهرت قائمة: اختر «ملفاتي» أو Documents — تجاهل الكاميرا والصور
            </p>
          )}
        </div>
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
          <div className="flex min-w-0 flex-1 flex-col items-end gap-0.5 text-right">
            <span className="w-full truncate text-sm font-bold">{file.name}</span>
            <label
              htmlFor={inputId}
              onClick={prepareInput}
              className="cursor-pointer text-xs font-bold text-primary"
            >
              استبدال من المستندات
            </label>
          </div>
          <label
            htmlFor={inputId}
            onClick={prepareInput}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-background"
            aria-label="اختيار ملف من المستندات"
          >
            <FolderOpen className="h-5 w-5 text-primary" />
          </label>
        </div>
      )}

      {pickError && (
        <p className="text-center text-[11px] text-amber-700 dark:text-amber-300">{pickError}</p>
      )}

      {progress !== null && (
        <div className="flex items-center gap-3">
          <span className="w-12 shrink-0 text-xs text-muted-foreground">
            {progress < 100 ? "يرفع..." : "تم"}
          </span>
          <Progress value={progress} className="flex-1" />
        </div>
      )}
    </div>
  );
}
