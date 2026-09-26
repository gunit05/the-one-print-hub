import React from 'react';
import { SiteSettings } from '../types';
import { MapPin, ExternalLink, ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FooterProps {
  settings: SiteSettings;
  onOpenDbModal?: () => void;
  onOpenAuthModal: () => void;
  isLoggedIn: boolean;
}

export const Footer: React.FC<FooterProps> = ({ settings, onOpenAuthModal, isLoggedIn }) => {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 pb-10"
          style={{ borderBottom: '1px solid #d7e3e1' }}>

          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #d9efeb, #bfe4dd)', border: '1px solid #a9d7ce' }}>
                <img src="/logo.svg" alt={settings.name} className="w-6 h-6 object-contain" />
              </div>
              <span className="font-display text-lg font-extrabold text-white">{settings.name}</span>
            </div>
            <p className="text-sm text-zinc-500 leading-relaxed max-w-xs">{settings.tagline}</p>
            <div className="flex items-center gap-2 mt-4 text-xs font-mono text-zinc-600">
              <MapPin className="w-3.5 h-3.5 text-violet-500" />
              Goa, India · Shipping Across India
            </div>

            {/* Social link */}
            {settings.instagram && (
              <a href={settings.instagram} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-2 mt-4 text-xs font-mono text-zinc-600 hover:text-violet-400 transition-colors">
                <span>Follow our Work</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {/* Links */}
          <div>
            <h4 className="font-mono text-[0.65rem] font-bold uppercase tracking-widest text-zinc-600 mb-4">
              QUICK SECTIONS
            </h4>
            <ul className="space-y-2.5">
              {[
                { href: '#3d-experience', label: '3D Studio Viewport' },
                { href: '#categories', label: 'Product Categories' },
                { href: '#catalog', label: 'Featured Creations' },
                { href: '#custom-quote', label: 'Instant Cost Estimator' },
                { href: '#pwa-download', label: 'Install Web App' },
              ].map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="footer-link text-sm flex items-center gap-2">
                    <span className="text-violet-700">›</span>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact / CTA */}
          <div>
            <h4 className="font-mono text-[0.65rem] font-bold uppercase tracking-widest text-zinc-600 mb-4">
              CUSTOM ORDERS
            </h4>
            <p className="text-sm text-zinc-500 leading-relaxed mb-5">
              Send your STL/STEP file or describe your project for personalized quotes and volume production.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" size="sm" onClick={onOpenAuthModal}>
                {isLoggedIn ? 'My Account' : 'Sign In'}
              </Button>
              {settings.order_form_url && (
                <Button asChild variant="violet_outline" size="sm">
                  <a href={settings.order_form_url} target="_blank" rel="noreferrer">
                    Order Form <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <p className="font-mono text-[0.65rem] text-zinc-700">
            © {new Date().getFullYear()} {settings.name}. All rights reserved. · Goa, India
          </p>
          <div className="flex items-center gap-4">
            <span className="font-mono text-[0.6rem] text-zinc-700 uppercase tracking-widest">
              Precision 3D Manufacturing Studio
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 rounded-full"
              style={{ border: '1px solid #cbdad8' }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              title="Back to top"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
};
