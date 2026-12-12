import React, { useState } from 'react';
import { Cloud, RefreshCw, X, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { SupabaseStatus } from '../lib/supabase';
import { Button } from '@/components/ui/button';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: SupabaseStatus;
  onRefresh: () => void;
}

export const SupabaseModal: React.FC<SupabaseModalProps> = ({
  isOpen,
  onClose,
  status,
  onRefresh,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!isOpen) return null;

  const handleRefreshClick = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-sm">Cloud Sync & Storage</h2>
              <p className="text-[11px] text-slate-500">
                Your prints, cart & preferences stay synced
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {status.hasTables ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-emerald-600 flex-shrink-0" />
              )}
              <div>
                <p className="font-bold text-xs text-slate-900">
                  {status.hasTables ? 'Cloud Sync Active' : 'Device Sync Ready'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {status.hasTables
                    ? 'All models, orders, and printer settings are backed up.'
                    : 'Your models, orders, and cart are safely saved on this device.'}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefreshClick}
              disabled={isRefreshing}
              className="rounded-xl text-xs cursor-pointer flex-shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Sync
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 flex justify-end bg-slate-50/50">
          <Button
            onClick={onClose}
            className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold px-5 cursor-pointer"
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
