import React, { useState, useEffect } from 'react';
import { SiteSettings } from '../types';
import { ThreeViewer } from './ThreeViewer';
import { ArrowRight, Zap, Box, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface HeroProps {
  settings: SiteSettings;
  onExploreClick: () => void;
  onRequestQuoteClick: () => void;
}

const TICKER = [
  '⬡ PRECISION LAYER PRINTING',
  '⬡ CUSTOM PROTOTYPES',
  '⬡ FUNCTIONAL PARTS',
  '⬡ BESPOKE GIFTS & DECOR',
  '⬡ 0.08mm LAYER RESOLUTION',
  '⬡ GOA, INDIA',
  '⬡ PLA · PETG · TPU · ABS · CF',
  '⬡ SAME WEEK DELIVERY',
];

export const Hero: React.FC<HeroProps> = ({ settings, onExploreClick, onRequestQuoteClick }) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIdx((p) => (p + 1) % TICKER.length), 2800);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="hero-section" id="3d-experience">
      {/* Ticker Marquee */}
      <div className="featured-band">
        <div className="featured-band-inner" aria-hidden>
          {[...TICKER, ...TICKER].map((item, i) => (
            <span key={i}>{item}</span>
          ))}
        </div>
      </div>

      <div className="container py-16 lg:py-20">
        <div className="hero-grid">

          {/* Left — Copy */}
          <div>
            <div className="hero-eyebrow">
              <span className="live-dot" />
              {settings.badge || 'OFFICIAL 3D PRODUCTION STUDIO'}
            </div>

            <h1 className="hero-title mt-5">
              <span className="text-gradient-violet">
                {settings.hero_title || 'CUSTOM 3D\nPRINTING LAB'}
              </span>
            </h1>

            <p className="hero-desc">
              {settings.tagline || 'Precision manufacturing. Custom gifts, prototypes, functional parts, and visual models — printed to perfection in Goa.'}
            </p>

            {/* Animated status */}
            <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md font-mono text-[0.7rem] text-teal-800"
              style={{ background: 'rgba(8,127,118,0.08)', border: '1px solid rgba(8,127,118,0.2)', minWidth: '220px' }}>
              <Zap className="w-3 h-3 flex-shrink-0 text-rose-600" />
              <span className="truncate">{TICKER[idx]}</span>
            </div>

            {/* CTAs */}
            <div className="hero-actions">
              <Button variant="default" size="lg" onClick={onRequestQuoteClick} className="shadow-lg shadow-violet-900/40">
                Get Instant Quote <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="lg" onClick={onExploreClick}>
                <Box className="w-4 h-4" /> Browse Catalog
              </Button>
            </div>

            {/* Stats */}
            <div className="hero-stats">
              {[
                { val: '0.08mm', label: 'Min Layer' },
                { val: '500mm/s', label: 'Print Speed' },
                { val: '5+', label: 'Materials' },
              ].map((s) => (
                <div key={s.label} className="hero-stat">
                  <div className="hero-stat-val text-gradient-amber">{s.val}</div>
                  <div className="hero-stat-label">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right — 3D Viewport */}
          <div>
            <div className="viewer-card">
              <div className="viewer-header">
                <div className="flex items-center gap-2">
                  <span className="live-dot" />
                  <span>3D STUDIO VIEWPORT — LIVE RENDER</span>
                </div>
                <Badge variant="default" className="text-[0.58rem]">256×256mm BED</Badge>
              </div>

              <div className="viewer-canvas-wrap">
                <ThreeViewer />
              </div>

              <div className="viewer-footer">
                <span>DRAG TO ROTATE · SCROLL TO ZOOM</span>
                <span className="text-amber-600">0.16mm RESOLUTION</span>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll hint */}
        <button
          onClick={onExploreClick}
          className="flex flex-col items-center gap-1 mx-auto mt-12 font-mono text-[0.6rem] uppercase tracking-widest text-zinc-700 hover:text-violet-500 transition-colors bg-transparent border-none cursor-pointer"
          style={{ animation: 'bounce 2.5s ease-in-out infinite' }}
        >
          <span>Explore</span>
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); opacity: 0.5; }
          50% { transform: translateY(8px); opacity: 1; }
        }
      `}</style>
    </section>
  );
};
