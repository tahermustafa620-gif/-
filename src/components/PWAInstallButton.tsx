import React, { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 rounded-lg bg-emerald-400/15 border border-emerald-400/35 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-400/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="تثبيت اللعبة كتطبيق على الجهاز"
      >
        <Download className="w-3.5 h-3.5" />
        <span>تثبيت</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>تثبيت</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
            <div className="w-full max-w-xs rounded-xl bg-[#0e1329] border border-white/15 p-5 text-center flex flex-col gap-3">
              <h3 className="text-base font-bold text-amber-300 font-display">تثبيت على iPhone / iPad</h3>
              <p className="text-xs text-slate-200 leading-relaxed">
                1. اضغط على زر <strong className="text-white">المشاركة (Share)</strong> في شريط Safari.
                <br />
                2. اختر <strong className="text-white">إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2 rounded-lg bg-amber-400 text-[#1d1300] text-xs font-bold cursor-pointer"
              >
                فهمت
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-lg bg-amber-500/90 px-3 py-1.5 text-xs font-bold text-[#1d1300] shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>وضع عدم الاتصال — يتم الحفظ محليًا</span>
    </div>
  );
};
