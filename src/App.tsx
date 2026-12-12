import { useEffect, useState } from 'react';
import { supabase, fetchSiteSettings, fetchCategories, fetchProducts, checkSupabaseHealth, SupabaseStatus } from './lib/supabase';
import { SiteSettings, Category, Product, UserProfile } from './types';
import { DEFAULT_SITE_SETTINGS, DEFAULT_CATEGORIES, DEFAULT_PRODUCTS } from './lib/defaultData';

import { TheOnePrintApp } from './components/TheOnePrintApp';
import { QuoteCalculator } from './components/QuoteCalculator';
import { ProductModal } from './components/ProductModal';
import { AuthModal } from './components/AuthModal';
import { SupabaseModal } from './components/SupabaseModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { AdminPanel } from './components/AdminPanel';
import { X, Calculator } from 'lucide-react';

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

  // PWA Install State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [canInstallPwa, setCanInstallPwa] = useState<boolean>(false);
  const [showPwaBanner, setShowPwaBanner] = useState<boolean>(false);

  // Direct admin access enabled (no JWT/email gate)
  const isAdmin = true;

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

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUserProfile({
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0],
          avatar_url: session.user.user_metadata?.avatar_url,
          provider: session.user.app_metadata?.provider,
        });
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setIsAuthModalOpen(false);
        setUserProfile({
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0],
          avatar_url: session.user.user_metadata?.avatar_url,
          provider: session.user.app_metadata?.provider,
        });
      } else {
        setUserProfile(null);
        setCurrentView('home');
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
    setUserProfile(null);
    setCurrentView('home');
  };

  // Admin panel view (direct /admin access)
  if (currentView === 'admin') {
    return (
      <AdminPanel
        settings={settings}
        categories={categories}
        products={products}
        dbStatus={dbStatus}
        userProfile={userProfile || { id: 'admin', name: 'Admin', email: 'admin@theoneprinthub.com' }}
        onBack={() => navigateToView('home')}
        onLogout={handleLogout}
        onRefresh={loadData}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-slate-900 font-sans">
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
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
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

      {/* Supabase OAuth & Email Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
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