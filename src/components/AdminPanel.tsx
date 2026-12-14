import React, { useEffect, useState } from 'react';
import { SiteSettings, Category, Product, UserProfile } from '../types';
import { DynamicOrder } from '../lib/dynamicStore';
import { fetchCustomerOrders, SupabaseStatus, supabase, updatePrintHubOrderStatus, uploadProductImage } from '../lib/supabase';
import {
  ArrowLeft, Package, Tag, Settings, Activity, LogOut,
  Plus, Pencil, Trash2, Save, X, RefreshCw, Database,
  Image, ChevronDown, Copy
} from 'lucide-react';

interface AdminPanelProps {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  dbStatus: SupabaseStatus;
  userProfile: UserProfile;
  onBack: () => void;
  onLogout: () => void;
  onRefresh: () => void;
}

type AdminTab = 'overview' | 'orders' | 'products' | 'categories' | 'settings';

const FILAMENT_TYPES = ['PLA', 'ABS', 'PETG', 'TPU', 'ASA', 'PC', 'Nylon', 'Resin'];
const LAYER_HEIGHTS = ['0.08mm', '0.1mm', '0.12mm', '0.16mm', '0.2mm', '0.28mm', '0.3mm'];
const ORDER_STATUSES: DynamicOrder['orderStatus'][] = [
  'Order Placed', 'In 3D Print Queue', 'Printing', 'Quality Check', 'Dispatched', 'Delivered', 'Cancelled',
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  settings,
  categories,
  products,
  dbStatus,
  userProfile,
  onBack,
  onLogout,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [orders, setOrders] = useState<DynamicOrder[]>([]);

  // Product form state
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);

  // Category form state
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  // Settings form
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleCopyUserId = async () => {
    try {
      await navigator.clipboard.writeText(userProfile.id);
      showFeedback('success', 'User ID copied.');
    } catch {
      showFeedback('error', 'Could not copy the ID. Open My Account to view it.');
    }
  };

  useEffect(() => {
    if (activeTab !== 'orders') return;
    let active = true;
    setLoading(true);
    fetchCustomerOrders()
      .then((loadedOrders) => {
        if (active) setOrders(loadedOrders);
      })
      .catch((err: unknown) => {
        if (active) showFeedback('error', err instanceof Error ? err.message : 'Could not load orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const handleUpdateOrderStatus = async (orderId: string, status: DynamicOrder['orderStatus']) => {
    setLoading(true);
    try {
      await updatePrintHubOrderStatus(orderId, status);
      setOrders((current) => current.map((order) => order.id === orderId ? { ...order, orderStatus: status } : order));
      showFeedback('success', 'Order status updated.');
    } catch (err: unknown) {
      showFeedback('error', err instanceof Error ? err.message : 'Could not update order.');
    } finally {
      setLoading(false);
    }
  };

  const handleProductImageUpload = async (file?: File) => {
    if (!file) return;
    setLoading(true);
    try {
      const imageUrl = await uploadProductImage(file);
      setEditingProduct((current) => current ? { ...current, image_url: imageUrl } : current);
      showFeedback('success', 'Product image uploaded. Save the product to publish it.');
    } catch (err: unknown) {
      showFeedback('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setLoading(false);
    }
  };

  // ── Product CRUD ──────────────────────────────────────────────────────────

  const handleSaveProduct = async () => {
    if (!editingProduct?.name || !editingProduct?.category_slug) {
      showFeedback('error', 'Product name and category are required.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: editingProduct.name,
        description: editingProduct.description || '',
        category_slug: editingProduct.category_slug,
        image_url: editingProduct.image_url || '',
        price_inr: editingProduct.price_inr || 0,
        print_time: editingProduct.print_time || '4h',
        filament_type: editingProduct.filament_type || 'PLA',
        infill_percentage: editingProduct.infill_percentage || 20,
        layer_height: editingProduct.layer_height || '0.2mm',
        tags: editingProduct.tags || [],
        is_featured: editingProduct.is_featured || false,
        download_available: editingProduct.download_available || false,
      };

      if (editingProduct.id) {
        const { error } = await supabase.from('products').update(payload).eq('id', editingProduct.id);
        if (error) throw error;
        showFeedback('success', `Product "${payload.name}" updated successfully!`);
      } else {
        const { error } = await supabase.from('products').insert([payload]);
        if (error) throw error;
        showFeedback('success', `Product "${payload.name}" saved!`);
      }

      setShowProductForm(false);
      setEditingProduct(null);
      onRefresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      showFeedback('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('products').delete().eq('id', product.id);
      if (error) throw error;
      showFeedback('success', `"${product.name}" deleted.`);
      onRefresh();
    } catch (err: unknown) {
      showFeedback('error', err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setLoading(false);
    }
  };

  // ── Category CRUD ─────────────────────────────────────────────────────────

  const handleSaveCategory = async () => {
    if (!editingCategory?.name || !editingCategory?.slug) {
      showFeedback('error', 'Category name and slug are required.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: editingCategory.name,
        slug: editingCategory.slug,
        icon: editingCategory.icon || '📦',
        description: editingCategory.description || '',
        display_order: editingCategory.display_order || 99,
      };

      if (editingCategory.id) {
        const { error } = await supabase.from('categories').update(payload).eq('id', editingCategory.id);
        if (error) throw error;
        showFeedback('success', `Category "${payload.name}" updated!`);
      } else {
        const { error } = await supabase.from('categories').insert([payload]);
        if (error) throw error;
        showFeedback('success', `Category "${payload.name}" added!`);
      }

      setShowCategoryForm(false);
      setEditingCategory(null);
      onRefresh();
    } catch (err: unknown) {
      showFeedback('error', err instanceof Error ? err.message : 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('categories').delete().eq('id', cat.id);
      if (error) throw error;
      showFeedback('success', `Category "${cat.name}" deleted.`);
      onRefresh();
    } catch (err: unknown) {
      showFeedback('error', err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setLoading(false);
    }
  };

  // ── Site Settings Save ────────────────────────────────────────────────────

  const handleSaveSettings = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('site_settings')
        .upsert([{ key: 'site_info', value: settingsForm }]);
      if (error) throw error;
      showFeedback('success', 'Site settings saved!');
      onRefresh();
    } catch (err: unknown) {
      showFeedback('error', err instanceof Error ? err.message : 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  // ── Styles ────────────────────────────────────────────────────────────────

  const panelBg: React.CSSProperties = {
    minHeight: '100vh',
    background: '#050507',
    color: '#f4f4f6',
    fontFamily: 'var(--font-main)',
    backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.03) 0%, transparent 50%)',
  };

  const sidebarStyle: React.CSSProperties = {
    width: '240px',
    flexShrink: 0,
    background: '#0a0a0d',
    borderRight: '1px solid #1e1e26',
    display: 'flex',
    flexDirection: 'column',
    padding: '0',
    minHeight: '100vh',
    position: 'sticky' as const,
    top: 0,
  };

  const tabBtnStyle = (active: boolean): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '11px 20px',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: active ? '#ffffff' : '#60606e',
    background: active ? '#13131a' : 'transparent',
    borderLeft: active ? '3px solid #ffffff' : '3px solid transparent',
    border: 'none',
    cursor: 'pointer',
    width: '100%',
    textAlign: 'left',
    transition: 'all 0.15s ease',
  });

  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: '#0d0d11',
    border: '1px solid #282834',
    borderRadius: '10px',
    padding: '10px 14px',
    fontSize: '0.85rem',
    color: '#f4f4f6',
    outline: 'none',
    fontFamily: 'inherit',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: '0.72rem',
    fontFamily: 'var(--font-mono)',
    color: '#9e9ea8',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    marginBottom: '6px',
    display: 'block',
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div style={panelBg}>
      {/* Top Bar */}
      <div style={{
        background: '#0a0a0d',
        borderBottom: '1px solid #1e1e26',
        padding: '0 24px',
        height: '60px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={onBack}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '6px 12px', borderRadius: '8px',
              background: '#131318', border: '1px solid #282834',
              color: '#9e9ea8', fontSize: '0.78rem', fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit'
            }}
          >
            <ArrowLeft style={{ width: '14px', height: '14px' }} />
            Back to Site
          </button>
          <div style={{ height: '24px', width: '1px', background: '#1e1e26' }} />
          <div>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1rem', color: '#fff' }}>
              Admin Dashboard
            </span>
            <span style={{
              marginLeft: '10px', fontSize: '0.6rem', fontFamily: 'var(--font-mono)',
              padding: '2px 7px', borderRadius: '4px', background: '#fff',
              color: '#000', fontWeight: 700
            }}>
              ADMIN
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* DB Status */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#9e9ea8'
          }}>
            <div style={{
              width: '7px', height: '7px', borderRadius: '50%',
              background: dbStatus.connected ? '#ffffff' : '#555562',
              boxShadow: dbStatus.connected ? '0 0 8px #fff' : 'none'
            }} />
            {dbStatus.connected ? 'LIVE' : 'OFFLINE'}
          </div>

          <button
            onClick={onRefresh}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '6px 10px', borderRadius: '8px',
              background: '#131318', border: '1px solid #282834',
              color: '#9e9ea8', fontSize: '0.78rem', cursor: 'pointer',
              fontFamily: 'inherit'
            }}
          >
            <RefreshCw style={{ width: '13px', height: '13px' }} />
            Sync
          </button>

          {/* User */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {userProfile.avatar_url ? (
              <img src={userProfile.avatar_url} alt="avatar"
                style={{ width: '28px', height: '28px', borderRadius: '50%' }} />
            ) : (
              <div style={{
                width: '28px', height: '28px', borderRadius: '50%',
                background: '#1e1e26', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: '#fff'
              }}>
                {(userProfile.name?.[0] || 'A').toUpperCase()}
              </div>
            )}
            <div style={{ display: 'grid', gap: '2px' }}>
              <span style={{ fontSize: '0.8rem', color: '#d1d1db' }}>
                {userProfile.name?.split(' ')[0] || userProfile.email}
              </span>
              <button
                type="button"
                onClick={() => { void handleCopyUserId(); }}
                title={`Copy full user ID: ${userProfile.id}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: '4px',
                  padding: 0, border: 0, background: 'transparent',
                  color: '#9e9ea8', fontSize: '0.62rem', fontFamily: 'var(--font-mono)',
                  cursor: 'pointer', textAlign: 'left'
                }}
              >
                ID {userProfile.id.slice(0, 8)}… <Copy style={{ width: '10px', height: '10px' }} />
              </button>
            </div>
          </div>

          <button
            onClick={onLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '6px 12px', borderRadius: '8px',
              background: 'transparent', border: '1px solid #282834',
              color: '#9e9ea8', fontSize: '0.78rem', cursor: 'pointer',
              fontFamily: 'inherit'
            }}
          >
            <LogOut style={{ width: '13px', height: '13px' }} />
            Sign Out
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div style={{
          padding: '12px 24px',
          background: feedback.type === 'success' ? '#0a0a0d' : '#0a0a0d',
          borderBottom: `1px solid ${feedback.type === 'success' ? '#3e3e50' : '#555562'}`,
          display: 'flex', alignItems: 'center', gap: '10px',
          fontSize: '0.82rem', fontFamily: 'var(--font-mono)',
          color: feedback.type === 'success' ? '#ffffff' : '#9e9ea8'
        }}>
          {feedback.type === 'success' ? '✓' : '✕'} {feedback.text}
        </div>
      )}

      <div style={{ display: 'flex' }}>
        {/* Sidebar */}
        <aside style={sidebarStyle}>
          <div style={{ padding: '20px 20px 12px', borderBottom: '1px solid #1e1e26' }}>
            <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: '#60606e', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Management
            </div>
          </div>

          <nav style={{ flex: 1, padding: '8px 0' }}>
            {[
              { id: 'overview', label: 'Overview', icon: <Activity style={{ width: '15px', height: '15px' }} /> },
              { id: 'orders', label: 'Orders', icon: <Package style={{ width: '15px', height: '15px' }} /> },
              { id: 'products', label: 'Products', icon: <Package style={{ width: '15px', height: '15px' }} /> },
              { id: 'categories', label: 'Categories', icon: <Tag style={{ width: '15px', height: '15px' }} /> },
              { id: 'settings', label: 'Site Settings', icon: <Settings style={{ width: '15px', height: '15px' }} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as AdminTab)}
                style={tabBtnStyle(activeTab === tab.id)}
              >
                {tab.icon}
                {tab.label}
                {tab.id === 'products' && (
                  <span style={{
                    marginLeft: 'auto', fontSize: '0.65rem', fontFamily: 'var(--font-mono)',
                    padding: '1px 6px', borderRadius: '4px',
                    background: '#1e1e26', color: '#9e9ea8'
                  }}>
                    {products.length}
                  </span>
                )}
                {tab.id === 'orders' && (
                  <span style={{
                    marginLeft: 'auto', fontSize: '0.65rem', fontFamily: 'var(--font-mono)',
                    padding: '1px 6px', borderRadius: '4px',
                    background: '#1e1e26', color: '#9e9ea8'
                  }}>
                    {orders.length}
                  </span>
                )}
                {tab.id === 'categories' && (
                  <span style={{
                    marginLeft: 'auto', fontSize: '0.65rem', fontFamily: 'var(--font-mono)',
                    padding: '1px 6px', borderRadius: '4px',
                    background: '#1e1e26', color: '#9e9ea8'
                  }}>
                    {categories.length}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div style={{ padding: '16px 20px', borderTop: '1px solid #1e1e26' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
              <Database style={{ width: '12px', height: '12px', color: '#60606e' }} />
              <span style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: '#60606e' }}>
                CLOUD SYNC
              </span>
            </div>
            <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', color: dbStatus.connected ? '#ffffff' : '#555562' }}>
              {dbStatus.connected ? '● Connected' : '○ Disconnected'}
            </div>
            {dbStatus.hasTables && (
              <div style={{ fontSize: '0.6rem', fontFamily: 'var(--font-mono)', color: '#60606e', marginTop: '2px' }}>
                Tables ready
              </div>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, padding: '28px', overflowX: 'auto' }}>

          {/* ── OVERVIEW ─────────────────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 900, color: '#fff', marginBottom: '6px' }}>
                Overview
              </h1>
              <p style={{ fontSize: '0.82rem', color: '#60606e', fontFamily: 'var(--font-mono)', marginBottom: '28px' }}>
                Welcome back, {userProfile.name || userProfile.email}. Here's your studio at a glance.
              </p>

              {/* Stat Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '32px' }}>
                {[
                  { label: 'Total Products', value: products.length, icon: <Package style={{ width: '20px', height: '20px' }} /> },
                  { label: 'Categories', value: categories.length, icon: <Tag style={{ width: '20px', height: '20px' }} /> },
                  { label: 'Featured Items', value: products.filter(p => p.is_featured).length, icon: <Activity style={{ width: '20px', height: '20px' }} /> },
                  { label: 'With Downloads', value: products.filter(p => p.download_available).length, icon: <Image style={{ width: '20px', height: '20px' }} /> },
                ].map((stat) => (
                  <div key={stat.label} style={{
                    background: '#0d0d11',
                    border: '1px solid #1e1e26',
                    borderRadius: '14px',
                    padding: '20px',
                  }}>
                    <div style={{ color: '#60606e', marginBottom: '12px' }}>{stat.icon}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem', fontWeight: 800, color: '#fff' }}>
                      {stat.value}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#60606e', fontFamily: 'var(--font-mono)', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Actions */}
              <div style={{ marginBottom: '28px' }}>
                <h2 style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#60606e', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '14px' }}>
                  Quick Actions
                </h2>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => { setActiveTab('products'); setEditingProduct({}); setShowProductForm(true); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      padding: '10px 18px', borderRadius: '10px',
                      background: '#ffffff', color: '#000', fontWeight: 700,
                      fontSize: '0.82rem', border: 'none', cursor: 'pointer',
                      fontFamily: 'inherit'
                    }}
                  >
                    <Plus style={{ width: '14px', height: '14px' }} />
                    Add New Product
                  </button>
                  <button
                    onClick={() => { setActiveTab('categories'); setEditingCategory({}); setShowCategoryForm(true); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      padding: '10px 18px', borderRadius: '10px',
                      background: '#0d0d11', color: '#fff', fontWeight: 600,
                      fontSize: '0.82rem', border: '1px solid #282834', cursor: 'pointer',
                      fontFamily: 'inherit'
                    }}
                  >
                    <Plus style={{ width: '14px', height: '14px' }} />
                    Add Category
                  </button>
                  <button
                    onClick={() => setActiveTab('settings')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      padding: '10px 18px', borderRadius: '10px',
                      background: '#0d0d11', color: '#fff', fontWeight: 600,
                      fontSize: '0.82rem', border: '1px solid #282834', cursor: 'pointer',
                      fontFamily: 'inherit'
                    }}
                  >
                    <Settings style={{ width: '14px', height: '14px' }} />
                    Edit Site Settings
                  </button>
                </div>
              </div>

              {/* Recent Products */}
              <div>
                <h2 style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#60606e', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '14px' }}>
                  Recent Products
                </h2>
                <div style={{ background: '#0a0a0d', border: '1px solid #1e1e26', borderRadius: '12px', overflow: 'hidden' }}>
                  {products.slice(0, 5).map((p, i) => (
                    <div key={p.id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px',
                      borderBottom: i < 4 ? '1px solid #111116' : 'none',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.name} style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover', background: '#1a1a22' }} />
                        ) : (
                          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#1a1a22', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Package style={{ width: '16px', height: '16px', color: '#60606e' }} />
                          </div>
                        )}
                        <div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>{p.name}</div>
                          <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: '#60606e' }}>
                            {p.category_slug} · ₹{p.price_inr}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {p.is_featured && (
                          <span style={{ fontSize: '0.6rem', fontFamily: 'var(--font-mono)', padding: '2px 6px', borderRadius: '4px', background: '#1e1e26', color: '#9e9ea8' }}>
                            FEATURED
                          </span>
                        )}
                        <button
                          onClick={() => { setEditingProduct(p); setShowProductForm(true); setActiveTab('products'); }}
                          style={{ padding: '5px', borderRadius: '7px', background: '#1a1a22', border: '1px solid #282834', color: '#9e9ea8', cursor: 'pointer', display: 'flex' }}
                        >
                          <Pencil style={{ width: '12px', height: '12px' }} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── PRODUCTS ─────────────────────────────────────────────────── */}
          {activeTab === 'products' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 900, color: '#fff' }}>
                    Products
                  </h1>
                  <p style={{ fontSize: '0.78rem', color: '#60606e', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
                    {products.length} items • {dbStatus.connected ? 'Cloud Synced' : 'Local Data'}
                  </p>
                </div>
                <button
                  onClick={() => { setEditingProduct({}); setShowProductForm(true); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '7px',
                    padding: '9px 16px', borderRadius: '10px',
                    background: '#ffffff', color: '#000', fontWeight: 700,
                    fontSize: '0.82rem', border: 'none', cursor: 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  <Plus style={{ width: '14px', height: '14px' }} />
                  Add Product
                </button>
              </div>

              {/* Product Form */}
              {showProductForm && editingProduct !== null && (
                <div style={{
                  background: '#0d0d11',
                  border: '1px solid #282834',
                  borderRadius: '16px',
                  padding: '24px',
                  marginBottom: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.05rem', color: '#fff' }}>
                      {editingProduct.id ? 'Edit Product' : 'New Product'}
                    </h3>
                    <button
                      onClick={() => { setShowProductForm(false); setEditingProduct(null); }}
                      style={{ padding: '5px', borderRadius: '7px', background: '#1a1a22', border: '1px solid #282834', color: '#9e9ea8', cursor: 'pointer', display: 'flex' }}
                    >
                      <X style={{ width: '14px', height: '14px' }} />
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                    {/* Name */}
                    <div>
                      <label style={labelStyle}>Product Name *</label>
                      <input
                        style={inputStyle}
                        value={editingProduct.name || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        placeholder="e.g. Gym Kettlebell"
                      />
                    </div>

                    {/* Category */}
                    <div>
                      <label style={labelStyle}>Category *</label>
                      <div style={{ position: 'relative' }}>
                        <select
                          style={{ ...inputStyle, appearance: 'none', cursor: 'pointer' }}
                          value={editingProduct.category_slug || ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, category_slug: e.target.value })}
                        >
                          <option value="">Select Category</option>
                          {categories.map((c) => (
                            <option key={c.slug} value={c.slug}>{c.name}</option>
                          ))}
                        </select>
                        <ChevronDown style={{ width: '14px', height: '14px', position: 'absolute', right: '12px', top: '12px', color: '#60606e', pointerEvents: 'none' }} />
                      </div>
                    </div>

                    {/* Price */}
                    <div>
                      <label style={labelStyle}>Price (₹ INR)</label>
                      <input
                        style={inputStyle}
                        type="number"
                        value={editingProduct.price_inr || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, price_inr: Number(e.target.value) })}
                        placeholder="0"
                      />
                    </div>

                    {/* Filament */}
                    <div>
                      <label style={labelStyle}>Filament Type</label>
                      <div style={{ position: 'relative' }}>
                        <select
                          style={{ ...inputStyle, appearance: 'none', cursor: 'pointer' }}
                          value={editingProduct.filament_type || 'PLA'}
                          onChange={(e) => setEditingProduct({ ...editingProduct, filament_type: e.target.value })}
                        >
                          {FILAMENT_TYPES.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                        <ChevronDown style={{ width: '14px', height: '14px', position: 'absolute', right: '12px', top: '12px', color: '#60606e', pointerEvents: 'none' }} />
                      </div>
                    </div>

                    {/* Layer Height */}
                    <div>
                      <label style={labelStyle}>Layer Height</label>
                      <div style={{ position: 'relative' }}>
                        <select
                          style={{ ...inputStyle, appearance: 'none', cursor: 'pointer' }}
                          value={editingProduct.layer_height || '0.2mm'}
                          onChange={(e) => setEditingProduct({ ...editingProduct, layer_height: e.target.value })}
                        >
                          {LAYER_HEIGHTS.map((l) => <option key={l} value={l}>{l}</option>)}
                        </select>
                        <ChevronDown style={{ width: '14px', height: '14px', position: 'absolute', right: '12px', top: '12px', color: '#60606e', pointerEvents: 'none' }} />
                      </div>
                    </div>

                    {/* Infill */}
                    <div>
                      <label style={labelStyle}>Infill % ({editingProduct.infill_percentage || 20}%)</label>
                      <input
                        style={inputStyle}
                        type="range"
                        min="5"
                        max="100"
                        step="5"
                        value={editingProduct.infill_percentage || 20}
                        onChange={(e) => setEditingProduct({ ...editingProduct, infill_percentage: Number(e.target.value) })}
                      />
                    </div>

                    {/* Print Time */}
                    <div>
                      <label style={labelStyle}>Print Time</label>
                      <input
                        style={inputStyle}
                        value={editingProduct.print_time || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, print_time: e.target.value })}
                        placeholder="e.g. 4h 30m"
                      />
                    </div>

                    {/* Image URL and Storage upload */}
                    <div>
                      <label style={labelStyle}>Product Image (JPG, PNG, or WebP; max 5 MB)</label>
                      <input
                        style={{ ...inputStyle, marginBottom: '8px' }}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={loading}
                        onChange={(e) => {
                          void handleProductImageUpload(e.target.files?.[0]);
                          e.currentTarget.value = '';
                        }}
                      />
                      <label style={labelStyle}>Or use an existing image URL</label>
                      <input
                        style={inputStyle}
                        value={editingProduct.image_url || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, image_url: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  {/* Description */}
                  <div style={{ marginTop: '16px' }}>
                    <label style={labelStyle}>Description</label>
                    <textarea
                      style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }}
                      value={editingProduct.description || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                      placeholder="Describe the product..."
                    />
                  </div>

                  {/* Toggles */}
                  <div style={{ display: 'flex', gap: '20px', marginTop: '16px', flexWrap: 'wrap' }}>
                    {[
                      { key: 'is_featured', label: 'Featured Product' },
                      { key: 'download_available', label: 'Download Available' },
                    ].map(({ key, label }) => (
                      <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.82rem', color: '#9e9ea8' }}>
                        <input
                          type="checkbox"
                          checked={!!(editingProduct as Record<string, unknown>)[key]}
                          onChange={(e) => setEditingProduct({ ...editingProduct, [key]: e.target.checked })}
                          style={{ width: '16px', height: '16px', accentColor: '#fff' }}
                        />
                        {label}
                      </label>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <button
                      onClick={handleSaveProduct}
                      disabled={loading}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '7px',
                        padding: '10px 20px', borderRadius: '10px',
                        background: '#ffffff', color: '#000', fontWeight: 700,
                        fontSize: '0.85rem', border: 'none', cursor: 'pointer',
                        fontFamily: 'inherit', opacity: loading ? 0.6 : 1
                      }}
                    >
                      <Save style={{ width: '14px', height: '14px' }} />
                      {loading ? 'Saving...' : 'Save Product'}
                    </button>
                    <button
                      onClick={() => { setShowProductForm(false); setEditingProduct(null); }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '7px',
                        padding: '10px 20px', borderRadius: '10px',
                        background: '#0d0d11', color: '#9e9ea8', fontWeight: 600,
                        fontSize: '0.85rem', border: '1px solid #282834', cursor: 'pointer',
                        fontFamily: 'inherit'
                      }}
                    >
                      <X style={{ width: '14px', height: '14px' }} />
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Product List */}
              <div style={{ background: '#0a0a0d', border: '1px solid #1e1e26', borderRadius: '14px', overflow: 'hidden' }}>
                {/* Table Header */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr 1fr 1fr auto',
                  padding: '10px 16px',
                  borderBottom: '1px solid #1e1e26',
                  fontSize: '0.65rem',
                  fontFamily: 'var(--font-mono)',
                  color: '#60606e',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  gap: '8px',
                }}>
                  <div>Product</div>
                  <div>Category</div>
                  <div>Price</div>
                  <div>Filament</div>
                  <div>Actions</div>
                </div>

                {products.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#60606e', fontSize: '0.85rem' }}>
                    No products yet. Add your first product!
                  </div>
                ) : products.map((p, i) => (
                  <div key={p.id} style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1fr 1fr 1fr auto',
                    padding: '12px 16px',
                    borderBottom: i < products.length - 1 ? '1px solid #0d0d11' : 'none',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'background 0.15s',
                  }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#0d0d11')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} style={{ width: '38px', height: '38px', borderRadius: '8px', objectFit: 'cover', background: '#1a1a22', flexShrink: 0 }} />
                      ) : (
                        <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: '#1a1a22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Package style={{ width: '16px', height: '16px', color: '#60606e' }} />
                        </div>
                      )}
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>{p.name}</div>
                        <div style={{ display: 'flex', gap: '6px', marginTop: '3px' }}>
                          {p.is_featured && (
                            <span style={{ fontSize: '0.58rem', fontFamily: 'var(--font-mono)', padding: '1px 5px', borderRadius: '3px', background: '#1e1e26', color: '#9e9ea8' }}>★ FEATURED</span>
                          )}
                          {p.download_available && (
                            <span style={{ fontSize: '0.58rem', fontFamily: 'var(--font-mono)', padding: '1px 5px', borderRadius: '3px', background: '#1e1e26', color: '#9e9ea8' }}>↓ DL</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', color: '#9e9ea8' }}>{p.category_slug}</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff', fontFamily: 'var(--font-mono)' }}>₹{p.price_inr}</div>
                    <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#9e9ea8' }}>{p.filament_type}</div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={() => { setEditingProduct(p); setShowProductForm(true); }}
                        style={{ padding: '6px', borderRadius: '7px', background: '#1a1a22', border: '1px solid #282834', color: '#9e9ea8', cursor: 'pointer', display: 'flex' }}
                        title="Edit"
                      >
                        <Pencil style={{ width: '13px', height: '13px' }} />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p)}
                        style={{ padding: '6px', borderRadius: '7px', background: '#1a1a22', border: '1px solid #282834', color: '#9e9ea8', cursor: 'pointer', display: 'flex' }}
                        title="Delete"
                      >
                        <Trash2 style={{ width: '13px', height: '13px' }} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── ORDERS ───────────────────────────────────────────────────── */}
          {activeTab === 'orders' && (
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 900, color: '#fff' }}>
                Customer Orders
              </h1>
              <p style={{ fontSize: '0.78rem', color: '#60606e', fontFamily: 'var(--font-mono)', margin: '4px 0 24px' }}>
                COD orders saved in Supabase • Update status to show tracking progress
              </p>
              {orders.length === 0 ? (
                <div style={{ background: '#0d0d11', border: '1px solid #1e1e26', borderRadius: '12px', padding: '40px', textAlign: 'center', color: '#9e9ea8' }}>
                  {loading ? 'Loading orders…' : 'No customer orders yet.'}
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {orders.map((order) => (
                    <article key={order.id} style={{ background: '#0d0d11', border: '1px solid #1e1e26', borderRadius: '14px', padding: '18px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ color: '#fff', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                            {order.orderNumber || order.id}
                          </div>
                          <div style={{ color: '#80808d', fontSize: '0.72rem', marginTop: '4px' }}>
                            Track code: {order.trackingNumber} · {order.createdAt}
                          </div>
                        </div>
                        <div style={{ color: '#fff', fontWeight: 800 }}>₹{order.totalPrice.toLocaleString('en-IN')} · COD</div>
                      </div>
                      <div style={{ margin: '14px 0', color: '#d1d1db', fontSize: '0.82rem' }}>
                        {(order.items || []).map((item) => `${item.productName} × ${item.quantity} (${item.material})`).join(', ') || order.productName}
                      </div>
                      <div style={{ color: '#9e9ea8', fontSize: '0.75rem', lineHeight: 1.6 }}>
                        {order.shippingAddress.fullName} · {order.shippingAddress.phone}<br />
                        {order.shippingAddress.address}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
                        <label htmlFor={`order-status-${order.id}`} style={{ color: '#80808d', fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}>
                          ORDER STATUS
                        </label>
                        <select
                          id={`order-status-${order.id}`}
                          value={order.orderStatus}
                          disabled={loading}
                          onChange={(event) => {
                            void handleUpdateOrderStatus(order.id, event.target.value as DynamicOrder['orderStatus']);
                          }}
                          style={{ ...inputStyle, width: 'auto', minWidth: '190px' }}
                        >
                          {ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── CATEGORIES ───────────────────────────────────────────────── */}
          {activeTab === 'categories' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <div>
                  <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 900, color: '#fff' }}>
                    Categories
                  </h1>
                  <p style={{ fontSize: '0.78rem', color: '#60606e', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
                    {categories.length} categories (shown as Instagram story highlights)
                  </p>
                </div>
                <button
                  onClick={() => { setEditingCategory({}); setShowCategoryForm(true); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '7px',
                    padding: '9px 16px', borderRadius: '10px',
                    background: '#ffffff', color: '#000', fontWeight: 700,
                    fontSize: '0.82rem', border: 'none', cursor: 'pointer',
                    fontFamily: 'inherit'
                  }}
                >
                  <Plus style={{ width: '14px', height: '14px' }} />
                  Add Category
                </button>
              </div>

              {/* Category Form */}
              {showCategoryForm && editingCategory !== null && (
                <div style={{
                  background: '#0d0d11',
                  border: '1px solid #282834',
                  borderRadius: '16px',
                  padding: '24px',
                  marginBottom: '24px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1rem', color: '#fff' }}>
                      {editingCategory.id ? 'Edit Category' : 'New Category'}
                    </h3>
                    <button
                      onClick={() => { setShowCategoryForm(false); setEditingCategory(null); }}
                      style={{ padding: '5px', borderRadius: '7px', background: '#1a1a22', border: '1px solid #282834', color: '#9e9ea8', cursor: 'pointer', display: 'flex' }}
                    >
                      <X style={{ width: '14px', height: '14px' }} />
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    <div>
                      <label style={labelStyle}>Category Name *</label>
                      <input
                        style={inputStyle}
                        value={editingCategory.name || ''}
                        onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                        placeholder="e.g. Keychains"
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Slug * (URL-safe)</label>
                      <input
                        style={inputStyle}
                        value={editingCategory.slug || ''}
                        onChange={(e) => setEditingCategory({ ...editingCategory, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                        placeholder="e.g. keychains"
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Emoji Icon</label>
                      <input
                        style={inputStyle}
                        value={editingCategory.icon || ''}
                        onChange={(e) => setEditingCategory({ ...editingCategory, icon: e.target.value })}
                        placeholder="e.g. 🔑"
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Display Order</label>
                      <input
                        style={inputStyle}
                        type="number"
                        value={editingCategory.display_order || ''}
                        onChange={(e) => setEditingCategory({ ...editingCategory, display_order: Number(e.target.value) })}
                        placeholder="1"
                      />
                    </div>
                  </div>
                  <div style={{ marginTop: '16px' }}>
                    <label style={labelStyle}>Description</label>
                    <input
                      style={inputStyle}
                      value={editingCategory.description || ''}
                      onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })}
                      placeholder="Short description..."
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <button
                      onClick={handleSaveCategory}
                      disabled={loading}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '7px',
                        padding: '10px 20px', borderRadius: '10px',
                        background: '#ffffff', color: '#000', fontWeight: 700,
                        fontSize: '0.85rem', border: 'none', cursor: 'pointer',
                        fontFamily: 'inherit', opacity: loading ? 0.6 : 1
                      }}
                    >
                      <Save style={{ width: '14px', height: '14px' }} />
                      {loading ? 'Saving...' : 'Save Category'}
                    </button>
                    <button
                      onClick={() => { setShowCategoryForm(false); setEditingCategory(null); }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '7px',
                        padding: '10px 20px', borderRadius: '10px',
                        background: '#0d0d11', color: '#9e9ea8', fontWeight: 600,
                        fontSize: '0.85rem', border: '1px solid #282834', cursor: 'pointer',
                        fontFamily: 'inherit'
                      }}
                    >
                      <X style={{ width: '14px', height: '14px' }} />
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Category Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
                {categories.map((cat) => (
                  <div key={cat.id} style={{
                    background: '#0a0a0d',
                    border: '1px solid #1e1e26',
                    borderRadius: '14px',
                    padding: '16px',
                    position: 'relative',
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '10px' }}>{cat.icon}</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fff', marginBottom: '4px' }}>{cat.name}</div>
                    <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: '#60606e', marginBottom: '12px' }}>
                      /{cat.slug} · order: {cat.display_order}
                    </div>
                    {cat.description && (
                      <div style={{ fontSize: '0.75rem', color: '#9e9ea8', marginBottom: '12px' }}>{cat.description}</div>
                    )}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => { setEditingCategory(cat); setShowCategoryForm(true); }}
                        style={{
                          flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                          padding: '7px', borderRadius: '8px',
                          background: '#131318', border: '1px solid #282834',
                          color: '#9e9ea8', fontSize: '0.75rem', cursor: 'pointer',
                          fontFamily: 'inherit'
                        }}
                      >
                        <Pencil style={{ width: '12px', height: '12px' }} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat)}
                        style={{
                          padding: '7px 10px', borderRadius: '8px',
                          background: '#131318', border: '1px solid #282834',
                          color: '#9e9ea8', cursor: 'pointer', display: 'flex'
                        }}
                        title="Delete"
                      >
                        <Trash2 style={{ width: '12px', height: '12px' }} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── SETTINGS ─────────────────────────────────────────────────── */}
          {activeTab === 'settings' && (
            <div style={{ maxWidth: '680px' }}>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 900, color: '#fff', marginBottom: '6px' }}>
                Site Settings
              </h1>
              <p style={{ fontSize: '0.78rem', color: '#60606e', fontFamily: 'var(--font-mono)', marginBottom: '28px' }}>
                These settings are saved and dynamically update the website.
              </p>

              <div style={{ background: '#0a0a0d', border: '1px solid #1e1e26', borderRadius: '16px', padding: '24px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  {([
                    { key: 'name', label: 'Site Name' },
                    { key: 'location', label: 'Location' },
                    { key: 'badge', label: 'Badge Text' },
                    { key: 'instagram', label: 'Instagram Handle' },
                    { key: 'whatsapp', label: 'WhatsApp Number' },
                    { key: 'order_form_url', label: 'Order Form URL' },
                  ] as { key: keyof SiteSettings; label: string }[]).map(({ key, label }) => (
                    <div key={key} style={{ gridColumn: ['order_form_url', 'tagline'].includes(key) ? 'span 2' : 'auto' }}>
                      <label style={labelStyle}>{label}</label>
                      <input
                        style={inputStyle}
                        value={settingsForm[key as keyof SiteSettings] as string || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, [key as keyof SiteSettings]: (e.target as any).value })}
                        placeholder={label}
                      />
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: '16px' }}>
                  <label style={labelStyle}>Tagline</label>
                  <textarea
                    style={{ ...inputStyle, minHeight: '70px', resize: 'vertical' }}
                    value={settingsForm.tagline || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                    placeholder="Tagline shown under brand name"
                  />
                </div>

                <div style={{ marginTop: '16px' }}>
                  <label style={labelStyle}>Hero Title</label>
                  <input
                    style={inputStyle}
                    value={settingsForm.hero_title || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, hero_title: e.target.value })}
                    placeholder="Main hero heading"
                  />
                </div>

                <div style={{ marginTop: '16px' }}>
                  <label style={labelStyle}>Hero Subtitle</label>
                  <textarea
                    style={{ ...inputStyle, minHeight: '60px', resize: 'vertical' }}
                    value={settingsForm.hero_subtitle || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, hero_subtitle: e.target.value })}
                    placeholder="Hero section subheading..."
                  />
                </div>

                <button
                  onClick={handleSaveSettings}
                  disabled={loading}
                  style={{
                    marginTop: '24px',
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '11px 22px', borderRadius: '10px',
                    background: '#ffffff', color: '#000', fontWeight: 700,
                    fontSize: '0.88rem', border: 'none', cursor: 'pointer',
                    fontFamily: 'inherit', opacity: loading ? 0.6 : 1
                  }}
                >
                  <Save style={{ width: '15px', height: '15px' }} />
                  {loading ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};
