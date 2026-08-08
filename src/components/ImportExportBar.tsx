import * as React from "react";
import { Download, Upload, MessageCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { nativeShareText } from "@/lib/native-share";
import {
  resultFromFileList,
  spreadsheetAcceptForDevice,
} from "@/lib/pick-spreadsheet";
import { cn } from "@/lib/utils";

interface ImportExportBarProps {
  /** Called with the picked file so the parent can route it into its own upload logic. */
  onImport: (file: File) => void;
  /** Builds the text to export (e.g. matched plate numbers) when the user taps "تصدير". */
  buildExportText: () => string;
  exportFileName?: string;
}

type NavShare = Navigator & {
  canShare?: (data: { files?: File[]; text?: string; title?: string }) => boolean;
  share?: (data: ShareData) => Promise<void>;
};

export function ImportExportBar({
  onImport,
  buildExportText,
  exportFileName = "نتائج-الفرز.txt",
}: ImportExportBarProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [status, setStatus] = React.useState<string | null>(null);
  const accept = spreadsheetAcceptForDevice();

  function flashStatus(msg: string) {
    setStatus(msg);
    setTimeout(() => setStatus(null), 2500);
  }

  function handleImportClick() {
    const el = inputRef.current;
    if (!el) return;
    el.accept = accept;
    el.setAttribute("accept", accept);
    el.removeAttribute("capture");
    el.click();
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const result = resultFromFileList(e.target.files);
    e.target.value = "";
    if (result.status === "rejected") {
      flashStatus("اختر ملف Excel أو CSV من الملفات — وليس الكاميرا");
      return;
    }
    if (result.status === "picked") onImport(result.file);
  }

  async function handleExport() {
    const text = buildExportText();

    const usedNativeShare = await nativeShareText(exportFileName, text, "نتائج الفرز");
    if (usedNativeShare) return;

    const file = new File([text], exportFileName, { type: "text/plain" });
    const nav = navigator as NavShare;

    if (nav.share) {
      if (nav.canShare?.({ files: [file] })) {
        try {
          await nav.share({ files: [file], title: "نتائج الفرز", text });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") return;
        }
      }
      try {
        await nav.share({ title: "نتائج الفرز", text });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }

    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName;
    a.click();
    URL.revokeObjectURL(url);
    flashStatus("متصفحك لا يدعم قائمة المشاركة، تم تنزيل الملف بدل ذلك");
  }

  function handleOpenWhatsApp() {
    const text = buildExportText();
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <div className="flex flex-col gap-1">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        onChange={handleInputChange}
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleImportClick}
          className={cn(buttonVariants({ variant: "secondary" }), "flex-1")}
        >
          <Upload className="h-4 w-4" />
          استيراد
        </button>
        <Button variant="secondary" className="flex-1" onClick={() => void handleExport()}>
          <Download className="h-4 w-4" />
          تصدير
        </Button>
      </div>
      <Button
        className="w-full bg-[#25D366] text-white hover:bg-[#25D366]/90"
        onClick={handleOpenWhatsApp}
      >
        <MessageCircle className="h-4 w-4" />
        فتح واتساب مباشرة
      </Button>
      {status && <p className="text-center text-[11px] text-muted-foreground">{status}</p>}
      <p className="text-center text-[11px] leading-5 text-muted-foreground">
        لاستيراد ملف من واتساب مباشرة: ثبّت التطبيق على شاشتك الرئيسية، وبعدها
        استخدم زر «مشاركة» داخل واتساب واختر «الفرز» من القائمة.
      </p>
    </div>
  );
}
