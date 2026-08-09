import * as React from "react";
import { Download, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  InstallState,
  isAndroidDevice,
  isInAppBrowser,
  isRunningStandalone,
  isSamsungDevice,
  openInstalledAppNavigation,
  prefersAndroidApkInstall,
  shouldOfferInstallUi,
  startAndroidApkDownload,
  watchInstallAvailability,
} from "@/lib/install-app";

/**
 * مسار تثبيت واضح على شاشة الدخول:
 * تنزيل → تثبيت → جاري التثبيت → فتح التطبيق
 */
export function LoginInstallCard() {
  const [visible] = React.useState(() => shouldOfferInstallUi() && !isRunningStandalone());
  const [state, setState] = React.useState<InstallState>(() =>
    visible ? "manual" : "unavailable"
  );
  const [needHelp, setNeedHelp] = React.useState(false);
  const [apkDownloaded, setApkDownloaded] = React.useState(false);
  const installRef = React.useRef<null | (() => Promise<string>)>(null);
  const android = React.useMemo(() => isAndroidDevice(), []);
  const preferApk = React.useMemo(() => prefersAndroidApkInstall(), []);
  const galaxy = React.useMemo(() => isSamsungDevice(), []);
  const inApp = React.useMemo(() => isInAppBrowser(), []);

  React.useEffect(() => {
    if (!visible) return;
    const watcher = watchInstallAvailability(setState);
    installRef.current = watcher.install;
    return () => {
      watcher.stop();
      installRef.current = null;
    };
  }, [visible]);

  if (!visible || state === "unavailable") return null;

  async function downloadAndroidApk() {
    if (inApp) {
      setApkHint(
        "جالاكسي/واتساب: افتح الصفحة في Chrome من القائمة ⋮ ثم أعد التنزيل. متصفح التطبيق الداخلي يمنع تثبيت APK."
      );
      return;
    }
    setApkHint(galaxy ? "جاري تجهيز التنزيل لجالاكسي…" : "جاري بدء التنزيل…");
    const result = await startAndroidApkDownload();
    setApkHint(result.message);

  function downloadAndroidApk() {
    setApkDownloaded(true);
    setNeedHelp(false);
    startAndroidApkDownload();
  }

  async function onInstall() {
    if (state === "installed") {
      openInstalledAppNavigation();
      return;
    }
    if (state === "waiting") return;
    setNeedHelp(false);
    const result = await installRef.current?.();
    if (result === "unavailable" || result === "dismissed") setNeedHelp(true);
  }

  React.useEffect(() => {
    if (state === "ready" || state === "waiting" || state === "installed") setNeedHelp(false);
  }, [state]);

  // تنزيل(1) → تثبيت(2) → جاري التثبيت(3) → فتح(4)
  const step =
    state === "installed"
      ? 4
      : state === "waiting"
        ? 3
        : apkDownloaded || state === "ready"
          ? 2
          : 1;

  const showApk =
    android && state !== "waiting" && state !== "installed";

  const title =
    state === "installed"
      ? "تم التثبيت — افتح التطبيق"
      : state === "waiting"
        ? "جاري التثبيت…"
        : apkDownloaded && state !== "ready"
          ? "ثبّت الملف ثم افتح التطبيق"
          : state === "ready"
            ? "تثبيت التطبيق الآن"
            : preferApk
              ? "نزّل التطبيق ثم ثبّته"
              : "تثبيت التطبيق الآن";

  const subtitle =
    state === "installed"
      ? "اضغط «فتح التطبيق» للدخول كتطبيق من الشاشة الرئيسية بدون شريط المتصفح."
      : state === "waiting"
        ? "أكّد «إضافة» أو «تثبيت» في نافذة النظام — بعدها يظهر زر الفتح."
        : apkDownloaded && state !== "ready"
          ? "من شريط التنزيلات أو Downloads افتح Tafriz.apk وثبّته، ثم اضغط «فتح التطبيق» هنا."
          : state === "ready"
            ? "المسار: تثبيت الآن ← جاري التثبيت ← فتح التطبيق. أو نزّل ملف أندرويد إن لزم."
            : "المسار: تنزيل ← تثبيت من التنزيلات ← فتح التطبيق. أو «تثبيت الآن» إن ظهرت نافذة النظام.";

  return (
    <Card className="border-primary/30 bg-primary/5 shadow-md">
      <CardContent className="flex flex-col gap-3 pt-5">
        <div className="flex items-center justify-between gap-0.5 text-[9px] font-bold sm:text-[10px]">
          <StepDot active={step >= 1} done={step > 1} label="تنزيل" />
          <span className="h-px flex-1 bg-primary/20" />
          <StepDot active={step >= 2} done={step > 2} label="تثبيت" />
          <span className="h-px flex-1 bg-primary/20" />
          <StepDot active={step >= 3} done={step > 3} label="جاري التثبيت" />
          <span className="h-px flex-1 bg-primary/20" />
          <StepDot active={step >= 4} done={step >= 4} label="فتح التطبيق" />
        </div>

        <div className="flex items-start gap-2 text-right">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15">
            {state === "installed" ? (
              <Check className="h-5 w-5 text-primary" />
            ) : state === "waiting" ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <Download className="h-5 w-5 text-primary" />
            )}
          </span>
          <div className="flex-1">
            <p className="text-sm font-black text-primary">{title}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{subtitle}</p>
          </div>
        </div>

        {state === "waiting" && (
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-primary/15"
            role="progressbar"
            aria-label="تقدم التثبيت"
          >
            <div className="login-install-progress h-full w-1/3 rounded-full bg-primary" />
          </div>
        )}

        {state === "waiting" ? (
          <Button className="w-full" disabled>
            <Loader2 className="h-4 w-4 animate-spin" />
            جاري التثبيت…
          </Button>
        ) : state === "installed" ? (
          <Button className="w-full" onClick={() => openInstalledAppNavigation()}>
            <Check className="h-4 w-4" />
            فتح التطبيق
          </Button>
        ) : apkDownloaded && state !== "ready" ? (
          <>
            <Button className="w-full" onClick={() => openInstalledAppNavigation()}>
              <Check className="h-4 w-4" />
              فتحتُ الملف وثبّتُّه — فتح التطبيق
            </Button>
            <Button type="button" variant="secondary" className="w-full" onClick={downloadAndroidApk}>
              <Download className="h-4 w-4" />
              إعادة تنزيل التطبيق
            </Button>
            {state === "manual" && (
              <Button type="button" variant="outline" className="w-full" onClick={() => void onInstall()}>
                تثبيت الآن من المتصفح
              </Button>
            )}
          </>
        ) : (
          <Button className="w-full" onClick={() => void onInstall()}>
            <Download className="h-4 w-4" />
            تثبيت الآن
          </Button>
        )}

        {showApk && (
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => void downloadAndroidApk()}
          >
            <Download className="h-4 w-4" />
            تنزيل التطبيق (أندرويد)
          </Button>
        )}

        {apkHint && (
          <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] font-bold leading-relaxed text-amber-900 dark:text-amber-100">
            {apkHint}
          </p>

          <>
            {/* إن وُجد موجّه النظام: تثبيت أولًا؛ وإلا على أندرويد ابدأ بالتنزيل */}
            {state === "ready" || !android ? (
              <Button className="w-full" onClick={() => void onInstall()}>
                <Download className="h-4 w-4" />
                تثبيت الآن
              </Button>
            ) : (
              <Button className="w-full" onClick={downloadAndroidApk}>
                <Download className="h-4 w-4" />
                تنزيل التطبيق
              </Button>
            )}
            {showApk && state === "ready" && (
              <Button type="button" variant="secondary" className="w-full" onClick={downloadAndroidApk}>
                <Download className="h-4 w-4" />
                تنزيل التطبيق (أندرويد)
              </Button>
            )}
            {showApk && state !== "ready" && android && (
              <Button type="button" variant="outline" className="w-full" onClick={() => void onInstall()}>
                تثبيت الآن من المتصفح
              </Button>
            )}
          </>
        )}

        {needHelp && state !== "waiting" && state !== "installed" && (
          <p className="rounded-xl bg-secondary/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            المسار الكامل: تنزيل التطبيق ← افتح Tafriz.apk من التنزيلات وثبّته ← ارجع واضغط «فتح
            التطبيق». من Chrome يمكن أيضًا: ⋮ → تثبيت التطبيق.
          </p>
        )}

        <style>{`
          @keyframes login-install-progress-slide {
            0% { transform: translateX(-120%); }
            100% { transform: translateX(320%); }
          }
          .login-install-progress {
            animation: login-install-progress-slide 1.35s ease-in-out infinite;
          }
        `}</style>
      </CardContent>
    </Card>
  );
}

function StepDot({
  active,
  done,
  label,
}: {
  active: boolean;
  done: boolean;
  label: string;
}) {
  return (
    <span
      className={`shrink-0 rounded-full px-1.5 py-1 sm:px-2 ${
        done || active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
      }`}
    >
      {label}
    </span>
  );
}
