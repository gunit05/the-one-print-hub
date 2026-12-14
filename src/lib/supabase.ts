import { createClient, User } from '@supabase/supabase-js';
import { SiteSettings, Category, Product, InquiryFormData, AdminInquiry, InquiryStatus, UserProfile } from '../types';
import { DEFAULT_SITE_SETTINGS, DEFAULT_CATEGORIES } from './defaultData';
import { DynamicOrder, OrderLineItem } from './dynamicStore';

const sanitizeEnv = (val?: string) => (val || '').replace(/[^\x20-\x7E]/g, '').trim();

const SUPABASE_URL = sanitizeEnv(import.meta.env.VITE_SUPABASE_URL);
const SUPABASE_KEY = sanitizeEnv(import.meta.env.VITE_SUPABASE_ANON_KEY);
export const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const supabase = createClient(
  SUPABASE_URL || 'https://placeholder.supabase.co',
  SUPABASE_KEY || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

export interface SupabaseStatus {
  connected: boolean;
  hasTables: boolean;
  message: string;
}

export function toUserProfile(user: User): UserProfile {
  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0],
    avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.picture,
    provider: user.app_metadata?.provider,
  };
}

export async function isPrintHubAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_print_hub_admin');
  if (error) throw new Error(`Could not verify admin access: ${error.message}`);
  return data === true;
}

export async function fetchCurrentUserRecord(
  userId: string
): Promise<{ full_name?: string; avatar_url?: string; role?: 'customer' | 'admin' } | null> {
  if (!IS_SUPABASE_CONFIGURED || !userId) return null;
  const { data, error } = await supabase
    .from('users')
    .select('full_name, avatar_url, role')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return {
    full_name: data.full_name || undefined,
    avatar_url: data.avatar_url || undefined,
    role: data.role === 'admin' ? 'admin' : 'customer',
  };
}

export interface NewOrderItem {
  productId: string;
  quantity: number;
  material: string;
  colorName: string;
  colorHex: string;
  infill: number;
  customNotes?: string;
}

interface SupabaseOrder {
  id: string;
  order_number: string;
  tracking_number: string;
  items: Array<Record<string, unknown>>;
  subtotal: number;
  shipping_fee: number;
  total_price: number;
  shipping_address: DynamicOrder['shippingAddress'];
  payment_status: DynamicOrder['paymentStatus'];
  order_status: DynamicOrder['orderStatus'];
  created_at: string;
}

export interface PublicOrderTracking {
  orderNumber: string;
  trackingNumber: string;
  orderStatus: DynamicOrder['orderStatus'];
  paymentStatus: DynamicOrder['paymentStatus'];
  createdAt: string;
  items: OrderLineItem[];
  subtotal: number;
  shippingFee: number;
  totalPrice: number;
}

function mapSupabaseOrder(row: SupabaseOrder): DynamicOrder {
  const items: OrderLineItem[] = row.items.map((item) => ({
    productId: String(item.product_id),
    productName: String(item.product_name),
    productImage: String(item.product_image || ''),
    quantity: Number(item.quantity),
    material: String(item.material),
    colorName: String(item.color_name),
    colorHex: String(item.color_hex),
    infill: Number(item.infill),
    customNotes: String(item.custom_notes || ''),
    pricePerUnit: Number(item.unit_price),
  }));
  const firstItem = items[0];
  if (!firstItem) throw new Error('The saved order did not contain any products.');

  return {
    id: row.id,
    orderNumber: row.order_number,
    items,
    productId: firstItem.productId,
    productName: items.length > 1 ? `${firstItem.productName} + ${items.length - 1} more` : firstItem.productName,
    productImage: firstItem.productImage,
    quantity: items.reduce((total, item) => total + item.quantity, 0),
    material: firstItem.material,
    colorName: firstItem.colorName,
    colorHex: firstItem.colorHex,
    infill: firstItem.infill,
    customNotes: firstItem.customNotes,
    pricePerUnit: firstItem.pricePerUnit,
    totalPrice: Number(row.total_price),
    shippingAddress: row.shipping_address,
    paymentMethod: 'COD',
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    createdAt: new Date(row.created_at).toLocaleString('en-IN'),
    trackingNumber: row.tracking_number,
  };
}

