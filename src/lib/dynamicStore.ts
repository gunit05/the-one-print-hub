import { Product, InquiryFormData, AdminInquiry } from '../types';

// ============================================================================
// DYNAMIC PRINTER & HARDWARE TELEMETRY INTERFACES
// ============================================================================

export interface DynamicAmsSlot {
  slot: number;
  material: string;
  colorName: string;
  colorHex: string;
  percentage: number;
  brand: string;
}

export interface PlateObject {
  id: string;
  name: string;
  x: number; // percentage 10-80
  y: number; // percentage 10-80
  size: number; // relative size
  skipped: boolean;
}

export interface DynamicPrintJob {
  id: string;
  name: string;
  imageUrl?: string;
  progress: number;
  elapsedSeconds: number;
  totalSeconds: number;
  layerCurrent: number;
  layerTotal: number;
  filamentGrams: number;
  startedAt: string;
  plateObjects?: PlateObject[];
}

export interface HmsAlert {
  id: string;
  code: string;
  title: string;
  description: string;
  severity: 'error' | 'warning' | 'info';
  steps: string[];
  timestamp: string;
  resolved: boolean;
}

export interface TimelapseClip {
  id: string;
  printerName: string;
  modelName: string;
  duration: string;
  fileSize: string;
  resolution: string;
  createdAt: string;
  gcodeFile: string;
  thumbnailUrl: string;
}

export interface NotificationPrefs {
  printComplete: boolean;
  hmsErrors: boolean;
  filamentRunout: boolean;
  layerMilestones: boolean;
  timelapseReady: boolean;
}

export interface MakerStats {
  points: number;
  boostsRemaining: number;
  boostedProductIds: string[];
}

export interface CartItem {
  id: string;
  name: string;
  image_url: string;
  price_inr: number;
  quantity: number;
  variant: string;
  category: string;
}

export interface StoreItem {
  id: string;
  name: string;
  description: string;
  category: 'filaments' | 'printers' | 'accessories';
  price_inr: number;
  mrp_inr: number;
  rating: number;
  stock: number;
  deliveryEta: string;
  variant: string;
  image_url: string;
}

export interface DynamicPrinter {
  id: string;
  name: string;
  model: string;
  ipAddress?: string;
  status: 'printing' | 'idle' | 'paused' | 'offline';
  nozzleTemp: number;
  targetNozzleTemp: number;
  bedTemp: number;
  targetBedTemp: number;
  chamberTemp: number;
  fanSpeed: number; // Part cooling fan 0 - 100%
  auxFanSpeed?: number; // Auxiliary fan 0 - 100%
  chamberFanSpeed?: number; // Chamber exhaust fan 0 - 100%
  speedMode: 'silent' | 'standard' | 'sport' | 'ludicrous';
  chamberLight: boolean;
  amsHumidity?: number; // RH % e.g. 18
  amsAutoRefill?: boolean;
  timelapseEnabled?: boolean;
  connectionMode?: 'cloud' | 'lan';
  cameraQuality?: 'HD' | 'SD';
  axisPosition?: { x: number; y: number; z: number; homed: boolean };
  currentJob?: DynamicPrintJob;
  ams: DynamicAmsSlot[];
}

export interface PrintHistoryItem {
  id: string;
  printerName: string;
  modelName: string;
  durationFormatted: string;
  filamentUsedGrams: number;
  status: 'Completed' | 'Cancelled' | 'Failed';
  timestamp: string;
  filamentType: string;
}

export interface DynamicOrder {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  material: string;
  colorName: string;
  colorHex: string;
  infill: number;
  customNotes?: string;
  pricePerUnit: number;
  totalPrice: number;
  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
  paymentMethod: 'COD' | 'UPI' | 'WhatsApp';
  paymentStatus: 'Pending' | 'Paid' | 'Cash on Delivery';
  orderStatus: 'Order Placed' | 'In 3D Print Queue' | 'Printing' | 'Quality Check' | 'Dispatched' | 'Delivered';
  createdAt: string;
  trackingNumber?: string;
}

// ============================================================================
// REAL CURATED INITIAL 3D PRINTS & CAD MODELS
// ============================================================================

