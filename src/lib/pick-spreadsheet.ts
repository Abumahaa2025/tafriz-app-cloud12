/**
 * منتقي جداول Excel/CSV لأندرويد وChrome — خصوصًا سامسونج.
 *
 * دروس من الأجهزة:
 * - بدون accept أو MIME عريض → Intent عام (كاميرا / صور)
 * - إلغاء تلقائي عند `focus` بعد ~400ms → يكسر الاختيار على سامسونج
 *   لأن صفحة الويب تستعيد التركيز والمنتقي ما زال مفتوحًا
 * - input يُحذف من DOM أثناء الاختيار → يفشل الإرجاع على بعض WebView
 * - أفضل مسار للجوال: امتدادات فقط + input ثابت + نقرة من إيماءة المستخدم
 */

const SPREADSHEET_EXT = /\.(xlsx|xls|xlsb|csv|ods)$/i;

/** سطح المكتب: MIME + امتدادات */
export const SPREADSHEET_ACCEPT_DESKTOP =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet," +
  "application/vnd.ms-excel," +
  "text/csv," +
  ".xlsx,.xls,.xlsb,.csv,.ods";

/**
 * الجوال/سامسونج: امتدادات فقط (بدون MIME عريض وبدون قبول الكل).
 * يدفع أندرويد نحو «الملفات / المستندات / التنزيلات» بدل الكاميرا.
 */
export const SPREADSHEET_ACCEPT_MOBILE = ".xlsx,.xls,.xlsb,.csv,.ods";

/** توافق خلفي — يُفضّل spreadsheetAcceptForDevice() */
export const SPREADSHEET_ACCEPT = SPREADSHEET_ACCEPT_DESKTOP;

const PICKER_INPUT_ID = "tafriz-spreadsheet-file-picker";

export function isMobileFilePicker(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
}

export function spreadsheetAcceptForDevice(): string {
  return isMobileFilePicker() ? SPREADSHEET_ACCEPT_MOBILE : SPREADSHEET_ACCEPT_DESKTOP;
}

export function isSpreadsheetFile(file: File): boolean {
  if (SPREADSHEET_EXT.test(file.name)) return true;
  const t = (file.type || "").toLowerCase();
  // أندرويد/Drive أحيانًا يرجّع اسمًا بلا امتداد أو MIME غريب — لا نرفض تلقائيًا
  if (!t) return true;
  if (
    t.includes("sheet") ||
    t.includes("excel") ||
    t.includes("csv") ||
    t.includes("opendocument") ||
    t === "application/octet-stream" ||
    t === "text/plain" ||
    t === "application/zip" ||
    t === "application/haansoftxlsx" ||
    t === "application/haansoftxls"
  ) {
    return true;
  }
  // رفض صريح للصور/فيديو حتى لا يمرّ اختيار من المعرض بالخطأ
  if (t.startsWith("image/") || t.startsWith("video/") || t.startsWith("audio/")) {
    return false;
  }
  // ملف بلا امتداد معروف لكن ليس وسائط — اقبله ودع المحرّك يفشل برسالة واضحة إن لزم
  return !file.name.includes(".") || SPREADSHEET_EXT.test(file.name);
}

type FilePickerWindow = Window & {
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    excludeAcceptAllOption?: boolean;
    types?: { description: string; accept: Record<string, string[]> }[];
  }) => Promise<{ getFile: () => Promise<File> }[]>;
};

export type SpreadsheetPickResult =
  | { status: "picked"; file: File }
  | { status: "cancel" }
  | { status: "rejected" };

type PickResolver = (result: SpreadsheetPickResult) => void;

let activeResolver: PickResolver | null = null;
let safetyTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * يفتح منتقي مستندات Excel/CSV (بدون كاميرا/معرض قدر الإمكان).
 * يجب استدعاؤه مباشرة من onClick (إيماءة المستخدم) — بدون await قبله.
 */
export function pickSpreadsheetFile(): Promise<File | null> {
  return pickSpreadsheetDetailed().then((r) => (r.status === "picked" ? r.file : null));
}

