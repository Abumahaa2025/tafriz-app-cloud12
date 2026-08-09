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
 * استيراد Excel (فرز داتا/إحالة + تشيك).
 *
 * هواوي غالبًا يفتح الملفات مباشرة.
 * جالاكسي/One UI كثيرًا يعرض قائمة فيها كاميرا — هذا سلوك سامسونج وليس بسبب
 * ترويسات الأمان. نعرض شرحًا قبل الفتح ونستخدم MIME مستند واحد على سامسونج.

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
  const [showGalaxyGuide, setShowGalaxyGuide] = React.useState(false);
  const mobile = isMobileFilePicker();
  const samsung = isSamsungFilePicker();
  const accept = spreadsheetAcceptForDevice();
  const defaultHint = mobile
    ? samsung
      ? "على جالاكسي قد تظهر قائمة النظام. اختر «ملفاتي» فقط — لا الكاميرا ولا المعرض"
      : "يفتح مستندات الجهاز (الملفات / التنزيلات / Drive) — ملف Excel أو CSV"
    : "اختر ملف .xlsx أو .xls أو .csv";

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
    setShowGalaxyGuide(false);
    if (result.status === "rejected") {
      setPickError("هذا ملف غير مدعوم. من المستندات اختر Excel (.xlsx) — وليس صورة من الكاميرا");
      setPickError("هذا ليس ملف Excel. اختر ملفًا ينتهي بـ .xlsx أو .xls أو .csv");
      return;
    }
    if (result.status === "picked") {
      setPickError(null);
      onSelect(result.file);
    }
  }

  function onPickClick(e: React.MouseEvent) {
    setPickError(null);
    syncAccept();
    if (samsung) {
      // امنع فتح القائمة فورًا — أولًا الشرح، ثم label يفتح المستندات
      e.preventDefault();
      setShowGalaxyGuide(true);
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

      {showGalaxyGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-background p-4 text-right shadow-xl">
            <p className="text-sm font-black text-foreground">جالاكسي: اختر الملفات لا الكاميرا</p>
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              على أجهزة سامسونج يظهر النظام قائمة فيها كاميرا وصور وملفات — هذا من نظام
              الجوال وليس من إعدادات أمان التطبيق. اضغط الزر بالأسفل ثم اختر{" "}
              <strong>ملفاتي / My Files / Downloads</strong> فقط.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <label
                htmlFor={inputId}
                onClick={() => {
                  syncAccept();
                  setShowGalaxyGuide(false);
                }}
                className={cn(
                  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground"
                )}
              >
                <FolderOpen className="h-4 w-4" />
                فتح المستندات الآن
              </label>
              <button
                type="button"
                className="rounded-xl px-4 py-2 text-sm font-bold text-muted-foreground"
                onClick={() => setShowGalaxyGuide(false)}
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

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
          <span className="text-center text-[11px] leading-4">{hint ?? defaultHint}</span>
          <label
            htmlFor={samsung ? undefined : inputId}
            onClick={onPickClick}
            className={cn(
              "mt-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
            )}
          >
            <FolderOpen className="h-4 w-4" />
            من المستندات / الملفات
          </label>
          {samsung && (
            <p className="text-center text-[10px] font-bold leading-4 text-amber-800 dark:text-amber-200">
              فرق عن هواوي: جالاكسي يعرض قائمة النظام — اختر «ملفاتي» دائمًا
            </p>
          )}
        </div>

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
            <button
              type="button"
              onClick={onPickClick}
              className="cursor-pointer text-xs font-bold text-primary"
            >
              استبدال من المستندات
            </button>
          </div>
          <button
            type="button"
            onClick={onPickClick}

            <span className="text-xs text-muted-foreground">اضغط لاختيار ملف Excel آخر</span>
          </label>
          <label
            htmlFor={inputId}
            onClick={syncAccept}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-background"
            aria-label="اختيار ملف"
          >
            <FolderOpen className="h-5 w-5 text-primary" />
          </button>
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