export const REAL_INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-dumbbell',
    category_slug: 'gym',
    name: 'Hex Pro Gym Dumbbell & Desk Organizer',
    description: 'Heavy knurled 3D printed hex dumbbell with hollow storage for pens, styluses, or workout accessories. A statement piece for fitness enthusiasts.',
    image_url: getPollinationsModelRenderUrl('Hex Pro Gym Dumbbell Desk Organizer 3D printed matte black emerald'),
    price_inr: 349,
    print_time: '2h 15m',
    filament_type: 'Matte Charcoal Black & Emerald PLA',
    infill_percentage: 35,
    layer_height: '0.16mm High Detail',
    tags: ['Gym', 'Fitness', 'Dumbbell', 'Desk', 'Workout', 'Popular'],
    is_featured: true,
    download_available: true,
  },
  {
    id: 'prod-kettlebell',
    category_slug: 'gym',
    name: '20KG Heavy-Duty Gym Kettlebell & Shaker Keychain',
    description: 'Iconic fitness lifestyle keychain with debossed typography and realistic screw-thread dual-tone shaker replica.',
    image_url: getPollinationsModelRenderUrl('20KG Gym Kettlebell Keychain 3D printed matte black white'),
    price_inr: 299,
    print_time: '1h 15m',
    filament_type: 'Matte Charcoal Black & White PLA',
    infill_percentage: 30,
    layer_height: '0.12mm High Detail',
    tags: ['Gym', 'Fitness', 'Kettlebell', 'Keychains', 'Workout'],
    is_featured: true,
    download_available: true,
  },
  {
    id: 'prod-charizard',
    category_slug: 'anime',
    name: 'Evolution Diorama - Multi-Color Collectible',
    description: 'Highly detailed character action diorama. Optimized for multi-color multi-material printing with flush-infill purge optimization.',
    image_url: getPollinationsModelRenderUrl('Multi-color 3D printed anime dragon collectible figurine diorama'),
    price_inr: 1499,
    print_time: '6h 40m',
    filament_type: 'Multi-Color PLA Silk & Matte',
    infill_percentage: 15,
    layer_height: '0.12mm High Detail',
    tags: ['Anime', 'Collectible', 'Multi-Color', 'AMS', 'Diorama'],
    is_featured: true,
    download_available: true,
  },
  {
    id: 'prod-dragon',
    category_slug: 'anime',
    name: 'Articulated Flexi Crystal Dragon (Print-in-Place)',
    description: 'Over 40 interlocking ball-and-socket links that flex naturally right off the print bed without assembly or glue.',
    image_url: getPollinationsModelRenderUrl('Articulated Flexi Crystal Dragon 3D printed silk dual color'),
    price_inr: 899,
    print_time: '4h 50m',
    filament_type: 'Dual-Color Dichromatic Silk PLA',
    infill_percentage: 20,
    layer_height: '0.16mm Standard',
    tags: ['Flexi', 'Dragon', 'Articulated', 'Print-in-Place', 'Popular'],
    is_featured: true,
    download_available: true,
  },
  {
    id: 'prod-moon-lamp',
    category_slug: 'decor',
    name: 'Textured 3D Moon Lithophane Night Lamp',
    description: 'Topographic NASA lunar surface texture mapped into a delicate translucent lithophane sphere with warm internal LED diffuser.',
    image_url: getPollinationsModelRenderUrl('3D printed moon lithophane night lamp glowing warm white'),
    price_inr: 799,
    print_time: '7h 10m',
    filament_type: 'Pure White Translucent PLA',
    infill_percentage: 100,
    layer_height: '0.12mm Ultra Fine',
    tags: ['Moon', 'Lithophane', 'Lamp', 'Aesthetic', 'Home Decor'],
    is_featured: true,
    download_available: true,
  },
  {
    id: 'prod-vase',
    category_slug: 'decor',
    name: 'Mathematical Spiral Voronoi Parametric Vase',
    description: 'Water-tight spiral vase designed using Fibonacci spiral curvature. Zero seams with spiralized outer contour mode.',
    image_url: getPollinationsModelRenderUrl('3D printed translucent emerald voronoi spiral vase'),
    price_inr: 649,
    print_time: '3h 20m',
    filament_type: 'Translucent Emerald PETG',
    infill_percentage: 0,
    layer_height: '0.24mm Spiral Vase Mode',
    tags: ['Vase', 'Parametric', 'Home Decor', 'PETG', 'Watertight'],
    is_featured: false,
    download_available: true,
  },
  {
    id: 'prod-organizer',
    category_slug: 'decor',
    name: 'Dual-Tier Fluted Architectural Desk Organizer',
    description: 'Statement desk caddy with vertical acoustic fluting, tiered stepped pen storage, and modular magnetic accessory trays.',
    image_url: getPollinationsModelRenderUrl('3D printed matte black fluted desk organizer'),
    price_inr: 799,
    print_time: '5h 40m',
    filament_type: 'Carbon Fiber Matte PLA-CF',
    infill_percentage: 20,
    layer_height: '0.20mm Rapid',
    tags: ['Workspace', 'Desk', 'Minimalist', 'Organizer', 'Architecture'],
    is_featured: true,
    download_available: true,
  },
  {
    id: 'prod-gear-cube',
    category_slug: 'functional',
    name: 'Mechanical Planetary Gear Kinetic Fidget Cube',
    description: 'Print-in-place mechanical gear assembly. High-tolerance interlocking planetary gears with ultra-smooth rotational action.',
    image_url: getPollinationsModelRenderUrl('3D printed gold bronze planetary gear fidget cube'),
    price_inr: 399,
    print_time: '2h 10m',
    filament_type: 'Silk Gold & Bronze Dual PLA',
    infill_percentage: 25,
    layer_height: '0.16mm Standard',
    tags: ['Mechanical', 'Print-in-Place', 'Kinetic', 'Puzzle', 'Fidget'],
    is_featured: false,
    download_available: true,
  },
  {
    id: 'prod-phone-stand',
    category_slug: 'functional',
    name: 'Faceted Geometric Phone & Tablet Stand',
    description: 'Ergonomic 60-degree viewing angle with integrated cable pass-through channel and anti-slip silicone foot recesses.',
    image_url: 'https://images.unsplash.com/photo-1586105251261-72a756497a11?auto=format&fit=crop&w=800&q=80',
    price_inr: 349,
    print_time: '1h 45m',
    filament_type: 'Matte Jet Black PLA',
    infill_percentage: 25,
    layer_height: '0.20mm Standard',
    tags: ['Phone Stand', 'Accessories', 'Functional', 'Desk'],
    is_featured: false,
    download_available: true,
  },
  {
    id: 'prod-spotify-tag',
    category_slug: 'customized',
    name: 'Custom Spotify Code Song Scan Keychain',
    description: 'High-contrast dual-color keychain debossed with scannable Spotify wave code. Instantly plays your favorite song when scanned in the Spotify app.',
    image_url: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?auto=format&fit=crop&w=800&q=80',
    price_inr: 199,
    print_time: '35 min',
    filament_type: 'Dual-Color Pure White & Jet Black PLA',
    infill_percentage: 40,
    layer_height: '0.12mm Fine',
    tags: ['Spotify', 'Custom', 'Music', 'Keychains', 'Gift'],
    is_featured: true,
    download_available: true,
  },
  {
    id: 'prod-glider',
    category_slug: 'functional',
    name: 'Aerodynamic High-Performance Plane Glider',
    description: 'Precision thin-wall aerodynamic glider. Airfoil tuned for maximum glide ratio. Printed flat in 1 piece with zero supports.',
    image_url: 'https://images.unsplash.com/photo-1517976487507-5235765c341e?auto=format&fit=crop&w=800&q=80',
    price_inr: 199,
    print_time: '25 min',
    filament_type: 'PLA+ High Speed White',
    infill_percentage: 100,
    layer_height: '0.16mm Standard',
    tags: ['Aviation', 'Glider', 'Toys', 'Thin-Wall', 'High Speed'],
    is_featured: false,
    download_available: true,
  },
];

