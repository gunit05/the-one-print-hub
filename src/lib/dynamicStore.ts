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
  protocol?: 'simulated' | 'moonraker' | 'octoprint' | 'usb_serial' | 'lan_bridge';
  endpointUrl?: string;
  accessCode?: string;
  serialNumber?: string;
  webcamUrl?: string;
  isRealHardware?: boolean;
  lastConnectionError?: string;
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
  orderNumber?: string;
  items?: OrderLineItem[];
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
  orderStatus: 'Order Placed' | 'In 3D Print Queue' | 'Printing' | 'Quality Check' | 'Dispatched' | 'Delivered' | 'Cancelled';
  createdAt: string;
  trackingNumber?: string;
}

export interface OrderLineItem {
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
}

// ============================================================================
// REAL CURATED INITIAL 3D PRINTS & CAD MODELS
// ============================================================================

export const REAL_INITIAL_PRODUCTS: Product[] = [];

export const REAL_INITIAL_PRINTERS: DynamicPrinter[] = [];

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

const LEGACY_SEED_PRODUCT_IDS = new Set([
  'prod-dumbbell',
  'prod-kettlebell',
  'prod-charizard',
  'prod-dragon',
  'prod-moon-lamp',
  'prod-vase',
  'prod-organizer',
  'prod-gear-cube',
  'prod-phone-stand',
  'prod-spotify',
  'prod-spotify-tag',
  'prod-glider',
]);

export function loadDynamicProducts(): Product[] {
  const stored = getLocalStorage<Product[]>(STORAGE_KEYS.PRODUCTS, []);
  const cleaned = stored
    .filter((p) => !LEGACY_SEED_PRODUCT_IDS.has(p.id))
    .map((p) =>
      p.image_url?.includes('unsplash.com')
        ? { ...p, image_url: getPollinationsModelRenderUrl(p.name) }
        : p
    );
  if (cleaned.length !== stored.length) {
    setLocalStorage(STORAGE_KEYS.PRODUCTS, cleaned);
  }
  return cleaned;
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
  const stored = getLocalStorage<DynamicPrinter[]>(STORAGE_KEYS.PRINTERS, []);
  const cleaned = stored.filter((p) => p.isRealHardware === true);
  if (cleaned.length !== stored.length) {
    setLocalStorage(STORAGE_KEYS.PRINTERS, cleaned);
  }
  return cleaned;
}

export function saveDynamicPrinters(printers: DynamicPrinter[]): void {
  setLocalStorage(STORAGE_KEYS.PRINTERS, printers);
}

// ============================================================================
// REAL PRINT HISTORY
// ============================================================================

export function loadPrintHistory(): PrintHistoryItem[] {
  return getLocalStorage<PrintHistoryItem[]>(STORAGE_KEYS.HISTORY, []).filter(
    (h) => !['hist-1', 'hist-2', 'hist-3'].includes(h.id)
  );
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
  return getLocalStorage<string[]>(STORAGE_KEYS.FAVORITES, []);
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
  return getLocalStorage<string[]>(STORAGE_KEYS.BROWSING, []);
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
  return getLocalStorage<AdminInquiry[]>(STORAGE_KEYS.INQUIRIES, []).filter(
    (i) => !['inq-seed-1', 'inq-seed-2'].includes(i.id)
  );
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
  return getLocalStorage<DynamicOrder[]>(STORAGE_KEYS.ORDERS, []).filter(
    (o) => o.id !== 'TOPH-78219'
  );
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
  return getLocalStorage<HmsAlert[]>(STORAGE_KEYS.HMS_ALERTS, []).filter(
    (a) => a.id !== 'hms-1'
  );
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
  const stats = getLocalStorage<MakerStats>(STORAGE_KEYS.MAKER_STATS, {
    points: 0,
    boostsRemaining: 3,
    boostedProductIds: [],
  });
  if (stats.points >= 240 && stats.boostedProductIds.length === 0) {
    const clean = { points: 0, boostsRemaining: 3, boostedProductIds: [] };
    setLocalStorage(STORAGE_KEYS.MAKER_STATS, clean);
    return clean;
  }
  return stats;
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
  return getLocalStorage<StoreItem[]>('the_one_dynamic_store_items', []);
}

export function saveStoreHardwareCatalog(items: StoreItem[]): void {
  setLocalStorage('the_one_dynamic_store_items', items);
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
      'Check filament guide tube for friction or tangles.',
    ],
  };
}
