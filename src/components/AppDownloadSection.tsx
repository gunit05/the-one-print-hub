import React from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AppDownloadSectionProps {
  onInstallPwa: () => void;
  canInstallPwa: boolean;
}

export const AppDownloadSection: React.FC<AppDownloadSectionProps> = ({ onInstallPwa, canInstallPwa }) => {
  return (
    <section className="download-section" id="pwa-download">
      <div className="container app-install-only">
        <Button
          variant="default"
          size="lg"
          onClick={onInstallPwa}
          className="app-install-button"
        >
          <Download className="w-4 h-4" />
          {canInstallPwa ? 'Install App' : 'Add to Home Screen'}
        </Button>
      </div>
    </section>
  );
};