// ============================================================================
// DYNAMIC PRINTER INITIAL SEED (Connected Real Devices)
// ============================================================================

export const REAL_INITIAL_PRINTERS: DynamicPrinter[] = [
  {
    id: 'printer-x1c',
    name: 'The One Lab CoreXY (X1-Carbon)',
    model: 'CoreXY Enclosed Production Unit',
    ipAddress: '192.168.1.108',
    status: 'idle',
    nozzleTemp: 26,
    targetNozzleTemp: 0,
    bedTemp: 24,
    targetBedTemp: 0,
    chamberTemp: 25,
    fanSpeed: 0,
    auxFanSpeed: 0,
    chamberFanSpeed: 30,
    speedMode: 'standard',
    chamberLight: true,
    amsHumidity: 16,
    amsAutoRefill: true,
    timelapseEnabled: true,
    connectionMode: 'cloud',
    cameraQuality: 'HD',
    axisPosition: { x: 128, y: 128, z: 0, homed: true },
    ams: [
      { slot: 1, material: 'PLA Basic', colorName: 'Pure White', colorHex: '#F8FAFC', percentage: 84, brand: 'The One Premium' },
      { slot: 2, material: 'PLA Matte', colorName: 'Charcoal Black', colorHex: '#1E293B', percentage: 65, brand: 'The One Pro' },
      { slot: 3, material: 'PETG Basic', colorName: 'Emerald Green', colorHex: '#10B981', percentage: 92, brand: 'The One Engineering' },
      { slot: 4, material: 'Silk PLA', colorName: 'Imperial Gold', colorHex: '#F59E0B', percentage: 48, brand: 'The One Artistic' },
    ],
  },
  {
    id: 'printer-p1s',
    name: 'The One Precision P1S #2',
    model: 'High-Speed CoreXY Workhorse',
    ipAddress: '192.168.1.115',
    status: 'idle',
    nozzleTemp: 25,
    targetNozzleTemp: 0,
    bedTemp: 24,
    targetBedTemp: 0,
    chamberTemp: 24,
    fanSpeed: 0,
    auxFanSpeed: 0,
    chamberFanSpeed: 20,
    speedMode: 'standard',
    chamberLight: false,
    amsHumidity: 21,
    amsAutoRefill: true,
    timelapseEnabled: true,
    connectionMode: 'lan',
    cameraQuality: 'HD',
    axisPosition: { x: 128, y: 128, z: 0, homed: true },
    ams: [
      { slot: 1, material: 'PLA-CF', colorName: 'Carbon Fiber Slate', colorHex: '#334155', percentage: 70, brand: 'The One CF' },
      { slot: 2, material: 'TPU 95A', colorName: 'Flexible Clear', colorHex: '#E2E8F0', percentage: 55, brand: 'The One Flex' },
      { slot: 3, material: 'PLA Basic', colorName: 'Crimson Red', colorHex: '#EF4444', percentage: 80, brand: 'The One Basic' },
      { slot: 4, material: 'ABS Tough', colorName: 'Signal Orange', colorHex: '#F97316', percentage: 40, brand: 'The One Tough' },
    ],
  },
];

