import React, { useState } from 'react';
import { Database, Check, Copy, ExternalLink, RefreshCw, X, AlertTriangle, ShieldCheck, Sparkles } from 'lucide-react';
import { SupabaseStatus } from '../lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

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
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!isOpen) return null;

  const sqlCode = `-- 1. SITE SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.site_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "Allow public all" ON public.site_settings FOR ALL USING (true);

INSERT INTO public.site_settings (key, value)
VALUES ('site_info', '{
    "name": "The One Print Hub",
    "tagline": "Custom 3D Printing Solutions | Prototypes | Functional Parts | Precision",
    "location": "Goa, India",
    "badge": "Official PWA & Production Lab",
    "instagram": "theoneprinthub",
    "order_form_url": "https://forms.gle/CeCav8RR1wZxnJMr9",
    "whatsapp": "+919876543210",
    "hero_title": "PRECISION 3D PRINTING & APPS ECOSYSTEM",
    "hero_subtitle": "Precision additive manufacturing — custom 3D prints for every need."
}'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- 2. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    description TEXT,
    display_order INT DEFAULT 0
);
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read categories" ON public.categories FOR SELECT USING (true);

INSERT INTO public.categories (slug, name, icon, description, display_order)
VALUES
    ('customized', 'CUSTOMIZED', 'Sparkles', 'Custom prototypes & gifts', 1),
    ('toys', 'TOYS', 'Gamepad2', 'Articulated figurines & toys', 2),
    ('keychains', 'KEYCHAINS', 'KeyRound', 'Gym kettlebell & shaker keychains', 3),
    ('vases', 'VASES', 'Flower2', 'Spiral & Voronoi vessels', 4),
    ('organizers', 'ORGANIZERS', 'Layers', 'Fluted multi-tier desk organizers', 5),
    ('puzzles', 'PUZZLES', 'Puzzle', 'Cryptex boxes & gear puzzles', 6)
ON CONFLICT (slug) DO NOTHING;

-- 3. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_slug TEXT REFERENCES public.categories(slug) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    price_inr NUMERIC DEFAULT 0,
    print_time TEXT,
    filament_type TEXT DEFAULT 'PLA Matte',
    infill_percentage INT DEFAULT 20,
    layer_height TEXT DEFAULT '0.16mm',
    tags TEXT[] DEFAULT '{}',
    is_featured BOOLEAN DEFAULT false,
    download_available BOOLEAN DEFAULT false
);
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read products" ON public.products FOR SELECT USING (true);

-- 4. INQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.inquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name TEXT NOT NULL,
    contact TEXT NOT NULL,
    category_slug TEXT,
    service_type TEXT DEFAULT 'Custom 3D Print',
    filament_choice TEXT,
    layer_resolution TEXT,
    infill_percentage INT,
    model_link_or_details TEXT,
    estimated_price NUMERIC,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public insert inquiries" ON public.inquiries FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read inquiries" ON public.inquiries FOR SELECT USING (true);`;

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleRefreshClick = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-[#0F172A] border border-violet-500/25 rounded-2xl p-6 sm:p-7 shadow-2xl shadow-violet-950/40 text-foreground animate-scale-in space-y-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-violet-500/20">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-violet-600/15 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-white tracking-wide">
                SUPABASE DATABASE BACKEND
              </h3>
              <p className="text-[11px] font-mono text-violet-300/70">
                HOST: etjiuyfwbemgzwhwblet.supabase.co
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-background/60 border border-violet-500/20 text-slate-400 hover:text-white hover:bg-background flex items-center justify-center transition-all cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Status Card */}
        <div className="p-4 rounded-xl bg-background/50 border border-violet-500/20 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-violet-300/80 uppercase tracking-wider">Live Database Status</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefreshClick}
              disabled={isRefreshing}
              className="h-7 text-xs font-mono text-violet-300 hover:text-white hover:bg-violet-600/15"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Re-check</span>
            </Button>
          </div>

          <div className="flex items-start gap-3">
            {status.hasTables ? (
              <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-sm font-semibold text-white flex items-center gap-2">
                {status.hasTables
                  ? 'Supabase Tables Connected & Operational'
                  : 'Supabase Connected • Ready for SQL Initialization'}
                {status.hasTables && (
                  <Badge variant="outline" className="border-emerald-500/40 text-emerald-400 bg-emerald-950/30 text-[10px]">
                    ACTIVE
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                {status.message}
              </p>
            </div>
          </div>
        </div>

        {/* 1-Click SQL Setup Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono text-violet-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              1-Click Supabase Schema Script
            </div>
            <Button
              onClick={handleCopySql}
              variant={copied ? "default" : "glow"}
              size="sm"
              className="text-xs font-semibold"
            >
              {copied ? <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
              <span>{copied ? 'Copied SQL!' : 'Copy SQL Schema'}</span>
            </Button>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Copy and paste this SQL into your{' '}
            <a
              href="https://supabase.com/dashboard/project/etjiuyfwbemgzwhwblet/sql"
              target="_blank"
              rel="noreferrer"
              className="text-violet-400 hover:text-violet-300 underline inline-flex items-center gap-1 font-medium"
            >
              <span>Supabase SQL Editor</span>
              <ExternalLink className="h-3 w-3" />
            </a>{' '}
            to initialize <code className="text-amber-300 bg-amber-950/40 px-1 py-0.5 rounded text-[11px]">site_settings</code>,{' '}
            <code className="text-amber-300 bg-amber-950/40 px-1 py-0.5 rounded text-[11px]">categories</code>,{' '}
            <code className="text-amber-300 bg-amber-950/40 px-1 py-0.5 rounded text-[11px]">products</code>, and{' '}
            <code className="text-amber-300 bg-amber-950/40 px-1 py-0.5 rounded text-[11px]">inquiries</code> tables.
          </p>

          <pre className="p-3.5 rounded-xl bg-background/60 border border-violet-500/20 text-[11px] font-mono text-slate-300 max-h-48 overflow-y-auto">
            {sqlCode}
          </pre>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-violet-500/15 flex justify-end">
          <Button onClick={onClose} variant="outline" size="sm" className="border-violet-500/30">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
