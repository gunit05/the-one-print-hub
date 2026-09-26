import React, { useState } from 'react';
import { SiteSettings, UserProfile } from '../types';
import { Download, User, Menu, X, ArrowRight, LayoutDashboard, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface HeaderProps {
  settings: SiteSettings;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  canInstallPwa: boolean;
  onOpenAuthModal: () => void;
  onInstallPwa: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

const navLinks = [
  { href: '#3d-experience', label: '3D Studio' },
  { href: '#categories', label: 'Categories' },
  { href: '#catalog', label: 'Catalog' },
  { href: '#custom-quote', label: 'Get Quote' },
  { href: '#pwa-download', label: 'App' },
];

export const Header: React.FC<HeaderProps> = ({
  settings, userProfile, isAdmin, canInstallPwa,
  onOpenAuthModal, onInstallPwa, onOpenAdmin, onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="site-nav">
      <div className="container">
        <div className="site-nav-inner">

          {/* Brand */}
          <a href="#" className="nav-brand">
            <div className="nav-logo-box">
              <img src="/logo.svg" alt={settings.name} className="nav-logo-img" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="nav-brand-title">{settings.name}</span>
                <Badge variant="default" className="text-[0.58rem] px-2 py-0.5">3D LAB</Badge>
              </div>
              <div className="nav-brand-sub">{settings.location} • STUDIO</div>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav className="nav-links">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="nav-link">{l.label}</a>
            ))}
          </nav>

          {/* Actions */}
          <div className="nav-actions">

            {/* User / Auth */}
            {userProfile ? (
              <div className="relative">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="gap-2"
                >
                  {userProfile.avatar_url
                    ? <img src={userProfile.avatar_url} alt="av" className="w-5 h-5 rounded-full" />
                    : <div className="w-5 h-5 rounded-full bg-violet-700 flex items-center justify-center text-[0.6rem] font-bold text-white">
                        {(userProfile.name?.[0] || 'U').toUpperCase()}
                      </div>
                  }
                  <span className="max-w-[80px] truncate">
                    {userProfile.name?.split(' ')[0] || 'Account'}
                  </span>
                  {isAdmin && <Badge variant="default" className="text-[0.55rem] px-1.5 py-0">ADMIN</Badge>}
                </Button>

                {profileOpen && (
                  <div
                    className="absolute top-[110%] right-0 min-w-[200px] rounded-xl z-[200] overflow-hidden"
                    style={{ background: '#ffffff', border: '1px solid #d6e2e0', boxShadow: '0 16px 40px rgba(26,57,56,0.16)' }}
                    onMouseLeave={() => setProfileOpen(false)}
                  >
                    <div className="px-4 py-3" style={{ borderBottom: '1px solid #e2eae9' }}>
                      <div className="text-sm font-semibold text-white truncate">{userProfile.name}</div>
                      <div className="text-[0.65rem] font-mono text-zinc-600 mt-0.5 truncate">{userProfile.email}</div>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => { setProfileOpen(false); onOpenAdmin(); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-violet-300 hover:bg-violet-500/10 transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                      </button>
                    )}
                    <button
                      onClick={() => { setProfileOpen(false); onLogout(); }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-zinc-400 hover:bg-white/5 transition-colors"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={onOpenAuthModal}>
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Sign In</span>
              </Button>
            )}

            {/* Install CTA */}
            <Button variant="default" size="sm" onClick={onInstallPwa}>
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">{canInstallPwa ? 'Install' : 'Get App'}</span>
            </Button>

            {/* Hamburger */}
            <Button
              variant="outline"
              size="icon"
              className="show-mobile"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="absolute inset-x-0 top-16 z-[99] flex flex-col gap-1 p-4"
          style={{ background: 'rgba(249,252,251,0.98)', backdropFilter: 'blur(20px)', borderBottom: '1px solid #dce7e5', boxShadow: '0 14px 28px rgba(26,57,56,0.08)' }}>
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between px-4 py-3 rounded-xl text-base font-semibold text-white hover:bg-violet-500/10 transition-colors"
            >
              {l.label}
              <ArrowRight className="w-4 h-4 text-zinc-600" />
            </a>
          ))}
          <div className="pt-3 flex flex-col gap-2" style={{ borderTop: '1px solid #e2eae9' }}>
            {isAdmin && userProfile && (
              <Button variant="violet_outline" className="w-full justify-start gap-2" onClick={() => { setMobileMenuOpen(false); onOpenAdmin(); }}>
                <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
              </Button>
            )}
            {!userProfile ? (
              <Button variant="outline" className="w-full" onClick={() => { setMobileMenuOpen(false); onOpenAuthModal(); }}>
                <User className="w-4 h-4" /> Sign In / Register
              </Button>
            ) : (
              <Button variant="ghost" className="w-full justify-start text-zinc-500" onClick={() => { setMobileMenuOpen(false); onLogout(); }}>
                <LogOut className="w-4 h-4" /> Sign Out
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="mobile-bottom-nav">
        {[
          { href: '#3d-experience', label: 'Studio', icon: '⬡' },
          { href: '#catalog', label: 'Shop', icon: '◈' },
          { href: '#custom-quote', label: 'Quote', icon: '◎' },
          { href: '#pwa-download', label: 'App', icon: '⊕' },
        ].map((item) => (
          <a key={item.href} href={item.href} className="mobile-nav-item">
            <span className="text-base">{item.icon}</span>
            <span>{item.label}</span>
          </a>
        ))}
      </nav>
    </header>
  );
};