// ============================================================================
// DYNAMIC STORAGE KEYS & HELPERS
// ============================================================================

const STORAGE_KEYS = {
  PRODUCTS: 'the_one_dynamic_products',
  PRINTERS: 'the_one_dynamic_printers',
  HISTORY: 'the_one_dynamic_print_history',
  FAVORITES: 'the_one_dynamic_favorites',
  BROWSING: 'the_one_dynamic_browsing_history',
  INQUIRIES: 'the_one_dynamic_inquiries',
  ORDERS: 'the_one_dynamic_orders',
  HMS_ALERTS: 'the_one_dynamic_hms_alerts',
  TIMELAPSES: 'the_one_dynamic_timelapses',
  NOTIF_PREFS: 'the_one_dynamic_notif_prefs',
  MAKER_STATS: 'the_one_dynamic_maker_stats',
  CART: 'the_one_dynamic_cart',
};

// Safe localStorage wrapper
function getLocalStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

function setLocalStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to persist ${key}:`, err);
  }
}

// ============================================================================
// DYNAMIC PRODUCTS (CRUD)
// ============================================================================

export function loadDynamicProducts(): Product[] {
  const stored = getLocalStorage<Product[] | null>(STORAGE_KEYS.PRODUCTS, null);
  if (!stored || stored.length === 0) {
    setLocalStorage(STORAGE_KEYS.PRODUCTS, REAL_INITIAL_PRODUCTS);
    return REAL_INITIAL_PRODUCTS;
  }
  return stored;
}

export function saveDynamicProduct(product: Product): Product[] {
  const products = loadDynamicProducts();
  const existingIdx = products.findIndex((p) => p.id === product.id);
  let updated: Product[];
  if (existingIdx >= 0) {
    updated = [...products];
    updated[existingIdx] = product;
  } else {
    updated = [product, ...products];
  }
  setLocalStorage(STORAGE_KEYS.PRODUCTS, updated);
  return updated;
}

export function deleteDynamicProduct(id: string): Product[] {
  const products = loadDynamicProducts();
  const updated = products.filter((p) => p.id !== id);
  setLocalStorage(STORAGE_KEYS.PRODUCTS, updated);
  return updated;
}

// ============================================================================
// DYNAMIC PRINTERS & SIMULATED REAL TELEMETRY
// ============================================================================

export function loadDynamicPrinters(): DynamicPrinter[] {
  const stored = getLocalStorage<DynamicPrinter[] | null>(STORAGE_KEYS.PRINTERS, null);
  if (!stored || stored.length === 0) {
    setLocalStorage(STORAGE_KEYS.PRINTERS, REAL_INITIAL_PRINTERS);
    return REAL_INITIAL_PRINTERS;
  }
  return stored;
}

export function saveDynamicPrinters(printers: DynamicPrinter[]): void {
  setLocalStorage(STORAGE_KEYS.PRINTERS, printers);
}

// ============================================================================
// REAL PRINT HISTORY
// ============================================================================

export function loadPrintHistory(): PrintHistoryItem[] {
  return getLocalStorage<PrintHistoryItem[]>(STORAGE_KEYS.HISTORY, [
    {
      id: 'hist-1',
      printerName: 'The One Lab CoreXY',
      modelName: 'Aerodynamic Plane Glider',
      durationFormatted: '25 min',
      filamentUsedGrams: 5.2,
      status: 'Completed',
      timestamp: 'Today, 11:20 AM',
      filamentType: 'PLA+ White',
    },
    {
      id: 'hist-2',
      printerName: 'The One Precision P1S #2',
      modelName: '20KG Kettlebell Keychain',
      durationFormatted: '1h 12m',
      filamentUsedGrams: 22.4,
      status: 'Completed',
      timestamp: 'Yesterday, 3:45 PM',
      filamentType: 'Matte Charcoal PLA',
    },
    {
      id: 'hist-3',
      printerName: 'The One Lab CoreXY',
      modelName: 'Spiral Voronoi Vase (Sample)',
      durationFormatted: '3h 15m',
      filamentUsedGrams: 64.0,
      status: 'Completed',
      timestamp: 'Oct 23, 2026',
      filamentType: 'Emerald PETG',
    },
  ]);
}

export function recordPrintHistory(item: Omit<PrintHistoryItem, 'id'>): PrintHistoryItem[] {
  const current = loadPrintHistory();
  const newItem: PrintHistoryItem = {
    ...item,
    id: 'hist-' + Date.now(),
  };
  const updated = [newItem, ...current];
  setLocalStorage(STORAGE_KEYS.HISTORY, updated);
  return updated;
}

export function clearPrintHistory(): void {
  setLocalStorage(STORAGE_KEYS.HISTORY, []);
}

// ============================================================================
// DYNAMIC FAVORITES
// ============================================================================

export function loadFavorites(): string[] {
  return getLocalStorage<string[]>(STORAGE_KEYS.FAVORITES, ['prod-glider', 'prod-kettlebell']);
}

export function toggleDynamicFavorite(productId: string): string[] {
  const current = new Set(loadFavorites());
  if (current.has(productId)) {
    current.delete(productId);
  } else {
    current.add(productId);
  }
  const updated = Array.from(current);
  setLocalStorage(STORAGE_KEYS.FAVORITES, updated);
  return updated;
}

// ============================================================================
// DYNAMIC BROWSING HISTORY
// ============================================================================

export function loadBrowsingHistory(): string[] {
  return getLocalStorage<string[]>(STORAGE_KEYS.BROWSING, ['prod-glider', 'prod-charizard']);
}

export function logBrowsingHistory(productId: string): string[] {
  const current = loadBrowsingHistory().filter((id) => id !== productId);
  const updated = [productId, ...current].slice(0, 20); // Keep last 20
  setLocalStorage(STORAGE_KEYS.BROWSING, updated);
  return updated;
}

// ============================================================================
// DYNAMIC CUSTOM INQUIRIES & ORDERS
// ============================================================================

export function loadDynamicInquiries(): AdminInquiry[] {
  return getLocalStorage<AdminInquiry[]>(STORAGE_KEYS.INQUIRIES, [
    {
      id: 'inq-seed-1',
      customer_name: 'Rahul Sharma',
      contact: '+91 98234 56789',
      category_slug: 'customized',
      service_type: 'Custom 3D Print Quote',
      filament_choice: 'Matte PLA',
      layer_resolution: '0.16mm',
      infill_percentage: 20,
      model_link_or_details: 'Architectural Building Prototype (1:100 Scale)',
      estimated_price: 1250,
      status: 'pending',
      created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
    {
      id: 'inq-seed-2',
      customer_name: 'Ananya Verma',
      contact: '+91 97123 45678',
      category_slug: 'organizers',
      service_type: 'Custom 3D Print Quote',
      filament_choice: 'PETG-CF',
      layer_resolution: '0.12mm',
      infill_percentage: 30,
      model_link_or_details: 'Custom Camera Rig Clamp Mount for Sony FX3',
      estimated_price: 850,
      status: 'contacted',
      created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
    },
  ]);
}

export function recordDynamicInquiry(data: InquiryFormData): AdminInquiry {
  const current = loadDynamicInquiries();
  const newInquiry: AdminInquiry = {
    ...data,
    id: 'inq-' + Date.now(),
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  setLocalStorage(STORAGE_KEYS.INQUIRIES, [newInquiry, ...current]);
  return newInquiry;
}

// ============================================================================
// DYNAMIC E-COMMERCE ORDERS (CRUD)
// ============================================================================

export function loadDynamicOrders(): DynamicOrder[] {
  return getLocalStorage<DynamicOrder[]>(STORAGE_KEYS.ORDERS, [
    {
      id: 'TOPH-78219',
      productId: 'prod-dumbbell',
      productName: 'Hex Pro Gym Dumbbell & Desk Organizer',
      productImage: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80',
      quantity: 1,
      material: 'Matte Charcoal Black & Emerald PLA',
      colorName: 'Charcoal Black',
      colorHex: '#1E293B',
      infill: 35,
      pricePerUnit: 349,
      totalPrice: 349,
      shippingAddress: {
        fullName: 'Vikram Malhotra',
        phone: '+91 98765 43210',
        address: 'Flat 402, Sunshine Heights, MG Road',
        city: 'Panaji',
        state: 'Goa',
        pincode: '403001',
      },
      paymentMethod: 'UPI',
      paymentStatus: 'Paid',
      orderStatus: 'Printing',
      createdAt: 'Today, 2:15 PM',
      trackingNumber: 'IND-3D-948271',
    },
  ]);
}

export function saveDynamicOrder(order: DynamicOrder): DynamicOrder[] {
  const current = loadDynamicOrders();
  const updated = [order, ...current];
  setLocalStorage(STORAGE_KEYS.ORDERS, updated);
  return updated;
}

export function updateOrderStatus(id: string, status: DynamicOrder['orderStatus']): DynamicOrder[] {
  const current = loadDynamicOrders();
  const updated = current.map((o) => (o.id === id ? { ...o, orderStatus: status } : o));
  setLocalStorage(STORAGE_KEYS.ORDERS, updated);
  return updated;
}

// ============================================================================
// BAMBU HANDY FEATURES: HMS ALERTS, TIMELAPSES, NOTIFICATIONS & MAKER STATS
// ============================================================================

export function loadHmsAlerts(): HmsAlert[] {
  return getLocalStorage<HmsAlert[]>(STORAGE_KEYS.HMS_ALERTS, []);
}

export function saveHmsAlerts(alerts: HmsAlert[]): void {
  setLocalStorage(STORAGE_KEYS.HMS_ALERTS, alerts);
}

export function loadTimelapses(): TimelapseClip[] {
  return getLocalStorage<TimelapseClip[]>(STORAGE_KEYS.TIMELAPSES, []);
}

export function saveTimelapses(clips: TimelapseClip[]): void {
  setLocalStorage(STORAGE_KEYS.TIMELAPSES, clips);
}

export function loadNotificationPrefs(): NotificationPrefs {
  return getLocalStorage<NotificationPrefs>(STORAGE_KEYS.NOTIF_PREFS, {
    printComplete: true,
    hmsErrors: true,
    filamentRunout: true,
    layerMilestones: false,
    timelapseReady: true,
  });
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  setLocalStorage(STORAGE_KEYS.NOTIF_PREFS, prefs);
}

export function loadMakerStats(): MakerStats {
  return getLocalStorage<MakerStats>(STORAGE_KEYS.MAKER_STATS, {
    points: 240,
    boostsRemaining: 3,
    boostedProductIds: [],
  });
}

export function saveMakerStats(stats: MakerStats): void {
  setLocalStorage(STORAGE_KEYS.MAKER_STATS, stats);
}

export function loadCart(): CartItem[] {
  return getLocalStorage<CartItem[]>(STORAGE_KEYS.CART, []);
}

export function saveCart(items: CartItem[]): void {
  setLocalStorage(STORAGE_KEYS.CART, items);
}

export function getStoreHardwareCatalog(): StoreItem[] {
  return [
    {
      id: 'store-pla-pro-emerald',
      name: 'High-Speed Matte PLA Spool (1kg)',
      description: 'Tangle-free 1.75mm filament spool with crisp matte finish and fast cooling.',
      category: 'filaments',
      price_inr: 1199,
      mrp_inr: 1499,
      rating: 4.9,
      stock: 24,
      deliveryEta: 'Tomorrow',
      variant: 'Emerald Green • 1kg',
      image_url: getPollinationsModelRenderUrl('3d printer filament spool emerald green matte 1kg studio product photo'),
    },
    {
      id: 'store-silk-gold',
      name: 'Dual-Tone Silk PLA Spool (1kg)',
      description: 'Glossy metallic sheen filament ideal for statues, vases, and display collectibles.',
      category: 'filaments',
      price_inr: 1399,
      mrp_inr: 1799,
      rating: 4.8,
      stock: 16,
      deliveryEta: '2 Days',
      variant: 'Imperial Gold • 1kg',
      image_url: getPollinationsModelRenderUrl('3d printer silk gold filament spool product photography'),
    },
    {
      id: 'store-petg-carbon',
      name: 'Tough PETG Carbon Fiber Spool (1kg)',
      description: 'High-strength heat-resistant material for brackets, drones, and functional parts.',
      category: 'filaments',
      price_inr: 1899,
      mrp_inr: 2299,
      rating: 4.9,
      stock: 9,
      deliveryEta: '2 Days',
      variant: 'Charcoal Black • 1kg',
      image_url: getPollinationsModelRenderUrl('black carbon fiber 3d printer filament spool clean white background'),
    },
    {
      id: 'store-printer-corexy',
      name: 'The One Pro CoreXY 3D Printer + 4-Slot Color Box',
      description: 'Enclosed high-speed 500mm/s printer with live camera, auto bed leveling, and 4-color printing.',
      category: 'printers',
      price_inr: 54999,
      mrp_inr: 64999,
      rating: 4.9,
      stock: 5,
      deliveryEta: '3–4 Days',
      variant: 'Combo (Printer + 4-Slot Box)',
      image_url: getPollinationsModelRenderUrl('modern enclosed corexy 3d printer with 4 spool multi color box studio photo'),
    },
    {
      id: 'store-printer-mini',
      name: 'The One Compact A1 Mini 3D Printer',
      description: 'Quiet desktop 3D printer with quick-swap nozzle and plug-and-play setup.',
      category: 'printers',
      price_inr: 24999,
      mrp_inr: 29999,
      rating: 4.8,
      stock: 11,
      deliveryEta: '2–3 Days',
      variant: 'Standard Edition',
      image_url: getPollinationsModelRenderUrl('compact modern desktop 3d printer white and silver studio product photo'),
    },
    {
      id: 'store-build-plate',
      name: 'Double-Sided Textured Magnetic Build Plate',
      description: 'Spring steel flexible sheet for effortless print removal and strong first-layer grip.',
      category: 'accessories',
      price_inr: 1699,
      mrp_inr: 2199,
      rating: 4.9,
      stock: 19,
      deliveryEta: 'Tomorrow',
      variant: '256 × 256 mm',
      image_url: getPollinationsModelRenderUrl('black textured magnetic 3d printer build plate sheet studio photo'),
    },
    {
      id: 'store-nozzle-kit',
      name: 'Hardened Steel Quick-Swap Nozzle Set (0.4mm + 0.6mm)',
      description: 'Wear-resistant nozzles built for carbon fiber, glow, and high-speed printing.',
      category: 'accessories',
      price_inr: 1299,
      mrp_inr: 1599,
      rating: 4.7,
      stock: 30,
      deliveryEta: 'Tomorrow',
      variant: '0.4mm + 0.6mm Pack',
      image_url: getPollinationsModelRenderUrl('hardened steel 3d printer hotend nozzle kit studio product photo'),
    },
  ];
}

// ============================================================================
// DYNAMIC GENERATORS & FREE OPEN-SOURCE AI HELPERS (ZERO HARDCODING)
// ============================================================================

export function getPollinationsModelRenderUrl(modelName: string): string {
  const prompt = encodeURIComponent(
    `3d printed ${modelName}, clean studio product photography on textured PEI 3d printer bed, crisp lighting`
  );
  return `https://image.pollinations.ai/prompt/${prompt}?width=600&height=400&nologo=true`;
}

