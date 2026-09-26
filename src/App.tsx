import { useEffect, useState } from 'react';
import { supabase, fetchSiteSettings, fetchCategories, fetchProducts, checkSupabaseHealth, SupabaseStatus } from './lib/supabase';
import { SiteSettings, Category, Product, UserProfile } from './types';
import { DEFAULT_SITE_SETTINGS, DEFAULT_CATEGORIES, DEFAULT_PRODUCTS } from './lib/defaultData';

import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { InstagramHighlights } from './components/InstagramHighlights';
import { ProductCatalog } from './components/ProductCatalog';
import { QuoteCalculator } from './components/QuoteCalculator';
import { AppDownloadSection } from './components/AppDownloadSection';
import { ProductModal } from './components/ProductModal';
import { AuthModal } from './components/AuthModal';
import { SupabaseModal } from './components/SupabaseModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { Footer } from './components/Footer';
import { AdminPanel } from './components/AdminPanel';

// Admin emails — can be managed via Supabase user_metadata in production
const ADMIN_EMAILS = ['admin@theoneprinthub.com', 'gunit@theoneprinthub.com'];

export function App() {
  // App State
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // View State
  const [currentView, setCurrentView] = useState<'home' | 'admin'>('home');

  // Modals state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isDbModalOpen, setIsDbModalOpen] = useState<boolean>(false);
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

  // Check if user is admin
  const isAdmin = userProfile?.email ? ADMIN_EMAILS.includes(userProfile.email) : false;

  // Load Data from Supabase
  const loadData = async () => {
    const status = await checkSupabaseHealth();
    setDbStatus(status);

    const settingsRes = await fetchSiteSettings();
    setSettings(settingsRes.settings);
    if (settingsRes.settings.name) {
      document.title = `${settingsRes.settings.name} | Custom 3D Printing`;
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
      setShowPwaBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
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
      const el = document.getElementById('pwa-download');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOrderProduct = (product: Product) => {
    setPreselectedQuoteModel(product.name);
    const quoteSection = document.getElementById('custom-quote');
    if (quoteSection) quoteSection.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUserProfile(null);
    setCurrentView('home');
  };

  // Admin panel view
  if (currentView === 'admin' && isAdmin) {
    return (
      <AdminPanel
        settings={settings}
        categories={categories}
        products={products}
        dbStatus={dbStatus}
        userProfile={userProfile!}
        onBack={() => setCurrentView('home')}
        onLogout={handleLogout}
        onRefresh={loadData}
      />
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans">
      <Header
        settings={settings}
        userProfile={userProfile}
        isAdmin={isAdmin}
        canInstallPwa={canInstallPwa}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onInstallPwa={handleInstallPwa}
        onOpenAdmin={() => setCurrentView('admin')}
        onLogout={handleLogout}
      />

      <Hero
        settings={settings}
        onExploreClick={() => {
          const el = document.getElementById('catalog');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        onRequestQuoteClick={() => {
          const el = document.getElementById('custom-quote');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <InstagramHighlights
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        isDbConnected={dbStatus.connected}
      />

      <ProductCatalog
        products={products}
        selectedCategory={selectedCategory}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onOrderProduct={handleOrderProduct}
      />

      <QuoteCalculator
        categories={categories}
        whatsappNumber={settings.whatsapp}
        orderFormUrl={settings.order_form_url}
        preselectedProduct={preselectedQuoteModel}
        userEmail={userProfile?.email}
      />

      <AppDownloadSection
        onInstallPwa={handleInstallPwa}
        canInstallPwa={canInstallPwa}
      />

      <Footer
        settings={settings}
        onOpenDbModal={() => setIsDbModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        isLoggedIn={!!userProfile}
      />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onOrder={handleOrderProduct}
        whatsappNumber={settings.whatsapp}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => setIsAuthModalOpen(false)}
      />

      <SupabaseModal
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
        status={dbStatus}
        onRefresh={loadData}
      />

      <PWAInstallBanner
        isOpen={showPwaBanner}
        onInstall={handleInstallPwa}
        onDismiss={() => setShowPwaBanner(false)}
      />
    </div>
  );
}

export default App;