export async function placePrintHubOrder(
  items: NewOrderItem[],
  shippingAddress: DynamicOrder['shippingAddress']
): Promise<DynamicOrder> {
  if (!IS_SUPABASE_CONFIGURED) {
    throw new Error('Checkout is unavailable until Supabase is configured.');
  }

  const { data, error } = await supabase.rpc('place_print_hub_order', {
    p_items: items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
      material: item.material,
      color_name: item.colorName,
      color_hex: item.colorHex,
      infill: item.infill,
      custom_notes: item.customNotes || '',
    })),
    p_shipping_address: shippingAddress,
  });
  if (error) throw new Error(`Could not place order: ${error.message}`);

  const row = (data as SupabaseOrder[] | null)?.[0];
  if (!row) throw new Error('The order was not saved. Please try again.');
  return mapSupabaseOrder(row);
}

export async function fetchCustomerOrders(): Promise<DynamicOrder[]> {
  if (!IS_SUPABASE_CONFIGURED) {
    return [];
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load orders: ${error.message}`);
  return ((data || []) as SupabaseOrder[]).map(mapSupabaseOrder);
}

export async function updatePrintHubOrderStatus(
  orderId: string,
  status: DynamicOrder['orderStatus']
): Promise<void> {
  const { data, error } = await supabase
    .from('orders')
    .update({ order_status: status })
    .eq('id', orderId)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(`Could not update order status: ${error.message}`);
  if (!data) throw new Error('Order not found or admin access is required.');
}

export async function trackPrintHubOrder(trackingNumber: string): Promise<PublicOrderTracking | null> {
  if (!IS_SUPABASE_CONFIGURED) {
    throw new Error('Order tracking is unavailable until Supabase is configured.');
  }

  const { data, error } = await supabase.rpc('track_print_hub_order', {
    p_tracking_number: trackingNumber.trim(),
  });
  if (error) throw new Error(`Could not track order: ${error.message}`);

  const row = (data as Array<Record<string, unknown>> | null)?.[0];
  if (!row) return null;
  return {
    orderNumber: String(row.order_number),
    trackingNumber: String(row.tracking_number),
    orderStatus: String(row.order_status) as DynamicOrder['orderStatus'],
    paymentStatus: String(row.payment_status) as DynamicOrder['paymentStatus'],
    createdAt: new Date(String(row.created_at)).toLocaleString('en-IN'),
    items: ((row.items || []) as Array<Record<string, unknown>>).map((item) => ({
      productId: String(item.product_id),
      productName: String(item.product_name),
      productImage: String(item.product_image || ''),
      quantity: Number(item.quantity),
      material: String(item.material),
      colorName: String(item.color_name),
      colorHex: String(item.color_hex),
      infill: Number(item.infill),
      customNotes: String(item.custom_notes || ''),
      pricePerUnit: Number(item.unit_price),
    })),
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee),
    totalPrice: Number(row.total_price),
  };
}

const PRODUCT_IMAGE_BUCKET = 'product-images';
const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function uploadProductImage(file: File): Promise<string> {
  if (!IS_SUPABASE_CONFIGURED) {
    throw new Error('Supabase is not configured. Add the project URL and publishable key first.');
  }
  if (!IMAGE_EXTENSIONS[file.type]) {
    throw new Error('Choose a JPG, PNG, or WebP image.');
  }
  if (file.size > MAX_PRODUCT_IMAGE_SIZE) {
    throw new Error('Product images must be 5 MB or smaller.');
  }

  const path = `${crypto.randomUUID()}.${IMAGE_EXTENSIONS[file.type]}`;
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(path, file, { cacheControl: '31536000', contentType: file.type, upsert: false });

  if (error) throw new Error(`Image upload failed: ${error.message}`);
  return supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

// 1. Check Supabase connection health & table availability
export async function checkSupabaseHealth(): Promise<SupabaseStatus> {
  if (!IS_SUPABASE_CONFIGURED) {
    return {
      connected: false,
      hasTables: false,
      message: 'Local mode active (set VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY to enable cloud sync).',
    };
  }
  try {
    const { error } = await supabase.from('site_settings').select('*').limit(1);
    if (error) {
      if (error.code === 'PGRST205' || error.message?.includes('not find')) {
        return {
          connected: true,
          hasTables: false,
          message: 'Connected to Supabase. SQL Tables not created yet (ready to run setup script).'
        };
      }
      return {
        connected: false,
        hasTables: false,
        message: `Supabase status: ${error.message}`
      };
    }
    return {
      connected: true,
      hasTables: true,
      message: 'Supabase Live & Synchronized!'
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown connection error';
    return {
      connected: false,
      hasTables: false,
      message: `Connection error: ${message}`
    };
  }
}

// 2. Fetch Dynamic Site Settings (Page name, tagline, hero title)
export async function fetchSiteSettings(): Promise<{ settings: SiteSettings; isFromDb: boolean }> {
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'site_info')
      .single();

    if (error || !data || !data.value) {
      return { settings: DEFAULT_SITE_SETTINGS, isFromDb: false };
    }

    return {
      settings: { ...DEFAULT_SITE_SETTINGS, ...data.value },
      isFromDb: true
    };
  } catch {
    return { settings: DEFAULT_SITE_SETTINGS, isFromDb: false };
  }
}

// 3. Fetch Categories (Matching Instagram highlights: Customized, Toys, Keychains, etc.)
export async function fetchCategories(): Promise<{ categories: Category[]; isFromDb: boolean }> {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return { categories: DEFAULT_CATEGORIES, isFromDb: false };
    }

    return { categories: data as Category[], isFromDb: true };
  } catch {
    return { categories: DEFAULT_CATEGORIES, isFromDb: false };
  }
}

// 4. Fetch Products (Filtered or All)
export async function fetchProducts(categorySlug?: string): Promise<{ products: Product[]; isFromDb: boolean }> {
  try {
    let query = supabase.from('products').select('*');
    if (categorySlug && categorySlug !== 'all') {
      query = query.eq('category_slug', categorySlug);
    }
    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      const dynamicList = (await import('./dynamicStore')).loadDynamicProducts();
      const filtered = categorySlug && categorySlug !== 'all'
        ? dynamicList.filter(p => p.category_slug === categorySlug)
        : dynamicList;
      return { products: filtered, isFromDb: false };
    }

    return { products: data as Product[], isFromDb: true };
  } catch {
    const dynamicList = (await import('./dynamicStore')).loadDynamicProducts();
    const filtered = categorySlug && categorySlug !== 'all'
      ? dynamicList.filter(p => p.category_slug === categorySlug)
      : dynamicList;
    return { products: filtered, isFromDb: false };
  }
}

// 5. Submit Custom Inquiries to Supabase & Dynamic Local Storage
export async function submitInquiry(data: InquiryFormData): Promise<{ success: boolean; message: string }> {
  if (!IS_SUPABASE_CONFIGURED) {
    return {
      success: false,
      message: 'Quote requests cannot be sent until cloud storage is configured. Please contact us directly.',
    };
  }

  try {
    const { error } = await supabase.from('inquiries').insert([data]);
    if (error) throw new Error(error.message);

    const { recordDynamicInquiry } = await import('./dynamicStore');
    recordDynamicInquiry(data);
    return { success: true, message: 'Your quote request has been submitted successfully.' };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, message: `Could not submit your inquiry: ${message}` };
  }
}

export async function fetchAdminInquiries(): Promise<AdminInquiry[]> {
  if (!IS_SUPABASE_CONFIGURED) {
    const { loadDynamicInquiries } = await import('./dynamicStore');
    return loadDynamicInquiries();
  }

  const { data, error } = await supabase
    .from('inquiries')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load inquiries: ${error.message}`);
  return (data || []) as AdminInquiry[];
}

export async function updateInquiryStatus(id: string, status: InquiryStatus): Promise<void> {
  const { data, error } = await supabase
    .from('inquiries')
    .update({ status })
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('Inquiry not found or admin access is required.');
}
