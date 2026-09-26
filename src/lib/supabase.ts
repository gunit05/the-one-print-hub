import { createClient } from '@supabase/supabase-js';
import { SiteSettings, Category, Product, InquiryFormData, AdminInquiry, InquiryStatus } from '../types';
import { DEFAULT_SITE_SETTINGS, DEFAULT_CATEGORIES, DEFAULT_PRODUCTS } from './defaultData';

const SUPABASE_URL =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SUPABASE_URL) ||
  'https://etjiuyfwbemgzwhwblet.supabase.co';

const SUPABASE_KEY =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
  'sb_publishable_QEfRWWwp8BhbhF3DCgD1_A_ZDVEQTTX';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export interface SupabaseStatus {
  connected: boolean;
  hasTables: boolean;
  message: string;
}

// 1. Check Supabase connection health & table availability
export async function checkSupabaseHealth(): Promise<SupabaseStatus> {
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
      const filtered = categorySlug && categorySlug !== 'all'
        ? DEFAULT_PRODUCTS.filter(p => p.category_slug === categorySlug)
        : DEFAULT_PRODUCTS;
      return { products: filtered, isFromDb: false };
    }

    return { products: data as Product[], isFromDb: true };
  } catch {
    const filtered = categorySlug && categorySlug !== 'all'
      ? DEFAULT_PRODUCTS.filter(p => p.category_slug === categorySlug)
      : DEFAULT_PRODUCTS;
    return { products: filtered, isFromDb: false };
  }
}

// 5. Submit Custom Inquiries to Supabase
export async function submitInquiry(data: InquiryFormData): Promise<{ success: boolean; message: string }> {
  try {
    const { error } = await supabase.from('inquiries').insert([data]);
    if (error) {
      console.warn('Supabase inquiry insert note:', error.message);
      return {
        success: false,
        message: 'Could not submit your inquiry. Please try WhatsApp or the order form.'
      };
    }
    return { success: true, message: 'Inquiry submitted successfully to Supabase!' };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, message: `Could not submit your inquiry: ${message}` };
  }
}

export async function fetchAdminInquiries(): Promise<AdminInquiry[]> {
  const { data, error } = await supabase
    .from('inquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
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
