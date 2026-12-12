import React from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigator } from '@/lib/hooks';

interface AppDownloadSectionProps {
  onInstallPwa: () => void;
  canInstallPwa: boolean;
  settings?: {
    cta_text?: string;
    cta_url?: string;
    badge?: string;
  };
}

export const AppDownloadSection: React.FC<AppDownloadSectionProps> = ({ 
  onInstallPwa, 
  canInstallPwa,
  settings
}) => {
  const { navigateToHomeScreen } = useNavigator();

  const downloadText = canInstallPwa ? 'Install App' : 'Add to Home Screen';

  return (
    <section className="download-section" id="pwa-download">
      <div className="container app-install-only">
        {/* The One Print Hub App CTA */}
        <div className="bg-[#0c0b14] rounded-2xl p-6 border border-[#1a0f2e] mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Download className="w-6 h-6 text-violet-400" />
            <div>
              <h3 className="font-display font-bold text-white">The One Print Hub</h3>
              <p className="text-zinc-400 text-sm">
                {settings?.badge || 'Your one-stop 3D printing platform'}
              </p>
            </div>
          </div>

          {/* Feature highlights */}
          <div className="grid grid-cols-2 gap-3 text-zinc-400 text-xs">
            <div>
              <span className="text-amber-500">⚡</span> Remote Control
              <span>Operate printers anywhere</span>
            </div>
            <div>
              <span className="text-amber-500">📱</span> Model Library
              <span>Explore top 3D models</span>
            </div>
            <div>
              <span className="text-amber-500">🖨️</span> One-Tap Print
              <span>Start printing instantly</span>
            </div>
            <div>
              <span className="text-amber-500">🎨</span> Timelapse
              <span>Automatic videos</span>
            </div>
          </div>
        </div>

        {/* Download CTA */}
        <Button
          variant="default"
          size="lg"
          onClick={() => {
            onInstallPwa();
            // Also try to add to home screen for PWA
            navigateToHomeScreen();
          }}
          className="app-install-button w-full shadow-lg shadow-violet-900/40"
        >
          <Download className="w-4 h-4 mr-3" />
          <span>{downloadText}</span>
        </Button>

        {/* Web App Badge */}
        <div className="mt-6 pt-6 border-t border-zinc-800 text-center">
          <p className="text-zinc-500 text-xs uppercase tracking-wider mb-2">
            OR USE AS WEB APP
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onInstallPwa}
            className="w-auto mx-auto"
          >
            <Download className="w-3.5 h-3.5 mr-2" />
            Get App Link
          </Button>
        </div>
      </div>
    </section>
  );
};