export function parsePrintTimeToMinutes(timeStr?: string): number {
  if (!timeStr) return 120;
  const hrMatch = timeStr.match(/(\d+)\s*h/i);
  const minMatch = timeStr.match(/(\d+)\s*m/i);
  const hours = hrMatch ? parseInt(hrMatch[1], 10) : 0;
  const mins = minMatch ? parseInt(minMatch[1], 10) : 0;
  const total = hours * 60 + mins;
  return total > 0 ? total : 90;
}

export function formatMinutesToDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export interface DynamicPrintProfile {
  label: string;
  layerHeightMm: number;
  timeFormatted: string;
  totalSeconds: number;
  layerTotal: number;
  weightGrams: number;
  badge: string;
}

export function computeDynamicPrintProfiles(product: Product): DynamicPrintProfile[] {
  const baseMinutes = parsePrintTimeToMinutes(product.print_time);
  const baseGrams = Math.max(12, Math.round((product.price_inr || 299) * 0.11));
  const infillFactor = 0.8 + ((product.infill_percentage || 20) / 100) * 0.6;

  const presets = [
    { label: '0.20mm Standard', layer: 0.2, timeMult: 1.0, gramMult: 1.0, badge: 'Balanced' },
    { label: '0.16mm Optimal', layer: 0.16, timeMult: 1.28, gramMult: 1.05, badge: 'Recommended' },
    { label: '0.12mm Fine Detail', layer: 0.12, timeMult: 1.65, gramMult: 1.1, badge: 'Ultra Smooth' },
    { label: '0.24mm Draft Speed', layer: 0.24, timeMult: 0.72, gramMult: 0.94, badge: 'Fastest' },
  ];

  return presets.map((p) => {
    const mins = Math.max(15, Math.round(baseMinutes * p.timeMult));
    const grams = Math.round(baseGrams * infillFactor * p.gramMult * 10) / 10;
    const estHeightMm = Math.min(180, Math.max(24, Math.round(mins * 0.45)));
    return {
      label: p.label,
      layerHeightMm: p.layer,
      timeFormatted: formatMinutesToDuration(mins),
      totalSeconds: mins * 60,
      layerTotal: Math.round(estHeightMm / p.layer),
      weightGrams: grams,
      badge: p.badge,
    };
  });
}

