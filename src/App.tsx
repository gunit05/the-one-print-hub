import { useEffect, useState } from 'react';
import { supabase, fetchSiteSettings, fetchCategories, fetchProducts, checkSupabaseHealth, isPrintHubAdmin, fetchCurrentUserRecord, IS_SUPABASE_CONFIGURED, SupabaseStatus, toUserProfile } from './lib/supabase';
import { SiteSettings, Category, Product, UserProfile } from './types';
import { DEFAULT_SITE_SETTINGS, DEFAULT_CATEGORIES, DEFAULT_PRODUCTS } from './lib/defaultData';

import { TheOnePrintApp } from './components/TheOnePrintApp';
import { QuoteCalculator } from './components/QuoteCalculator';
import { ProductModal } from './components/ProductModal';
import { AuthModal } from './components/AuthModal';
import { SupabaseModal } from './components/SupabaseModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { AdminPanel } from './components/AdminPanel';
import { X, Calculator, Lock, ShieldCheck, ArrowLeft } from 'lucide-react';

// View State — supports direct /admin route without login gate
export function App() {
  // App State
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // View State
  const [currentView, setCurrentView] = useState<'home' | 'admin'>(() =>
    typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/admin'
      ? 'admin'
      : 'home'
  );

  // Modals state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isDbModalOpen, setIsDbModalOpen] = useState<boolean>(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState<boolean>(false);
  const [preselectedQuoteModel, setPreselectedQuoteModel] = useState<string>('');

  // Supabase Health
  const [dbStatus, setDbStatus] = useState<SupabaseStatus>({
    connected: false,
    hasTables: false,
    message: 'Initializing connection...',
  });

  // User Profile from Supabase OAuth
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authCallbackError, setAuthCallbackError] = useState<string | null>(null);

  // PWA Install State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [canInstallPwa, setCanInstallPwa] = useState<boolean>(false);
  const [showPwaBanner, setShowPwaBanner] = useState<boolean>(false);

  const [adminAuthed, setAdminAuthed] = useState<boolean>(false);
  const [adminIdInput, setAdminIdInput] = useState('');
  const [adminPassInput, setAdminPassInput] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');

  // Only show admin UI shortcuts when authenticated as Admin
  const isAdmin = adminAuthed;

  const navigateToView = (view: 'home' | 'admin') => {
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      const targetPath = view === 'admin' ? '/admin' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  };

  // Load Data from Supabase
  const loadData = async () => {
    const status = await checkSupabaseHealth();
    setDbStatus(status);

    const settingsRes = await fetchSiteSettings();
    setSettings(settingsRes.settings);
    if (settingsRes.settings.name) {
      document.title = `${settingsRes.settings.name} | Remote 3D Printing`;
    }

    const categoriesRes = await fetchCategories();
    setCategories(categoriesRes.categories);

    const productsRes = await fetchProducts(selectedCategory);
    setProducts(productsRes.products);
  };

  useEffect(() => {
    loadData();

    const syncUserProfile = (session: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']) => {
      if (!session?.user) {
        setUserProfile(null);
        setAdminAuthed(false);
        return;
      }

      setIsAuthModalOpen(false);
      const baseProfile = toUserProfile(session.user);
      setUserProfile(baseProfile);

      void fetchCurrentUserRecord(session.user.id).then((record) => {
        if (!record) return;
        setUserProfile((prev) =>
          prev && prev.id === session.user.id
            ? {
                ...prev,
                name: record.full_name || prev.name,
                avatar_url: record.avatar_url || prev.avatar_url,
                role: record.role || prev.role,
              }
            : prev
        );
      });
    };

    const verifyAdminAccess = () => {
      void isPrintHubAdmin().then((authorized) => {
        setAdminAuthed(authorized);
        setUserProfile((prev) => (prev ? { ...prev, role: authorized ? 'admin' : 'customer' } : prev));
      }).catch((error: unknown) => {
        setAdminAuthed(false);
        setUserProfile((prev) => (prev ? { ...prev, role: 'customer' } : prev));
        console.error('Unable to verify admin access:', error);
      });
    };

    const initAuth = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const oauthError =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error');

      if (oauthError) {
        setAuthCallbackError(oauthError);
        window.history.replaceState({}, '', window.location.pathname);
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        syncUserProfile(session);
        verifyAdminAccess();
        if (searchParams.has('code') || hashParams.has('access_token')) {
          window.history.replaceState({}, '', window.location.pathname);
        }
        return;
      }

      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      if (accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) {
          setAuthCallbackError(error.message);
        } else if (data.session?.user) {
          syncUserProfile(data.session);
          verifyAdminAccess();
        }
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }

      const authCode = searchParams.get('code');
      if (authCode) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(authCode);
        if (error) {
          setAuthCallbackError(error.message);
        } else if (data.session?.user) {
          syncUserProfile(data.session);
          verifyAdminAccess();
        }
        window.history.replaceState({}, '', window.location.pathname);
      }
    };

    void initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        syncUserProfile(session);
        window.setTimeout(verifyAdminAccess, 0);
      } else if (event === 'SIGNED_OUT') {
        syncUserProfile(null);
        navigateToView('home');
      }
    });

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstallPwa(true);
      setShowPwaBanner(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    const handlePopState = () => {
      const isAdminPath = window.location.pathname.replace(/\/+$/, '') === '/admin';
      setCurrentView(isAdminPath ? 'admin' : 'home');
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    fetchProducts(selectedCategory).then((res) => {
      setProducts(res.products);
    });
  }, [selectedCategory]);

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setShowPwaBanner(false);
      setDeferredPrompt(null);
    } else {
      alert('To install, tap "Share" or the browser menu icon and select "Add to Home Screen"');
    }
  };

  const handleOrderProduct = (product: Product) => {
    setPreselectedQuoteModel(product.name);
    setIsQuoteModalOpen(true);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAdminAuthed(false);
    setUserProfile(null);
    navigateToView('home');
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!IS_SUPABASE_CONFIGURED) {
      setAdminLoginError('Admin sign-in is unavailable until Supabase is configured.');
      return;
    }

    setAdminLoginError('');
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: adminIdInput.trim().toLowerCase(),
        password: adminPassInput,
      });
      if (error) {
        setAdminLoginError('Invalid email or password.');
        return;
      }

      if (await isPrintHubAdmin()) {
        setAdminAuthed(true);
        navigateToView('admin');
      } else {
        await supabase.auth.signOut();
        setAdminLoginError('This account is not authorized to access the admin panel.');
      }
    } catch (error) {
      await supabase.auth.signOut();
      setAdminLoginError(error instanceof Error ? error.message : 'Unable to verify admin access.');
    } finally {
      setAdminPassInput('');
    }
  };

  // Admin panel view: when admin logs in, render ONLY AdminPanel until Sign Out
  if (currentView === 'admin' || adminAuthed) {
    if (!adminAuthed) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
          <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h2 className="font-extrabold text-base text-slate-900">Admin Login</h2>
                  <p className="text-[11px] text-slate-500">The One Print Hub</p>
                </div>
              </div>
              <button
                onClick={() => navigateToView('home')}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                title="Back to Store"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            {adminLoginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {adminLoginError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Admin email</label>
                <input
                  type="email"
                  required
                  value={adminIdInput}
                  onChange={(e) => setAdminIdInput(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={adminPassInput}
                  onChange={(e) => setAdminPassInput(e.target.value)}
                  placeholder="Enter Password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-md cursor-pointer transition"
              >
                <Lock className="w-4 h-4 text-white" />
                <span className="text-white">Sign In to Admin Panel</span>
              </button>
            </form>
          </div>
        </div>
      );
    }

    return (
      <AdminPanel
        settings={settings}
        categories={categories}
        products={products}
        dbStatus={dbStatus}
        userProfile={userProfile || { id: 'admin', name: 'Admin' }}
        onBack={handleLogout}
        onLogout={handleLogout}
        onRefresh={loadData}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-slate-900 font-sans">
      {authCallbackError && (
        <div className="bg-red-600 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-3">
          <span>Sign-in error: {authCallbackError}</span>
          <button
            onClick={() => setAuthCallbackError(null)}
            className="px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      {/* Main The One Print Hub Interface */}
      <TheOnePrintApp
        settings={settings}
        categories={categories}
        products={products}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        userProfile={userProfile}
        isAdmin={isAdmin}
        dbStatus={dbStatus}
        canInstallPwa={canInstallPwa}
        onInstallPwa={handleInstallPwa}
        onOpenAuthModal={() => {
          if (!userProfile) setIsAuthModalOpen(true);
        }}
        onOpenDbModal={() => setIsDbModalOpen(true)}
        onOpenAdmin={() => navigateToView('admin')}
        onLogout={handleLogout}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onOrderProduct={handleOrderProduct}
      />

      {/* Product Detail Modal */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onOrder={handleOrderProduct}
        whatsappNumber={settings.whatsapp}
      />

      {/* Instant 3D Print Quote Calculator Modal */}
      {isQuoteModalOpen && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Calculator className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Instant 3D Print Quote Calculator</h3>
                  <p className="text-xs text-slate-500">High-speed precision print quotation</p>
                </div>
              </div>
              <button
                onClick={() => setIsQuoteModalOpen(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <QuoteCalculator
              categories={categories}
              whatsappNumber={settings.whatsapp}
              orderFormUrl={settings.order_form_url}
              preselectedProduct={preselectedQuoteModel}
              userEmail={userProfile?.email}
            />
          </div>
        </div>
      )}

      {/* Supabase OAuth & Email Auth Modal (disabled while a user is signed in) */}
      <AuthModal
        isOpen={isAuthModalOpen && !userProfile}
        onClose={() => setIsAuthModalOpen(false)}
        onSignIn={(profile) => {
          setUserProfile(profile);
          void isPrintHubAdmin()
            .then((authorized) => {
              setAdminAuthed(authorized);
              setUserProfile((prev) => (prev ? { ...prev, role: authorized ? 'admin' : 'customer' } : prev));
            })
            .catch(() => {
              setAdminAuthed(false);
            });
        }}
      />

      {/* Supabase Database Health & Setup Modal */}
      <SupabaseModal
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
        status={dbStatus}
        onRefresh={loadData}
      />

      {/* PWA Install Banner */}
      <PWAInstallBanner
        isOpen={showPwaBanner}
        onInstall={handleInstallPwa}
        onDismiss={() => setShowPwaBanner(false)}
      />
    </div>
  );
}

export default App;