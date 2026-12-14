export interface SiteSettings {
  name: string;
  tagline: string;
  location: string;
  badge: string;
  instagram: string;
  order_form_url: string;
  whatsapp: string;
  hero_title: string;
  hero_subtitle: string;
  features?: Array<{ id: string; title: string; desc: string }>;
  cta_text?: string;
  cta_url?: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string;
  description: string;
  display_order: number;
}

export interface Product {
  id: string;
  category_slug: string;
  name: string;
  description: string;
  image_url: string;
  price_inr: number;
  print_time: string;
  filament_type: string;
  infill_percentage: number;
  layer_height: string;
  tags: string[];
  is_featured: boolean;
  download_available: boolean;
}

export interface InquiryFormData {
  customer_name: string;
  contact: string;
  category_slug: string;
  service_type: string;
  filament_choice: string;
  layer_resolution: string;
  infill_percentage: number;
  model_link_or_details: string;
  estimated_price: number;
  user_id?: string;
  user_email?: string;
}

export type InquiryStatus = 'pending' | 'contacted' | 'completed' | 'cancelled';

export interface AdminInquiry extends InquiryFormData {
  id: string;
  status: InquiryStatus;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email?: string;
  name?: string;
  avatar_url?: string;
  provider?: string;
  role?: 'customer' | 'admin';
}