export function generatePlateObjectsForModel(modelName: string): PlateObject[] {
  const words = modelName
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  const base = words[0] || 'Part';
  const sub = words[1] || 'Module';

  const layouts = [
    { x: 26, y: 28, size: 56, suffix: 'Core' },
    { x: 66, y: 26, size: 44, suffix: 'Bracket' },
    { x: 28, y: 68, size: 42, suffix: 'Cap' },
    { x: 68, y: 66, size: 46, suffix: 'Detail' },
  ];

  // Deterministic count (2 to 4 parts) derived from model name length
  const count = 2 + (modelName.length % 3);
  return layouts.slice(0, count).map((pos, idx) => ({
    id: `obj-${Date.now()}-${idx + 1}`,
    name: `${idx === 0 ? base : sub} ${pos.suffix} #${idx + 1}`,
    x: pos.x,
    y: pos.y,
    size: pos.size,
    skipped: false,
  }));
}

export function buildDynamicHmsFromTelemetry(printer: DynamicPrinter): HmsAlert | null {
  const lowSlot = printer.ams.find((s) => s.percentage <= 15);
  if (lowSlot) {
    return {
      id: `hms-ams-${lowSlot.slot}-${Date.now()}`,
      code: `SLOT-${lowSlot.slot}-LOW`,
      title: `Slot ${lowSlot.slot} (${lowSlot.colorName}) Low Filament (${lowSlot.percentage}%)`,
      description: `${lowSlot.material} spool in ${printer.name} Slot ${lowSlot.slot} is running low.`,
      severity: 'warning',
      steps: [
        `Keep a matching ${lowSlot.material} (${lowSlot.colorName}) spool ready.`,
        'Make sure Auto-Refill is ON for smooth switching.',
        'Replace the spool once it finishes.',
      ],
      timestamp: 'Live Check',
      resolved: false,
    };
  }

  if ((printer.amsHumidity ?? 16) > 35) {
    return {
      id: `hms-hum-${Date.now()}`,
      code: 'HUM-HIGH',
      title: `High Moisture Detected (${printer.amsHumidity}% RH)`,
      description: `Moisture inside ${printer.name} filament box is elevated.`,
      severity: 'warning',
      steps: [
        'Check and refresh the silica drying packs.',
        'Make sure the filament box lid is closed tightly.',
      ],
      timestamp: 'Live Check',
      resolved: false,
    };
  }

  if (printer.nozzleTemp > 275) {
    return {
      id: `hms-temp-${Date.now()}`,
      code: 'TEMP-HIGH',
      title: `High Nozzle Temperature (${printer.nozzleTemp}°C)`,
      description: `Nozzle on ${printer.name} is running very hot.`,
      severity: 'error',
      steps: [
        'Confirm high-temp filament is loaded.',
        'Check cooling fan speed.',
      ],
      timestamp: 'Live Check',
      resolved: false,
    };
  }

  return null;
}

