import React from 'react';
import { Download, X } from 'lucide-react';

interface PWAInstallBannerProps {
  onInstall: () => void;
  onDismiss: () => void;
  isOpen: boolean;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({
  onInstall,
  onDismiss,
  isOpen,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg animate-bounce-in">
      <div className="card-3d p-4 bg-[#0e0e13]/95 border border-zinc-700 shadow-2xl backdrop-blur-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-black border border-zinc-700 flex items-center justify-center flex-shrink-0">
            <img src="/logo.svg" alt="App Icon" className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white font-['Space_Grotesk']">
                Install The One Hub App
              </span>
              <span className="text-[9px] bg-white text-black font-extrabold px-1 rounded">
                PWA
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 line-clamp-1">
              Add to Home Screen for fast 3D quotes & offline access
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={onInstall}
            className="btn-white text-xs py-1.5 px-3.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install</span>
          </button>
          <button
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-white transition-colors"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
