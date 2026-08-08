/**
 * منتقي جداول Excel/CSV — خصوصًا أندرويد/سامسونج.
 *
 * لماذا تظهر الكاميرا والصور؟
 * ---------------------------
 * متصفح أندرويد يحوّل accept إلى Intent نظامي:
 * - بدون accept أو قبول الكل → Intent عام → قائمة (كاميرا / صور / ملفات)
 * - accept بالامتدادات فقط (.xlsx) → أجهزة سامسونج كثيرًا تفشل بربطها بـ MIME
 *   للمستندات فترجع لنفس Intent العام → تظهر الكاميرا أولًا
 * - accept فيه أنواع صور أو خاصية capture → يفتح المعرض/الكاميرا عمدًا
 *
 * الحل: MIME مستندات صريحة فقط (Excel/CSV) بدون صور وبدون قبول الكل،
 * مع تفعيل input بنقرة أصلية (label) لا بـ click برمجي هش.
 */

const SPREADSHEET_EXT = /\.(xlsx|xls|xlsb|csv|ods)$/i;

/** MIME مستندات فقط — هذا ما يمنع Intent الكاميرا على أندرويد */
export const SPREADSHEET_ACCEPT_DOCUMENTS =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet," +
  "application/vnd.ms-excel," +
  "application/vnd.ms-excel.sheet.binary.macroEnabled.12," +
  "application/vnd.oasis.opendocument.spreadsheet," +
  "text/csv," +
  "text/comma-separated-values," +
  "application/csv";

/** سطح المكتب: MIME + امتدادات للتصفية في حوار الملفات */
export const SPREADSHEET_ACCEPT_DESKTOP =
  SPREADSHEET_ACCEPT_DOCUMENTS + ",.xlsx,.xls,.xlsb,.csv,.ods";

/**
 * الجوال/سامسونج: MIME مستندات فقط (بدون امتدادات وحدها وبدون قبول الكل).
 * Intent الناتج = مستندات/ملفات وليس كاميرا/صور.
 */
export const SPREADSHEET_ACCEPT_MOBILE = SPREADSHEET_ACCEPT_DOCUMENTS;

/** توافق خلفي */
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
  if (t.startsWith("image/") || t.startsWith("video/") || t.startsWith("audio/")) {
    return false;
  }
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
 * يفتح منتقي مستندات Excel/CSV.
 * يُفضّل استدعاءه من onClick مباشرة؛ لمسارات الواجهة استخدم FileDropCard (label).
 */
export function pickSpreadsheetFile(): Promise<File | null> {
  return pickSpreadsheetDetailed().then((r) => (r.status === "picked" ? r.file : null));
}

export function pickSpreadsheetDetailed(): Promise<SpreadsheetPickResult> {
  return new Promise((resolve) => {
    const mobile = isMobileFilePicker();
    const win = window as FilePickerWindow;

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
                "application/vnd.oasis.opendocument.spreadsheet": [".ods"],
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
  input.setAttribute("data-tafriz-picker", "spreadsheet-documents");
}

function openDocumentInput(resolve: PickResolver) {
  if (activeResolver) {
    settle({ status: "cancel" });
  }
  activeResolver = resolve;

  const input = ensurePickerInput();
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

  clearSafetyTimer();
  safetyTimer = setTimeout(() => {
    if (activeResolver === resolve) {
      input.removeEventListener("change", onChange);
      input.removeEventListener("cancel", onCancel);
      settle({ status: "cancel" });
    }
  }, 5 * 60 * 1000);

  input.click();
}
