import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { APP_NAME } from '../constants';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  theme?: 'dark' | 'light';
  variant?: 'header' | 'menu';
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  theme = 'dark',
  variant = 'menu',
  onInstalled,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isDark = theme === 'dark';

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        onInstalled?.();
      }
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        isInstallable || isIOS ? (
          <button
            type="button"
            onClick={handleClick}
            title={`Install ${APP_NAME} App`}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'border-[#333333] bg-[#262626] hover:bg-[#323232] text-[#ECECEC]'
                : 'border-neutral-200 bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-[#10A37F]" />
            <span className="hidden sm:inline">Install App</span>
          </button>
        ) : null
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
            isDark ? 'hover:bg-[#343434]' : 'hover:bg-neutral-100'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-[#10A37F]" />
            <span>Install Android / Mobile App</span>
          </div>
          {isInstallable && (
            <span className="px-1.5 py-0.5 rounded bg-[#10A37F]/20 text-[#10A37F] text-[10px] font-bold">
              READY
            </span>
          )}
        </button>
      )}

      {showGuideModal && (
        <div
          onClick={() => setShowGuideModal(false)}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl ${
              isDark
                ? 'bg-[#212121] border-[#383838] text-[#ECECEC]'
                : 'bg-white border-neutral-200 text-neutral-900'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#10A37F]" />
                <h3 className="text-sm font-semibold">
                  Install {APP_NAME} on Mobile
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="text-xs space-y-2 leading-relaxed text-[#B4B4B4]">
                <p>
                  1. Tap the <strong className="text-white">Share</strong> button in Safari&apos;s toolbar.
                </p>
                <p>
                  2. Scroll down and tap{' '}
                  <strong className="text-white">Add to Home Screen</strong>.
                </p>
              </div>
            ) : (
              <div className="text-xs space-y-2 leading-relaxed text-[#B4B4B4]">
                <p>
                  1. Open this app URL in{' '}
                  <strong className="text-white">Google Chrome</strong> on Android (full tab).
                </p>
                <p>
                  2. Tap the <strong className="text-white">⋮ Menu</strong> in the top-right and select{' '}
                  <strong className="text-white">Install app</strong> or{' '}
                  <strong className="text-white">Add to Home screen</strong>.
                </p>
                <p>
                  Chrome will automatically build &amp; install it as a standalone Android app icon.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-4 w-full py-2 rounded-xl bg-[#10A37F] text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