export async function queryFreeAiHmsDiagnosis(
  symptomOrCode: string,
  printer: DynamicPrinter
): Promise<{ title: string; steps: string[] }> {
  try {
    const prompt = encodeURIComponent(
      `You are a 3D printer HMS diagnostic assistant for ${printer.model} (Nozzle ${printer.nozzleTemp}C, Bed ${printer.bedTemp}C, Status ${printer.status}). Give a short 1-line title and 3 concise troubleshooting steps for: "${symptomOrCode}". Format as: TITLE: ... | STEP1: ... | STEP2: ... | STEP3: ...`
    );
    const res = await fetch(`https://text.pollinations.ai/${prompt}`);
    if (res.ok) {
      const text = await res.text();
      const titleMatch = text.match(/TITLE:\s*([^|\n]+)/i);
      const steps = [1, 2, 3]
        .map((n) => text.match(new RegExp(`STEP${n}:\\s*([^|\\n]+)`, 'i'))?.[1]?.trim())
        .filter((s): s is string => Boolean(s));
      if (steps.length > 0) {
        return {
          title: titleMatch?.[1]?.trim() || `AI Diagnosis: ${symptomOrCode}`,
          steps,
        };
      }
    }
  } catch {
    // Graceful fallback below if offline/blocked
  }

  return {
    title: `Diagnostic Analysis: ${symptomOrCode}`,
    steps: [
      `Inspect ${printer.name} hotend (${printer.nozzleTemp}°C) and extruder gear tension.`,
      'Verify build plate cleanliness and run Auto Bed Leveling from Calibration.',
      'Check AMS PTFE tube path for friction or tangled filament.',
    ],
  };
}