/** نفس المنتقي مع تمييز الإلغاء عن ملف مرفوض */
export function pickSpreadsheetDetailed(): Promise<SpreadsheetPickResult> {
  return new Promise((resolve) => {
    const mobile = isMobileFilePicker();
    const win = window as FilePickerWindow;

    // سطح المكتب فقط — File System Access API
    if (!mobile && typeof win.showOpenFilePicker === "function") {
      win
        .showOpenFilePicker({
          multiple: false,
          excludeAcceptAllOption: true,
          types: [
            {
              description: "Excel",
              accept: {
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
                "application/vnd.ms-excel": [".xls", ".xlsb"],
                "text/csv": [".csv"],
              },
            },
          ],
        })
        .then(async ([handle]) => {
          const file = await handle.getFile();
          resolve(isSpreadsheetFile(file) ? { status: "picked", file } : { status: "rejected" });
        })
        .catch((err: unknown) => {
          if (err instanceof Error && err.name === "AbortError") {
            resolve({ status: "cancel" });
            return;
          }
          openDocumentInput(resolve);
        });
      return;
    }

    openDocumentInput(resolve);
  });
}

/** نتيجة اختيار من input موجود في الواجهة (label/زر) */
export function resultFromFileList(files: FileList | null | undefined): SpreadsheetPickResult {
  const file = files?.[0] ?? null;
  if (!file) return { status: "cancel" };
  return isSpreadsheetFile(file) ? { status: "picked", file } : { status: "rejected" };
}

function clearSafetyTimer() {
  if (safetyTimer != null) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
}

function settle(result: SpreadsheetPickResult) {
  const resolver = activeResolver;
  activeResolver = null;
  clearSafetyTimer();
  if (resolver) resolver(result);
}

function ensurePickerInput(): HTMLInputElement {
  const existing = document.getElementById(PICKER_INPUT_ID) as HTMLInputElement | null;
  if (existing) {
    configurePickerInput(existing);
    return existing;
  }

  const input = document.createElement("input");
  input.id = PICKER_INPUT_ID;
  input.type = "file";
  // لا تُخفَ بـ display:none — بعض متصفحات أندرويد تتجاهل .click() عليها
  input.style.cssText =
    "position:fixed;left:0;top:0;width:0.1px;height:0.1px;opacity:0;overflow:hidden;z-index:-1;";
  configurePickerInput(input);
  document.body.appendChild(input);
  return input;
}

function configurePickerInput(input: HTMLInputElement) {
  input.multiple = false;
  const accept = spreadsheetAcceptForDevice();
  input.setAttribute("accept", accept);
  input.accept = accept;
  input.removeAttribute("capture");
  // تلميح لبعض المتصفحات أن المطلوب مستند وليس وسائط
  input.setAttribute("data-tafriz-picker", "spreadsheet");
}

function openDocumentInput(resolve: PickResolver) {
  // إن كان اختيار سابق معلّقًا، ألغِه بهدوء قبل فتح منتقي جديد
  if (activeResolver) {
    settle({ status: "cancel" });
  }
  activeResolver = resolve;

  const input = ensurePickerInput();
  // إعادة التعيين تسمح باختيار نفس الملف مرة أخرى
  try {
    input.value = "";
  } catch {
    /* ignore */
  }

  const onChange = () => {
    input.removeEventListener("change", onChange);
    input.removeEventListener("cancel", onCancel);
    settle(resultFromFileList(input.files));
  };
  const onCancel = () => {
    input.removeEventListener("change", onChange);
    input.removeEventListener("cancel", onCancel);
    settle({ status: "cancel" });
  };

  input.addEventListener("change", onChange);
  input.addEventListener("cancel", onCancel);

  // مهلة أمان طويلة فقط — لا نُلغي عند focus (يكسر سامسونج)
  clearSafetyTimer();
  safetyTimer = setTimeout(() => {
    if (activeResolver === resolve) {
      input.removeEventListener("change", onChange);
      input.removeEventListener("cancel", onCancel);
      settle({ status: "cancel" });
    }
  }, 5 * 60 * 1000);

  // نقرة مباشرة ضمن إيماءة المستخدم
  input.click();
}
