import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Box,
  Printer,
  User,
  Search,
  Bell,
  QrCode,
  Flame,
  Thermometer,
  Fan,
  Pause,
  Square,
  Clock,
  ListOrdered,
  Eye,
  Star,
  ShoppingBag,
  BookOpen,
  HelpCircle,
  FlaskConical,
  Settings,
  ChevronRight,
  CheckCircle2,
  X,
  Plus,
  Heart,
  Gauge,
  Zap,
  Smartphone,
  Camera,
  Layers,
  Sparkles,
  ShieldCheck,
  Upload,
  Trash2,
  Package,
  Ban,
  ShieldAlert,
  Film,
  Wrench,
  Wifi,
  Award,
  Droplets,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import { Product, Category, UserProfile, SiteSettings } from '../types';
import { SupabaseStatus } from '../lib/supabase';
import { ThreeViewer } from './ThreeViewer';
import { AI3DGeneratorModal } from './AI3DGeneratorModal';
import { CheckoutModal } from './CheckoutModal';
import {
  SkipObjectsModal,
  HmsDiagnosticsModal,
  AxisExtruderControlPanel,
  TimelapseSdCardModal,
  CalibrationModal,
  NotificationPrefsModal,
  MakerPrintProfileModal,
  ShoppingCartModal,
  RealPrinterConnectModal,
} from './BambuHandyModules';
import {
  fetchRealPrinterStatus,
  sendRealPrinterCommand,
} from '../lib/realPrinterClient';
import {
  DynamicPrinter,
  DynamicAmsSlot,
  PrintHistoryItem,
  DynamicOrder,
  HmsAlert,
  TimelapseClip,
  NotificationPrefs,
  MakerStats,
  DynamicPrintProfile,
  CartItem,
  StoreItem,
  loadDynamicProducts,
  saveDynamicProduct,
  deleteDynamicProduct,
  loadDynamicPrinters,
  saveDynamicPrinters,
  loadPrintHistory,
  recordPrintHistory,
  clearPrintHistory,
  loadFavorites,
  toggleDynamicFavorite,
  loadBrowsingHistory,
  logBrowsingHistory,
  loadDynamicOrders,
  saveDynamicOrder,
  loadHmsAlerts,
  saveHmsAlerts,
  loadTimelapses,
  saveTimelapses,
  loadNotificationPrefs,
  saveNotificationPrefs,
  loadMakerStats,
  saveMakerStats,
  loadCart,
  saveCart,
  getStoreHardwareCatalog,
  generatePlateObjectsForModel,
  buildDynamicHmsFromTelemetry,
  getPollinationsModelRenderUrl,
} from '../lib/dynamicStore';

interface TheOnePrintAppProps {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  dbStatus: SupabaseStatus;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onOpenAuthModal: () => void;
  onOpenDbModal: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onSelectProduct: (p: Product) => void;
  onOrderProduct: (p: Product) => void;
}

export const TheOnePrintApp: React.FC<TheOnePrintAppProps> = ({
  settings,
  categories,
  products: propProducts,
  selectedCategory,
  onSelectCategory,
  userProfile,
  isAdmin,
  dbStatus: _dbStatus,
  canInstallPwa,
  onInstallPwa,
  onOpenAuthModal,
  onOpenDbModal,
  onOpenAdmin,
  onLogout,
  onSelectProduct,
  onOrderProduct,
}) => {
  // Navigation Tabs: 'models' | 'shop' | 'devices' | 'me'
  const [activeTab, setActiveTab] = useState<'models' | 'shop' | 'devices' | 'me'>('models');

  // Sub-tabs in Models
  const [modelFilter, setModelFilter] = useState<string>(selectedCategory === 'all' ? 'foryou' : selectedCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 1. DYNAMIC PRODUCTS & CATALOG (synced with Supabase + LocalStorage)
  const [dynamicProducts, setDynamicProducts] = useState<Product[]>(() => loadDynamicProducts());

  useEffect(() => {
    if (propProducts && propProducts.length > 0) {
      setDynamicProducts((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        for (const p of propProducts) {
          if (!map.has(p.id)) {
            const safeImg =
              !p.image_url || p.image_url.includes('unsplash.com')
                ? getPollinationsModelRenderUrl(p.name)
                : p.image_url;
            map.set(p.id, { ...p, image_url: safeImg });
          }
        }
        return Array.from(map.values());
      });
    }
  }, [propProducts]);
  const [isUploadModelModalOpen, setIsUploadModelModalOpen] = useState<boolean>(false);
  const [newModelForm, setNewModelForm] = useState({
    name: '',
    category_slug: 'customized',
    description: '',
    price_inr: 499,
    print_time: '2h 30m',
    filament_type: 'PLA+ Pure White',
    tags: 'Functional, Custom',
    imageUrl: '',
  });

  // 2. DYNAMIC PRINTERS & TELEMETRY
  const [printers, setPrinters] = useState<DynamicPrinter[]>(() => loadDynamicPrinters());
  const [activePrinterId, setActivePrinterId] = useState<string>(() => {
    const list = loadDynamicPrinters();
    return list[0]?.id || 'printer-x1c';
  });

  // 3. REAL DYNAMIC HISTORY & WISHLISTS
  const [printHistory, setPrintHistory] = useState<PrintHistoryItem[]>(() => loadPrintHistory());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [browsingIds, setBrowsingIds] = useState<string[]>(() => loadBrowsingHistory());

  // Interactive Modals & Checkout
  const [preview3DModel, setPreview3DModel] = useState<Product | null>(null);
  const [sendToPrinterProduct, setSendToPrinterProduct] = useState<Product | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null);
  const [dynamicOrders, setDynamicOrders] = useState<DynamicOrder[]>(() => loadDynamicOrders());
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState<boolean>(false);
  const [selectedAmsSlot, setSelectedAmsSlot] = useState<number>(1);
  const [printSuccessToast, setPrintSuccessToast] = useState<string | null>(null);

  // App Modals & Triggers
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState<boolean>(false);
  const [isFilamentLibraryOpen, setIsFilamentLibraryOpen] = useState<boolean>(false);
  const [isLearningOpen, setIsLearningOpen] = useState<boolean>(false);
  const [isSupportOpen, setIsSupportOpen] = useState<boolean>(false);
  const [isFeatureLabOpen, setIsFeatureLabOpen] = useState<boolean>(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<boolean>(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState<boolean>(false);
  const [isBrowsingModalOpen, setIsBrowsingModalOpen] = useState<boolean>(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState<boolean>(false);

  // Bambu Handy Feature States
  const [hmsAlerts, setHmsAlerts] = useState<HmsAlert[]>(() => loadHmsAlerts());
  const [timelapses, setTimelapses] = useState<TimelapseClip[]>(() => loadTimelapses());
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [makerStats, setMakerStats] = useState<MakerStats>(() => loadMakerStats());
  const [isSkipModalOpen, setIsSkipModalOpen] = useState<boolean>(false);
  const [isHmsModalOpen, setIsHmsModalOpen] = useState<boolean>(false);
  const [isTimelapseModalOpen, setIsTimelapseModalOpen] = useState<boolean>(false);
  const [isCalibrationModalOpen, setIsCalibrationModalOpen] = useState<boolean>(false);
  const [isNotifPrefsOpen, setIsNotifPrefsOpen] = useState<boolean>(false);
  const [profilePrintProduct, setProfilePrintProduct] = useState<Product | null>(null);
  const [isRealPrinterModalOpen, setIsRealPrinterModalOpen] = useState<boolean>(false);
  const [deviceSubTab, setDeviceSubTab] = useState<'list' | 'add'>('list');
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null);

  // Shopping Platform & Cart State
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [shopCategory, setShopCategory] = useState<'all' | 'filaments' | 'printers' | 'accessories' | 'prints'>('all');
  const [shopSearch, setShopSearch] = useState<string>('');
  const [shopSort, setShopSort] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [storeHardware] = useState<StoreItem[]>(() => getStoreHardwareCatalog());

  // Temperature dialog & AMS config
  const [tempModal, setTempModal] = useState<{ open: boolean; target: 'nozzle' | 'bed'; currentTarget: number }>({
    open: false,
    target: 'nozzle',
    currentTarget: 0,
  });
  const [editingAmsSlot, setEditingAmsSlot] = useState<DynamicAmsSlot | null>(null);

  // Active printer reference (null when no printer is added yet)
  const currentPrinter: DynamicPrinter | null =
    printers.find((p) => p.id === activePrinterId) || printers[0] || null;

  // Save printers to persistent dynamicStore whenever state updates
  useEffect(() => {
    saveDynamicPrinters(printers);
  }, [printers]);

  // =========================================================================
  // REAL-TIME DYNAMIC PHYSICS & TELEMETRY ENGINE
  // =========================================================================
  useEffect(() => {
    const ticker = setInterval(() => {
      setPrinters((prevPrinters) =>
        prevPrinters.map((p) => {
          let updatedNozzle = p.nozzleTemp;
          let updatedBed = p.bedTemp;

          // 1. Nozzle temperature dynamics
          if (p.targetNozzleTemp > 0) {
            if (updatedNozzle < p.targetNozzleTemp) {
              updatedNozzle = Math.min(p.targetNozzleTemp, updatedNozzle + 4);
            } else if (updatedNozzle > p.targetNozzleTemp) {
              updatedNozzle = Math.max(p.targetNozzleTemp, updatedNozzle - 2);
            }
          } else {
            if (updatedNozzle > 25) {
              updatedNozzle = Math.max(25, updatedNozzle - 2);
            }
          }

          // 2. Bed temperature dynamics
          if (p.targetBedTemp > 0) {
            if (updatedBed < p.targetBedTemp) {
              updatedBed = Math.min(p.targetBedTemp, updatedBed + 2);
            } else if (updatedBed > p.targetBedTemp) {
              updatedBed = Math.max(p.targetBedTemp, updatedBed - 1);
            }
          } else {
            if (updatedBed > 24) {
              updatedBed = Math.max(24, updatedBed - 1);
            }
          }

          // 3. Print Job Progress dynamics
          if (p.status === 'printing' && p.currentJob) {
            const speedMultipliers = {
              silent: 0.6,
              standard: 1.0,
              sport: 1.8,
              ludicrous: 3.2,
            };
            const mult = speedMultipliers[p.speedMode] || 1.0;
            const nextProgress = Math.min(100, Math.round(p.currentJob.progress + 1 * mult));
            const nextLayer = Math.min(
              p.currentJob.layerTotal,
              p.currentJob.layerCurrent + Math.ceil(1 * mult)
            );
            const nextElapsed = p.currentJob.elapsedSeconds + Math.round(15 * mult);

            // Job Completed!
            if (nextProgress >= 100) {
              const finishedDuration = `${Math.round(p.currentJob.totalSeconds / 60)} min`;
              const updatedHistory = recordPrintHistory({
                printerName: p.name,
                modelName: p.currentJob.name,
                durationFormatted: finishedDuration,
                filamentUsedGrams: p.currentJob.filamentGrams,
                status: 'Completed',
                timestamp: 'Just now',
                filamentType: p.ams[0]?.material || 'PLA Basic',
              });
              setPrintHistory(updatedHistory);

              // Record dynamic Auto-Timelapse if enabled
              if (p.timelapseEnabled ?? true) {
                const newClip: TimelapseClip = {
                  id: 'tl-' + Date.now(),
                  printerName: p.name,
                  modelName: p.currentJob.name,
                  duration: '00:15',
                  fileSize: `${(8 + (p.currentJob.filamentGrams % 12)).toFixed(1)} MB`,
                  resolution: `${p.cameraQuality === 'SD' ? '720p' : '1080p'} • 30fps`,
                  createdAt: 'Just now',
                  gcodeFile: `${p.currentJob.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.gcode.3mf`,
                  thumbnailUrl: p.currentJob.imageUrl || getPollinationsModelRenderUrl(p.currentJob.name),
                };
                setTimelapses((prev) => [newClip, ...prev]);
              }

              try {
                confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
              } catch {}

              setPrintSuccessToast(`🎉 Print Completed! "${p.currentJob.name}" finished on ${p.name}!`);
              setTimeout(() => setPrintSuccessToast(null), 6000);

              return {
                ...p,
                status: 'idle',
                nozzleTemp: updatedNozzle,
                bedTemp: updatedBed,
                targetNozzleTemp: 0,
                targetBedTemp: 0,
                currentJob: undefined,
              };
            }

            return {
              ...p,
              nozzleTemp: updatedNozzle,
              bedTemp: updatedBed,
              currentJob: {
                ...p.currentJob,
                progress: nextProgress,
                layerCurrent: nextLayer,
                elapsedSeconds: nextElapsed,
              },
            };
          }

          return {
            ...p,
            nozzleTemp: updatedNozzle,
            bedTemp: updatedBed,
          };
        })
      );
    }, 2000);

    return () => clearInterval(ticker);
  }, []);

  // Toggle favorite / wishlist
  const handleToggleFavorite = (productId: string) => {
    const updated = toggleDynamicFavorite(productId);
    setFavoriteIds(updated);
  };

  // Inspect model & log browsing history
  const handleInspectModel = (product: Product) => {
    const updatedBrowsing = logBrowsingHistory(product.id);
    setBrowsingIds(updatedBrowsing);
    onSelectProduct(product);
  };

  // Printer control actions
  const handleTogglePrinterPlay = () => {
    if (!currentPrinter) return;
    if (currentPrinter.isRealHardware) {
      sendRealPrinterCommand(currentPrinter, {
        type: currentPrinter.status === 'printing' ? 'pause' : 'resume',
      });
    }
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id === activePrinterId) {
          const nextStatus = p.status === 'printing' ? 'paused' : 'printing';
          return { ...p, status: nextStatus };
        }
        return p;
      })
    );
  };

  const handleStopPrinter = () => {
    if (!currentPrinter) return;
    if (confirm('Are you sure you want to cancel this active 3D print job?')) {
      const activeJob = currentPrinter.currentJob;
      if (activeJob) {
        const updated = recordPrintHistory({
          printerName: currentPrinter.name,
          modelName: activeJob.name,
          durationFormatted: `${Math.round(activeJob.elapsedSeconds / 60)} min`,
          filamentUsedGrams: Math.round(activeJob.filamentGrams * (activeJob.progress / 100)),
          status: 'Cancelled',
          timestamp: 'Just now',
          filamentType: 'PLA',
        });
        setPrintHistory(updated);
      }

      if (currentPrinter.isRealHardware) {
        sendRealPrinterCommand(currentPrinter, { type: 'stop' });
      }
      setPrinters((prev) =>
        prev.map((p) => {
          if (p.id === activePrinterId) {
            return {
              ...p,
              status: 'idle',
              currentJob: undefined,
              targetNozzleTemp: 0,
              targetBedTemp: 0,
            };
          }
          return p;
        })
      );
    }
  };

  const handleToggleLight = () => {
    setPrinters((prev) =>
      prev.map((p) => (p.id === activePrinterId ? { ...p, chamberLight: !p.chamberLight } : p))
    );
  };

  const handleChangeSpeed = (mode: 'silent' | 'standard' | 'sport' | 'ludicrous') => {
    setPrinters((prev) =>
      prev.map((p) => (p.id === activePrinterId ? { ...p, speedMode: mode } : p))
    );
  };

  // Set temperatures
  const handleApplyTemperature = (val: number) => {
    if (!currentPrinter) return;
    if (currentPrinter.isRealHardware) {
      sendRealPrinterCommand(currentPrinter, {
        type: tempModal.target === 'nozzle' ? 'set_nozzle' : 'set_bed',
        temp: val,
      });
    }
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id === activePrinterId) {
          if (tempModal.target === 'nozzle') {
            return { ...p, targetNozzleTemp: val };
          } else {
            return { ...p, targetBedTemp: val };
          }
        }
        return p;
      })
    );
    setTempModal({ open: false, target: 'nozzle', currentTarget: 0 });
  };

  // Start print job
  const handleStartPrint = () => {
    if (!sendToPrinterProduct || !currentPrinter) return;
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id === activePrinterId) {
          return {
            ...p,
            status: 'printing',
            targetNozzleTemp: 220,
            targetBedTemp: 60,
            currentJob: {
              id: 'job-' + Date.now(),
              name: sendToPrinterProduct.name,
              imageUrl: sendToPrinterProduct.image_url,
              progress: 2,
              elapsedSeconds: 30,
              totalSeconds: 3600 * 2,
              layerCurrent: 6,
              layerTotal: 380,
              filamentGrams: 35.4,
              startedAt: new Date().toLocaleTimeString(),
              plateObjects: generatePlateObjectsForModel(sendToPrinterProduct.name),
            },
          };
        }
        return p;
      })
    );

    setPrintSuccessToast(`Print started: "${sendToPrinterProduct.name}" sent to ${currentPrinter.name}!`);
    setSendToPrinterProduct(null);
    setActiveTab('devices');
    setTimeout(() => setPrintSuccessToast(null), 5000);
  };

  // =========================================================================
  // BAMBU HANDY FEATURE HANDLERS
  // =========================================================================
  useEffect(() => {
    saveHmsAlerts(hmsAlerts);
  }, [hmsAlerts]);

  useEffect(() => {
    saveTimelapses(timelapses);
  }, [timelapses]);

  useEffect(() => {
    saveNotificationPrefs(notifPrefs);
  }, [notifPrefs]);

  useEffect(() => {
    saveMakerStats(makerStats);
  }, [makerStats]);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  // Real Hardware Printer Live Polling (every 3 seconds for real printers)
  useEffect(() => {
    const hasReal = printers.some((p) => p.isRealHardware);
    if (!hasReal) return;

    const poll = async () => {
      for (const p of printers) {
        if (!p.isRealHardware) continue;
        const live = await fetchRealPrinterStatus(p);
        setPrinters((prev) =>
          prev.map((item) => {
            if (item.id !== p.id) return item;
            return {
              ...item,
              status: live.status,
              nozzleTemp: live.nozzleTemp,
              targetNozzleTemp: live.targetNozzleTemp,
              bedTemp: live.bedTemp,
              targetBedTemp: live.targetBedTemp,
              fanSpeed: live.fanSpeed ?? item.fanSpeed,
              lastConnectionError: live.error,
              currentJob:
                live.status === 'printing' || live.status === 'paused'
                  ? {
                      id: item.currentJob?.id || 'real-job',
                      name: live.jobName || item.currentJob?.name || 'Active Print',
                      imageUrl: item.currentJob?.imageUrl,
                      progress: live.progress ?? item.currentJob?.progress ?? 0,
                      elapsedSeconds: live.elapsedSeconds ?? item.currentJob?.elapsedSeconds ?? 0,
                      totalSeconds: item.currentJob?.totalSeconds ?? 3600,
                      layerCurrent: item.currentJob?.layerCurrent ?? 1,
                      layerTotal: item.currentJob?.layerTotal ?? 100,
                      filamentGrams: item.currentJob?.filamentGrams ?? 0,
                      startedAt: item.currentJob?.startedAt || 'Live',
                    }
                  : undefined,
            };
          })
        );
      }
    };

    poll();
    const timer = setInterval(poll, 3000);
    return () => clearInterval(timer);
  }, [printers.filter((p) => p.isRealHardware).map((p) => p.id).join(',')]);

  const handleAddRealPrinter = (newPrinter: DynamicPrinter) => {
    setPrinters((prev) => [newPrinter, ...prev]);
    setActivePrinterId(newPrinter.id);
    setDeviceSubTab('list');
    setActiveTab('devices');
    setPrintSuccessToast(`🔌 Connected real printer: "${newPrinter.name}"`);
    setTimeout(() => setPrintSuccessToast(null), 4500);
  };

  const handleAddToCart = (item: Omit<CartItem, 'quantity'>) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    setPrintSuccessToast(`🛒 Added "${item.name}" to your cart!`);
    setTimeout(() => setPrintSuccessToast(null), 3000);
  };

  const handleUpdateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((c) => c.id !== id));
  };

  const handleCheckoutCart = (details: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    paymentMethod: 'UPI' | 'COD';
    useRewards: boolean;
    discountInr: number;
    pointsUsed: number;
  }) => {
    let latestOrders = dynamicOrders;
    cart.forEach((item, idx) => {
      const newOrder: DynamicOrder = {
        id: `TOPH-${Date.now()}-${idx}`,
        productId: item.id,
        productName: item.name,
        productImage: item.image_url,
        quantity: item.quantity,
        material: item.variant,
        colorName: item.variant.split('•')[0].trim(),
        colorHex: '#10B981',
        infill: 20,
        pricePerUnit: item.price_inr,
        totalPrice: item.price_inr * item.quantity - (idx === 0 ? details.discountInr : 0),
        shippingAddress: {
          fullName: details.fullName,
          phone: details.phone,
          address: details.address,
          city: details.city,
          state: details.state,
          pincode: details.pincode,
        },
        paymentMethod: details.paymentMethod,
        paymentStatus: details.paymentMethod === 'UPI' ? 'Paid' : 'Cash on Delivery',
        orderStatus: 'Order Placed',
        createdAt: 'Just now',
        trackingNumber: `IND-3D-${String(Date.now()).slice(-6)}`,
      };
      latestOrders = saveDynamicOrder(newOrder);
    });
    setDynamicOrders(latestOrders);
    if (details.pointsUsed > 0) {
      setMakerStats((prev) => ({
        ...prev,
        points: Math.max(0, prev.points - details.pointsUsed),
      }));
    }
    setCart([]);
    setIsCartOpen(false);
    setIsOrdersModalOpen(true);
    try {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    } catch {}
    setPrintSuccessToast('🎉 Order placed! Track your shipment in My Orders.');
    setTimeout(() => setPrintSuccessToast(null), 5000);
  };

  const handleToggleSkipObject = (objectId: string) => {
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id !== activePrinterId || !p.currentJob) return p;
        const baseObjects =
          p.currentJob.plateObjects && p.currentJob.plateObjects.length > 0
            ? p.currentJob.plateObjects
            : generatePlateObjectsForModel(p.currentJob.name);
        const updatedObjects = baseObjects.map((o) =>
          o.id === objectId ? { ...o, skipped: !o.skipped } : o
        );
        return {
          ...p,
          currentJob: { ...p.currentJob, plateObjects: updatedObjects },
        };
      })
    );
    setPrintSuccessToast('Build plate object status updated.');
    setTimeout(() => setPrintSuccessToast(null), 3000);
  };

  const handleResolveHmsAlert = (id: string) => {
    setHmsAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: true } : a)));
  };

  const handleScanTelemetryForHms = () => {
    if (!currentPrinter) return;
    const detected = buildDynamicHmsFromTelemetry(currentPrinter);
    if (detected) {
      setHmsAlerts((prev) => [detected, ...prev]);
      setPrintSuccessToast(`Health Notice: ${detected.title}`);
    } else {
      setPrintSuccessToast(`✅ Printer check clean: ${currentPrinter.name} is running smoothly.`);
    }
    setTimeout(() => setPrintSuccessToast(null), 4000);
  };

  const handleAddAiHmsAlert = (alert: HmsAlert) => {
    setHmsAlerts((prev) => [alert, ...prev]);
  };

  const handleDeleteTimelapse = (id: string) => {
    setTimelapses((prev) => prev.filter((c) => c.id !== id));
  };

  const handleJogAxis = (axis: 'x' | 'y' | 'z', delta: number) => {
    if (!currentPrinter) return;
    if (currentPrinter.isRealHardware) {
      sendRealPrinterCommand(currentPrinter, { type: 'jog', axis, delta });
    }
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id !== activePrinterId) return p;
        const pos = p.axisPosition || { x: 128, y: 128, z: 0, homed: true };
        const nextVal = Math.max(0, Math.min(256, pos[axis] + delta));
        return { ...p, axisPosition: { ...pos, [axis]: nextVal } };
      })
    );
  };

  const handleHomeAll = () => {
    if (!currentPrinter) return;
    if (currentPrinter.isRealHardware) {
      sendRealPrinterCommand(currentPrinter, { type: 'home' });
    }
    setPrinters((prev) =>
      prev.map((p) =>
        p.id === activePrinterId
          ? { ...p, axisPosition: { x: 128, y: 128, z: 0, homed: true } }
          : p
      )
    );
    setPrintSuccessToast('All axes homed (X:128, Y:128, Z:0).');
    setTimeout(() => setPrintSuccessToast(null), 3000);
  };

  const handleExtrudeAction = (action: 'extrude' | 'retract' | 'load' | 'unload') => {
    if (!currentPrinter) return;
    if (currentPrinter.nozzleTemp < 170) {
      if (currentPrinter.isRealHardware) {
        sendRealPrinterCommand(currentPrinter, { type: 'stop' });
      }
      setPrinters((prev) =>
        prev.map((p) => (p.id === activePrinterId ? { ...p, targetNozzleTemp: 220 } : p))
      );
      setPrintSuccessToast('Nozzle too cold! Auto-preheating to 220°C before ' + action + '.');
      setTimeout(() => setPrintSuccessToast(null), 4000);
      return;
    }
    setPrintSuccessToast(`Extruder command sent: ${action.toUpperCase()} completed.`);
    setTimeout(() => setPrintSuccessToast(null), 3000);
  };

  const handleFanChange = (channel: 'part' | 'aux' | 'chamber', value: number) => {
    if (!currentPrinter) return;
    if (currentPrinter.isRealHardware && channel === 'part') {
      sendRealPrinterCommand(currentPrinter, { type: 'set_fan', speedPct: value });
    }
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id !== activePrinterId) return p;
        if (channel === 'part') return { ...p, fanSpeed: value };
        if (channel === 'aux') return { ...p, auxFanSpeed: value };
        return { ...p, chamberFanSpeed: value };
      })
    );
  };

  const handleToggleConnectionMode = () => {
    setPrinters((prev) =>
      prev.map((p) =>
        p.id === activePrinterId
          ? { ...p, connectionMode: p.connectionMode === 'lan' ? 'cloud' : 'lan' }
          : p
      )
    );
  };

  const handleToggleAmsAutoRefill = () => {
    setPrinters((prev) =>
      prev.map((p) =>
        p.id === activePrinterId ? { ...p, amsAutoRefill: !(p.amsAutoRefill ?? true) } : p
      )
    );
  };

  const handleToggleTimelapse = () => {
    setPrinters((prev) =>
      prev.map((p) =>
        p.id === activePrinterId ? { ...p, timelapseEnabled: !(p.timelapseEnabled ?? true) } : p
      )
    );
  };

  const handleToggleCameraQuality = () => {
    setPrinters((prev) =>
      prev.map((p) =>
        p.id === activePrinterId
          ? { ...p, cameraQuality: p.cameraQuality === 'SD' ? 'HD' : 'SD' }
          : p
      )
    );
  };

  const handleReprintTimelapseClip = (clip: TimelapseClip) => {
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id !== activePrinterId) return p;
        return {
          ...p,
          status: 'printing',
          targetNozzleTemp: 220,
          targetBedTemp: 60,
          currentJob: {
            id: 'job-' + Date.now(),
            name: clip.modelName,
            imageUrl: clip.thumbnailUrl,
            progress: 1,
            elapsedSeconds: 10,
            totalSeconds: 5400,
            layerCurrent: 2,
            layerTotal: 320,
            filamentGrams: 42.0,
            startedAt: new Date().toLocaleTimeString(),
            plateObjects: generatePlateObjectsForModel(clip.modelName),
          },
        };
      })
    );
    setIsTimelapseModalOpen(false);
    setActiveTab('devices');
    setPrintSuccessToast(`1-Tap Reprint started: "${clip.modelName}"`);
    setTimeout(() => setPrintSuccessToast(null), 4000);
  };

  const handleCalibrationComplete = (type: string) => {
    setPrintSuccessToast(`✅ ${type} calibration completed on ${currentPrinter?.name || 'printer'}!`);
    setTimeout(() => setPrintSuccessToast(null), 4500);
  };

  const handleBoostModel = (productId: string) => {
    const alreadyBoosted = makerStats.boostedProductIds.includes(productId);
    if (alreadyBoosted) return;
    if (makerStats.boostsRemaining <= 0) {
      setPrintSuccessToast('No Boost Tokens left this week! Print more models to earn boosts.');
      setTimeout(() => setPrintSuccessToast(null), 3500);
      return;
    }
    setMakerStats((prev) => ({
      points: prev.points + 15,
      boostsRemaining: prev.boostsRemaining - 1,
      boostedProductIds: [...prev.boostedProductIds, productId],
    }));
    confetti({ particleCount: 40, spread: 50, origin: { y: 0.7 } });
    setPrintSuccessToast('🚀 Model Boosted! +15 Maker Points earned.');
    setTimeout(() => setPrintSuccessToast(null), 3500);
  };

  const handleProfilePrintStart = (
    profile: DynamicPrintProfile,
    amsSlot: number,
    enableTimelapse: boolean
  ) => {
    if (!profilePrintProduct) return;
    const prod = profilePrintProduct;
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id !== activePrinterId) return p;
        return {
          ...p,
          status: 'printing',
          targetNozzleTemp: 220,
          targetBedTemp: 60,
          timelapseEnabled: enableTimelapse,
          currentJob: {
            id: 'job-' + Date.now(),
            name: `${prod.name} (${profile.label})`,
            imageUrl: prod.image_url,
            progress: 2,
            elapsedSeconds: 20,
            totalSeconds: profile.totalSeconds,
            layerCurrent: 5,
            layerTotal: profile.layerTotal,
            filamentGrams: profile.weightGrams,
            startedAt: new Date().toLocaleTimeString(),
            plateObjects: generatePlateObjectsForModel(prod.name),
          },
        };
      })
    );
    setSelectedAmsSlot(amsSlot);
    setMakerStats((prev) => ({ ...prev, points: prev.points + 25 }));
    setProfilePrintProduct(null);
    setActiveTab('devices');
    setPrintSuccessToast(
      `1-Tap Print started: "${prod.name}" (${profile.label}, ${profile.timeFormatted}, AMS A${amsSlot})! +25 Maker Pts`
    );
    setTimeout(() => setPrintSuccessToast(null), 5000);
  };

  // Add new dynamic model
  const handleCreateNewModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModelForm.name.trim()) return;

    const newProduct: Product = {
      id: 'prod-' + Date.now(),
      name: newModelForm.name,
      category_slug: newModelForm.category_slug,
      description: newModelForm.description || 'Custom user uploaded 3D CAD model.',
      price_inr: Number(newModelForm.price_inr) || 499,
      print_time: newModelForm.print_time || '2h 15m',
      filament_type: newModelForm.filament_type || 'PLA+ White',
      infill_percentage: 20,
      layer_height: '0.16mm Standard',
      tags: newModelForm.tags.split(',').map((t) => t.trim()),
      is_featured: false,
      download_available: true,
      image_url:
        newModelForm.imageUrl.trim() ||
        getPollinationsModelRenderUrl(newModelForm.name),
    };

    const updated = saveDynamicProduct(newProduct);
    setDynamicProducts(updated);
    setIsUploadModelModalOpen(false);
    setNewModelForm({
      name: '',
      category_slug: 'customized',
      description: '',
      price_inr: 499,
      print_time: '2h 30m',
      filament_type: 'PLA+ Pure White',
      tags: 'Functional, Custom',
      imageUrl: '',
    });
    setPrintSuccessToast(`"${newProduct.name}" added to live 3D models feed!`);
    setTimeout(() => setPrintSuccessToast(null), 4000);
  };

  const handleDeleteModel = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this model from catalog?')) {
      const updated = deleteDynamicProduct(id);
      setDynamicProducts(updated);
    }
  };

  // Update AMS Slot
  const handleSaveAmsSlot = (slotData: DynamicAmsSlot) => {
    setPrinters((prev) =>
      prev.map((p) => {
        if (p.id === activePrinterId) {
          const updatedAms = p.ams.map((s) => (s.slot === slotData.slot ? slotData : s));
          return { ...p, ams: updatedAms };
        }
        return p;
      })
    );
    setEditingAmsSlot(null);
  };

  // Filter products
  const filteredProducts = dynamicProducts.filter((p) => {
    const matchesSearch =
      searchQuery.trim() === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (modelFilter === 'foryou') return true;
    if (modelFilter === 'trending') return p.is_featured;
    if (modelFilter === 'following') return favoriteIds.includes(p.id);
    if (modelFilter === 'gym') {
      return (
        p.category_slug === 'gym' ||
        p.tags.some((t) => ['gym', 'fitness', 'dumbbell', 'kettlebell', 'workout'].includes(t.toLowerCase()))
      );
    }
    if (modelFilter === 'anime') {
      return (
        p.category_slug === 'anime' ||
        p.tags.some((t) => ['anime', 'dragon', 'collectible', 'diorama'].includes(t.toLowerCase()))
      );
    }
    if (modelFilter === 'decor') {
      return (
        p.category_slug === 'decor' ||
        p.category_slug === 'vases' ||
        p.category_slug === 'organizers' ||
        p.tags.some((t) => ['decor', 'vase', 'lamp', 'organizer', 'aesthetic', 'desk'].includes(t.toLowerCase()))
      );
    }
    if (modelFilter === 'functional') {
      return (
        p.category_slug === 'functional' ||
        p.category_slug === 'puzzles' ||
        p.category_slug === 'toys' ||
        p.tags.some((t) => ['functional', 'mechanical', 'puzzle', 'phone', 'gadget', 'glider'].includes(t.toLowerCase()))
      );
    }
    if (modelFilter === 'customized') {
      return (
        p.category_slug === 'customized' ||
        p.category_slug === 'keychains' ||
        p.tags.some((t) => ['custom', 'spotify', 'keychains', 'gift', 'ai-generated'].includes(t.toLowerCase()))
      );
    }
    return p.category_slug.toLowerCase() === modelFilter.toLowerCase();
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col w-full antialiased">
      {/* Toast Alert */}
      {printSuccessToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[220] bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-white flex-shrink-0" />
          <span className="font-semibold text-xs sm:text-sm text-white">{printSuccessToast}</span>
        </div>
      )}

      {/* Main Responsive Web Container */}
      <div className="w-full flex flex-col bg-white min-h-screen">
        {/* =========================================================================
            HEADER (The One Print Hub)
            ========================================================================= */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 w-full shadow-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 sm:gap-6 w-full">
            {/* Logo & Brand */}
            <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white font-extrabold shadow-md shadow-emerald-500/20 flex-shrink-0">
                <Box className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-base sm:text-lg tracking-tight text-slate-900">The One Print Hub</span>
                  <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-extrabold bg-emerald-100 text-emerald-800 rounded-md tracking-wider uppercase">
                    3D Lab
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-tight hidden xs:block">
                  {settings.tagline || 'Remote 3D Printing & Custom Design Studio'}
                </p>
              </div>
            </div>

            {/* Desktop Navigation Tabs (Responsive) */}
            <nav className="hidden md:flex items-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80">
              <button
                onClick={() => setActiveTab('models')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'models'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Box className="w-4 h-4 text-emerald-600" />
                <span>Models</span>
              </button>

              <button
                onClick={() => setActiveTab('shop')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'shop'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                <span>Shop</span>
              </button>

              <button
                onClick={() => setActiveTab('devices')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'devices'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Printer className="w-4 h-4 text-emerald-600" />
                <span>Printers Live</span>
                {currentPrinter?.status === 'printing' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('me')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'me'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User className="w-4 h-4 text-emerald-600" />
                <span>My Account</span>
              </button>
            </nav>

            {/* Right Header Action Controls */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* AI 3D Studio Trigger */}
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-500/20 transition cursor-pointer"
                title="Generate 3D Model & Code from Prompt"
              >
                <Sparkles className="w-4 h-4 text-white" />
                <span className="text-white font-bold">AI 3D Studio</span>
              </button>

              {/* Shopping Cart Button */}
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 sm:p-2.5 text-slate-700 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition cursor-pointer border border-slate-200"
                title="Shopping Cart"
              >
                <ShoppingCart className="w-4 h-4 text-slate-700" />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-[9px] font-black text-white flex items-center justify-center shadow-xs">
                    {cart.reduce((s, i) => s + i.quantity, 0)}
                  </span>
                )}
              </button>

              {/* My Orders Button */}
              <button
                onClick={() => setIsOrdersModalOpen(true)}
                className="relative p-2 sm:p-2.5 text-slate-700 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition cursor-pointer border border-slate-200"
                title="My Orders & Shipments"
              >
                <Package className="w-4 h-4 text-slate-700" />
                {dynamicOrders.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-600 text-[9px] font-black text-white flex items-center justify-center shadow-xs">
                    {dynamicOrders.length}
                  </span>
                )}
              </button>

              {/* QR Scan / Add Device */}
              <button
                onClick={() => setIsQrModalOpen(true)}
                className="p-2 sm:p-2.5 text-slate-700 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition cursor-pointer border border-slate-200 hidden sm:flex"
                title="Add / Bind 3D Printer"
              >
                <QrCode className="w-4 h-4 text-slate-700" />
              </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className="p-2 text-slate-600 hover:text-emerald-600 hover:bg-slate-100 rounded-lg transition relative cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-5 h-5 text-slate-700" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full" />
              </button>

              {isNotificationOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className="font-bold text-sm text-slate-800">Notifications</span>
                    <button
                      onClick={() => setIsNotificationOpen(false)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-3 mt-3">
                    <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-emerald-900">3D Printer Online</p>
                        <p className="text-[11px] text-emerald-700">{currentPrinter.name} is ready for live jobs.</p>
                        <span className="text-[10px] text-emerald-500 mt-1 block">Live telemetry active</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>
        </header>

        {/* =========================================================================
            TAB 1: MODELS FEED (Real Dynamic 3D Models)
            ========================================================================= */}
        {activeTab === 'models' && (
          <div className="flex-1 pb-28 md:pb-12 bg-[#F8F9FA] w-full">
            {/* Top Search bar & Add Model button */}
            <div className="bg-white border-b border-slate-200/80 py-3.5 shadow-2xs">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 flex items-center">
                    <Search className="w-4 h-4 absolute left-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search 3D models (e.g. glider, kettlebell, dragon)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* + Add / Upload 3D Model Button */}
                  <button
                    onClick={() => setIsUploadModelModalOpen(true)}
                    className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition flex-shrink-0 cursor-pointer shadow-sm"
                    title="Upload STL or Add Custom 3D Model"
                  >
                    <Upload className="w-3.5 h-3.5 text-white" />
                    <span className="hidden sm:inline text-white font-bold">Add Model</span>
                  </button>
                </div>

                {/* Sub-categories horizontal pill bar (Instagram/E-commerce style) */}
                <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 no-scrollbar text-xs font-medium">
                  {[
                    { id: 'foryou', label: '🔥 All Drops' },
                    { id: 'gym', label: '🏋️ Gym & Fitness' },
                    { id: 'anime', label: '🎮 Anime & Gaming' },
                    { id: 'decor', label: '🪴 Aesthetic Decor' },
                    { id: 'functional', label: '🛠️ Tech & Gadgets' },
                    { id: 'customized', label: '🔑 Custom & Gifts' },
                    { id: 'following', label: `❤️ Saved (${favoriteIds.length})` },
                  ].map((tab) => {
                    const isActive = modelFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setModelFilter(tab.id);
                          onSelectCategory(tab.id);
                        }}
                        className={`whitespace-nowrap px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                          isActive
                            ? 'bg-emerald-600 text-white font-bold shadow-sm shadow-emerald-500/20'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3D Spinning Dumbbell Studio Hero Section */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2">
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden p-5 sm:p-7">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left Column: Brand & Value proposition & Quick Tools */}
                  <div className="lg:col-span-6 space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold tracking-wide">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>LIVE 3D LAB • 500MM/S COREXY PRECISION</span>
                    </div>

                    <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight tracking-tight">
                      THE ONE PRINT HUB
                    </h1>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                      High-speed remote 3D printing lab. Print fitness gear, bespoke gym accessories, viral collectibles, functional CAD parts, and generate custom models via Open-Source AI.
                    </p>

                    {/* Quick Action CTAs */}
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        onClick={() => setIsAiModalOpen(true)}
                        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-white" />
                        <span>AI 3D Studio (Prompt to Print)</span>
                      </button>

                      <button
                        onClick={() => {
                          const quoteModal = document.getElementById('custom-quote');
                          if (quoteModal) quoteModal.scrollIntoView({ behavior: 'smooth' });
                          else if (dynamicProducts[0]) onOrderProduct(dynamicProducts[0]);
                          else setIsAiModalOpen(true);
                        }}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-2 cursor-pointer"
                      >
                        <Printer className="w-4 h-4 text-white" />
                        <span>Instant Quote Calculator</span>
                      </button>
                    </div>

                    {/* Hardware Metrics Badges */}
                    <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="font-black text-xs text-slate-900 block">0.08 mm</span>
                        <span className="text-[10px] text-slate-500">Layer Precision</span>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="font-black text-xs text-slate-900 block">500 mm/s</span>
                        <span className="text-[10px] text-slate-500">CoreXY Speed</span>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="font-black text-xs text-emerald-700 block">Pan-India</span>
                        <span className="text-[10px] text-slate-500">Fast Shipping</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Interactive 3D Spinning Dumbbell Turntable Viewport */}
                  <div className="lg:col-span-6">
                    <div className="bg-slate-50 rounded-2xl border border-slate-200 p-2 overflow-hidden shadow-inner relative">
                      <div className="flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-slate-600 border-b border-slate-200/80 mb-1">
                        <span className="flex items-center gap-1.5 font-bold text-slate-800 text-[11px]">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                          3D Interactive Viewport — Live Turntable
                        </span>
                        <span className="text-[10px] bg-slate-200 px-2 py-0.5 rounded text-slate-700 font-mono">
                          256×256 mm Bed
                        </span>
                      </div>

                      <div className="h-[280px] sm:h-[320px] w-full">
                        <ThreeViewer initialModel="dumbbell" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3D Model Grid Feed */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6">
              <div className="flex items-center justify-between pb-3">
                <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Curated & Custom 3D Models
                </h3>
                <span className="text-xs text-slate-500">{filteredProducts.length} models ready to print</span>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3 shadow-xs">
                  <Box className="w-10 h-10 text-emerald-500 mx-auto" />
                  <h3 className="text-base font-extrabold text-slate-900">No 3D Models Yet</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Upload your own 3D model or generate one from a text prompt using AI 3D Studio.
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      onClick={() => setIsUploadModelModalOpen(true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      + Add Model
                    </button>
                    <button
                      onClick={() => setIsAiModalOpen(true)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      AI 3D Studio
                    </button>
                  </div>
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                {filteredProducts.map((product) => {
                  const isLiked = favoriteIds.includes(product.id);
                  return (
                    <div
                      key={product.id}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition group flex flex-col justify-between"
                    >
                      {/* Image & Clean High-Contrast Badges */}
                      <div className="relative aspect-square overflow-hidden bg-slate-100">
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = getPollinationsModelRenderUrl(product.name);
                          }}
                        />

                        {/* Top Left: Print Time & Filament (Clean light badge with crisp dark text) */}
                        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start z-10">
                          <span className="px-2 py-0.5 rounded-md bg-white/95 text-slate-800 backdrop-blur-md text-[10px] font-bold flex items-center gap-1 border border-slate-200/80 shadow-sm">
                            <Clock className="w-3 h-3 text-emerald-600" />
                            <span>{product.print_time}</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white/95 text-slate-800 backdrop-blur-md text-[10px] font-bold border border-slate-200/80 shadow-sm">
                            {product.filament_type.split(' ')[0]}
                          </span>
                        </div>

                        {/* Top Right: Favorite Button (Clean white button) */}
                        <button
                          onClick={() => handleToggleFavorite(product.id)}
                          className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-md transition cursor-pointer z-10 shadow-sm border border-slate-200/80 ${
                            isLiked ? 'bg-red-50 text-red-500' : 'bg-white/95 text-slate-600 hover:text-red-500 hover:bg-white'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-500 text-red-500' : 'text-slate-600'}`} />
                        </button>

                        {/* 3D View Trigger */}
                        <button
                          onClick={() => {
                            setPreview3DModel(product);
                            logBrowsingHistory(product.id);
                          }}
                          className="absolute bottom-2.5 right-2.5 px-2.5 py-1 bg-white/95 hover:bg-white text-slate-800 backdrop-blur-md rounded-lg text-[10px] font-bold shadow-md flex items-center gap-1 transition cursor-pointer z-10"
                        >
                          <Box className="w-3 h-3 text-emerald-600" />
                          3D View
                        </button>
                      </div>

                      {/* Content details */}
                      <div className="p-3.5 flex flex-col flex-1 justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1 text-[11px] text-slate-500">
                            <span className="truncate font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                              {product.category_slug}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-900 font-bold">₹{product.price_inr}</span>
                          </div>

                          <h4
                            onClick={() => handleInspectModel(product)}
                            className="font-bold text-sm text-slate-900 line-clamp-1 hover:text-emerald-600 cursor-pointer"
                          >
                            {product.name}
                          </h4>

                          <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                            {product.description}
                          </p>
                        </div>

                        {/* Bottom Actions */}
                        <div className="pt-3 mt-3 border-t border-slate-100 flex items-center gap-1.5">
                          <button
                            onClick={() => setProfilePrintProduct(product)}
                            className="flex-1 py-2 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer"
                            title="1-Tap Print with Profile & AMS Mapping"
                          >
                            <Printer className="w-3.5 h-3.5 text-white" />
                            <span className="text-white">Print</span>
                          </button>
                          <button
                            onClick={() => handleBoostModel(product.id)}
                            className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                              makerStats.boostedProductIds.includes(product.id)
                                ? 'bg-amber-50 border-amber-300 text-amber-700'
                                : 'bg-slate-50 hover:bg-amber-50 border-slate-200 text-slate-700 hover:text-amber-700'
                            }`}
                            title="Boost Creator Model"
                          >
                            <Zap className="w-3.5 h-3.5 text-amber-500" />
                            <span>{makerStats.boostedProductIds.includes(product.id) ? 'Boosted' : 'Boost'}</span>
                          </button>
                          <button
                            onClick={() =>
                              handleAddToCart({
                                id: product.id,
                                name: product.name,
                                image_url: product.image_url,
                                price_inr: product.price_inr,
                                variant: product.filament_type,
                                category: product.category_slug,
                              })
                            }
                            className="p-2 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-xl text-xs transition cursor-pointer border border-slate-200"
                            title="Add to Cart"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setCheckoutProduct(product)}
                            className="py-2 px-3 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                            title="Instant Shopping Checkout & Address Order"
                          >
                            <span className="text-white">Buy</span>
                          </button>
                          {product.id.startsWith('prod-') && !['prod-glider', 'prod-charizard', 'prod-kettlebell', 'prod-organizer', 'prod-vase', 'prod-gear-cube', 'prod-dragon', 'prod-phone-stand'].includes(product.id) && (
                            <button
                              onClick={(e) => handleDeleteModel(product.id, e)}
                              className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs transition cursor-pointer"
                              title="Delete model from catalog"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-600" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 1B: SHOP (Full E-Commerce Storefront: Printers, Filaments & Prints)
            ========================================================================= */}
        {activeTab === 'shop' && (
          <div className="flex-1 pb-28 md:pb-12 bg-[#F8F9FA] w-full">
            <div className="bg-white border-b border-slate-200/80 py-4">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
                {/* Store Header & Cart CTA */}
                <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                      The One Official Store
                    </span>
                    <h2 className="text-lg sm:text-xl font-black mt-1">
                      3D Printers, Filaments, Plates & Custom Prints
                    </h2>
                    <p className="text-xs text-emerald-50">
                      Free delivery above ₹999 • Redeem your {makerStats.points} Creator Points in cart
                    </p>
                  </div>
                  <button
                    onClick={() => setIsCartOpen(true)}
                    className="px-4 py-2.5 bg-white text-emerald-700 hover:bg-emerald-50 rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-sm cursor-pointer self-start sm:self-center"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>View Cart ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
                  </button>
                </div>

                {/* Search + Sort + Category Pills */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={shopSearch}
                      onChange={(e) => setShopSearch(e.target.value)}
                      placeholder="Search filaments, printers, nozzles, build plates..."
                      className="w-full pl-10 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    />
                  </div>
                  <select
                    value={shopSort}
                    onChange={(e) => setShopSort(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
                    className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar text-xs font-medium pb-1">
                  {[
                    { id: 'all' as const, label: '🛍️ All Store' },
                    { id: 'filaments' as const, label: '🧵 Filaments & Spools' },
                    { id: 'printers' as const, label: '🖨️ 3D Printers' },
                    { id: 'accessories' as const, label: '🔧 Plates & Nozzles' },
                    { id: 'prints' as const, label: '✨ 3D Printed Drops' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setShopCategory(c.id)}
                      className={`whitespace-nowrap px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                        shopCategory === c.id
                          ? 'bg-emerald-600 text-white font-bold shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Store Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
              {storeHardware.length === 0 && dynamicProducts.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3 shadow-xs">
                  <ShoppingBag className="w-10 h-10 text-emerald-500 mx-auto" />
                  <h3 className="text-base font-extrabold text-slate-900">Store Catalog is Empty</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Add a 3D model or create one with AI 3D Studio to list it in your store right away.
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      onClick={() => setIsUploadModelModalOpen(true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      + Add Product
                    </button>
                    <button
                      onClick={() => setIsAiModalOpen(true)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      AI 3D Studio
                    </button>
                  </div>
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {[
                  ...storeHardware.map((item) => ({
                    id: item.id,
                    name: item.name,
                    description: item.description,
                    category: item.category,
                    price_inr: item.price_inr,
                    mrp_inr: item.mrp_inr,
                    rating: item.rating,
                    deliveryEta: item.deliveryEta,
                    variant: item.variant,
                    image_url: item.image_url,
                    rawProduct: null as Product | null,
                  })),
                  ...dynamicProducts.map((p) => ({
                    id: p.id,
                    name: p.name,
                    description: p.description,
                    category: 'prints' as const,
                    price_inr: p.price_inr,
                    mrp_inr: Math.round(p.price_inr * 1.25),
                    rating: 4.9,
                    deliveryEta: '2–3 Days',
                    variant: p.filament_type,
                    image_url: p.image_url,
                    rawProduct: p,
                  })),
                ]
                  .filter((item) => shopCategory === 'all' || item.category === shopCategory)
                  .filter(
                    (item) =>
                      !shopSearch.trim() ||
                      item.name.toLowerCase().includes(shopSearch.toLowerCase()) ||
                      item.description.toLowerCase().includes(shopSearch.toLowerCase())
                  )
                  .sort((a, b) =>
                    shopSort === 'price_asc'
                      ? a.price_inr - b.price_inr
                      : shopSort === 'price_desc'
                      ? b.price_inr - a.price_inr
                      : 0
                  )
                  .map((item) => {
                    const discountPct = Math.round(((item.mrp_inr - item.price_inr) / item.mrp_inr) * 100);
                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative h-44 bg-slate-100 overflow-hidden">
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="w-full h-full object-cover hover:scale-105 transition duration-300"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = getPollinationsModelRenderUrl(item.name);
                              }}
                            />
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                              {discountPct}% OFF
                            </span>
                            <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-white/95 text-slate-800 text-[10px] font-bold shadow-xs">
                              ★ {item.rating}
                            </span>
                          </div>
                          <div className="p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                              <span className="uppercase text-emerald-700">{item.category}</span>
                              <span>Arrives {item.deliveryEta}</span>
                            </div>
                            <h4 className="font-bold text-sm text-slate-900 line-clamp-1">{item.name}</h4>
                            <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
                            <div className="flex items-baseline gap-2 pt-1">
                              <span className="text-base font-black text-slate-900">
                                ₹{item.price_inr.toLocaleString('en-IN')}
                              </span>
                              <span className="text-xs text-slate-400 line-through">
                                ₹{item.mrp_inr.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="p-3.5 pt-0 flex items-center gap-2">
                          <button
                            onClick={() =>
                              handleAddToCart({
                                id: item.id,
                                name: item.name,
                                image_url: item.image_url,
                                price_inr: item.price_inr,
                                variant: item.variant,
                                category: item.category,
                              })
                            }
                            className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                          >
                            <ShoppingCart className="w-3.5 h-3.5 text-white" />
                            <span className="text-white">Add to Cart</span>
                          </button>
                          <button
                            onClick={() => {
                              handleAddToCart({
                                id: item.id,
                                name: item.name,
                                image_url: item.image_url,
                                price_inr: item.price_inr,
                                variant: item.variant,
                                category: item.category,
                              });
                              setIsCartOpen(true);
                            }}
                            className="py-2 px-3 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold cursor-pointer transition"
                          >
                            <span className="text-white">Buy Now</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: DEVICES (Real Dynamic Printer Monitor & Telemetry)
            ========================================================================= */}
        {activeTab === 'devices' && (
          <div className="flex-1 pb-28 md:pb-12 bg-[#F8F9FA] py-6 w-full">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
              {/* Devices Sub-Tabs: My Printers | Add Device */}
              <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 p-1.5 shadow-xs">
                <div className="flex items-center gap-1 flex-1">
                  <button
                    onClick={() => setDeviceSubTab('list')}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      deviceSubTab === 'list'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>My Devices ({printers.length})</span>
                  </button>
                  <button
                    onClick={() => setDeviceSubTab('add')}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      deviceSubTab === 'add'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Device</span>
                  </button>
                </div>
              </div>

              {deviceSubTab === 'add' || !currentPrinter ? (
                <div className="space-y-5">
                  {/* Add Device Hero Card (QR Scan + Bind Device) */}
                  <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
                    <div>
                      <h2 className="text-xl font-black text-slate-900">Add Device</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Scan the QR code on the device screen or connect via Wi-Fi / USB
                      </p>
                    </div>

                    {/* Visual QR Scanner Illustration */}
                    <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-center gap-6 overflow-hidden">
                      <div className="w-28 h-24 rounded-xl bg-slate-700/80 border border-slate-600 flex flex-col items-center justify-center p-2 shadow-inner">
                        <QrCode className="w-12 h-12 text-white" />
                        <span className="text-[9px] text-slate-300 mt-1 font-mono">PRINTER SCREEN</span>
                      </div>

                      <div className="relative w-32 h-40 rounded-2xl bg-slate-950 border-2 border-slate-600 flex items-center justify-center shadow-2xl">
                        <div className="w-20 h-20 rounded-xl border-2 border-emerald-400 flex items-center justify-center relative">
                          <QrCode className="w-12 h-12 text-emerald-400/80" />
                          <div className="absolute inset-x-1 top-1/2 h-0.5 bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                        </div>
                      </div>
                    </div>

                    {/* Bind Device & Scan QR Buttons */}
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        onClick={() => setIsRealPrinterModalOpen(true)}
                        className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-extrabold text-sm shadow-md shadow-emerald-600/20 transition cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Bind Device</span>
                      </button>
                      <button
                        onClick={() => setIsQrModalOpen(true)}
                        className="py-3.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-2xl font-bold text-xs transition cursor-pointer flex items-center justify-center gap-2 border border-slate-200"
                      >
                        <QrCode className="w-4 h-4 text-emerald-600" />
                        <span>Scan QR / Enter PIN</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Start Guide */}
                  <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">Quick Start Guide</h3>
                      <p className="text-xs text-slate-500">From Setup to Your First Print</p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        {
                          id: 'corexy-pro',
                          name: 'The One CoreXY Pro',
                          img: getPollinationsModelRenderUrl('enclosed modern black silver corexy 3d printer studio photo'),
                          steps: [
                            'Unbox and remove the 3 red bed-locking screws inside the chamber.',
                            'Attach the spool holder or 4-slot filament box at the back.',
                            'Power on and scan the screen QR code or connect via Wi-Fi IP.',
                            'Run Auto Bed Leveling once before your first print.',
                          ],
                        },
                        {
                          id: 'corexy-s1',
                          name: 'The One Studio S1',
                          img: getPollinationsModelRenderUrl('sleek enclosed 3d printer with glass door studio photo'),
                          steps: [
                            'Remove protective foam from the print head and linear rails.',
                            'Connect the power cable and turn on the rear power switch.',
                            'Connect to your Wi-Fi network and tap Bind Device above.',
                            'Load PLA filament and start a 15-minute test print.',
                          ],
                        },
                        {
                          id: 'a1-compact',
                          name: 'The One Compact A1',
                          img: getPollinationsModelRenderUrl('compact desktop open frame 3d printer white silver studio photo'),
                          steps: [
                            'Secure the gantry frame to the base with 4 included bolts.',
                            'Snap the magnetic build plate onto the heated bed.',
                            'Plug in via USB cable or connect over local Wi-Fi.',
                            'Tap Flow Tuning in Calibration before printing.',
                          ],
                        },
                        {
                          id: 'dual-ultra',
                          name: 'The One Dual-Head Ultra',
                          img: getPollinationsModelRenderUrl('industrial dual extruder 3d printer studio product photo'),
                          steps: [
                            'Unlock both toolhead carriage clips and check nozzle seating.',
                            'Connect filament tubes to Slots 1–4.',
                            'Link via LAN Bridge or IP address in Bind Device.',
                            'Run Bed Leveling and Vibration Smoothing.',
                          ],
                        },
                      ].map((guide) => {
                        const isOpen = activeGuideId === guide.id;
                        return (
                          <button
                            key={guide.id}
                            onClick={() => setActiveGuideId(isOpen ? null : guide.id)}
                            className={`rounded-2xl border p-3 text-center transition cursor-pointer flex flex-col items-center ${
                              isOpen
                                ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                                : 'bg-slate-50 border-slate-200 hover:border-emerald-300'
                            }`}
                          >
                            <img
                              src={guide.img}
                              alt={guide.name}
                              className="w-full h-28 object-cover rounded-xl mb-2.5 bg-white"
                            />
                            <span className="text-xs font-bold text-slate-900 line-clamp-1">
                              {guide.name}
                            </span>
                            <span className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                              {isOpen ? 'Hide Steps ▲' : 'View Setup ▼'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {activeGuideId && (
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-2">
                        <span className="text-xs font-extrabold text-emerald-900 block">
                          Step-by-Step Setup Checklist
                        </span>
                        {[
                          {
                            id: 'corexy-pro',
                            steps: [
                              'Unbox and remove the 3 red bed-locking screws inside the chamber.',
                              'Attach the spool holder or 4-slot filament box at the back.',
                              'Power on and scan the screen QR code or connect via Wi-Fi IP.',
                              'Run Auto Bed Leveling once before your first print.',
                            ],
                          },
                          {
                            id: 'corexy-s1',
                            steps: [
                              'Remove protective foam from the print head and linear rails.',
                              'Connect the power cable and turn on the rear power switch.',
                              'Connect to your Wi-Fi network and tap Bind Device above.',
                              'Load PLA filament and start a 15-minute test print.',
                            ],
                          },
                          {
                            id: 'a1-compact',
                            steps: [
                              'Secure the gantry frame to the base with 4 included bolts.',
                              'Snap the magnetic build plate onto the heated bed.',
                              'Plug in via USB cable or connect over local Wi-Fi.',
                              'Tap Flow Tuning in Calibration before printing.',
                            ],
                          },
                          {
                            id: 'dual-ultra',
                            steps: [
                              'Unlock both toolhead carriage clips and check nozzle seating.',
                              'Connect filament tubes to Slots 1–4.',
                              'Link via LAN Bridge or IP address in Bind Device.',
                              'Run Bed Leveling and Vibration Smoothing.',
                            ],
                          },
                        ]
                          .find((g) => g.id === activeGuideId)
                          ?.steps.map((step, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                                {i + 1}
                              </span>
                              <span className="pt-0.5">{step}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* Device Switcher Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                  <Printer className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-slate-900">{currentPrinter.name}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        currentPrinter.status === 'printing'
                          ? 'bg-emerald-100 text-emerald-700 animate-pulse'
                          : currentPrinter.status === 'paused'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {currentPrinter.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                    <span>{currentPrinter.model}</span>
                    <span>•</span>
                    <span>IP: {currentPrinter.ipAddress || '192.168.1.100'}</span>
                    <button
                      onClick={handleToggleConnectionMode}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition ${
                        currentPrinter.connectionMode === 'lan'
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      }`}
                      title="Toggle Cloud / LAN-Only Mode"
                    >
                      <Wifi className="w-3 h-3" />
                      {currentPrinter.connectionMode === 'lan' ? 'Local Wi-Fi' : 'Cloud Sync'}
                    </button>
                  </p>
                </div>
              </div>

              {/* Printer Selector */}
              <div className="flex items-center gap-2">
                <select
                  value={activePrinterId}
                  onChange={(e) => setActivePrinterId(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                >
                  {printers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setIsRealPrinterModalOpen(true)}
                  className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shadow-xs"
                  title="Connect Real 3D Printer (Klipper, OctoPrint, USB, LAN)"
                >
                  <Plus className="w-3.5 h-3.5 text-white" />
                  <span className="hidden sm:inline">Connect Real</span>
                </button>
              </div>
            </div>

            {/* Active HMS Alert Banner (Health Management System) */}
            {hmsAlerts.some((a) => !a.resolved) && (
              <div
                onClick={() => setIsHmsModalOpen(true)}
                className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between cursor-pointer hover:bg-amber-100/70 transition shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-amber-900 block">
                      Printer Notice: {hmsAlerts.find((a) => !a.resolved)?.title}
                    </span>
                    <span className="text-[11px] text-amber-700">
                      {hmsAlerts.filter((a) => !a.resolved).length} active alert(s) • Tap to view fix
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-700 flex-shrink-0" />
              </div>
            )}

            {/* Live Camera Stream & Chamber Viewport */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-slate-700">
                  <Camera className="w-4 h-4 text-emerald-600" />
                  <span>Chamber Camera ({currentPrinter.cameraQuality || 'HD'} 30FPS)</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={handleToggleCameraQuality}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {currentPrinter.cameraQuality || 'HD'}
                  </button>
                  <button
                    onClick={handleToggleTimelapse}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 cursor-pointer ${
                      (currentPrinter.timelapseEnabled ?? true)
                        ? 'bg-purple-50 border-purple-200 text-purple-700'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    <Film className="w-3 h-3" />
                    TL {(currentPrinter.timelapseEnabled ?? true) ? 'ON' : 'OFF'}
                  </button>
                  <button
                    onClick={handleToggleLight}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1 transition cursor-pointer ${
                      currentPrinter.chamberLight
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <Zap className="w-3 h-3 text-amber-500" />
                    Light {currentPrinter.chamberLight ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Chamber Preview Viewport */}
              <div
                className={`relative aspect-video w-full overflow-hidden transition-colors duration-500 flex items-center justify-center ${
                  currentPrinter.chamberLight
                    ? 'bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950'
                    : 'bg-slate-950'
                }`}
              >
                {currentPrinter.webcamUrl ? (
                  <img
                    src={currentPrinter.webcamUrl}
                    alt={`${currentPrinter.name} Live Camera`}
                    className={`w-full h-full object-cover transition-all duration-500 ${
                      currentPrinter.chamberLight ? 'brightness-105' : 'brightness-50'
                    }`}
                  />
                ) : currentPrinter.status === 'printing' && currentPrinter.currentJob?.imageUrl ? (
                  <img
                    src={currentPrinter.currentJob.imageUrl}
                    alt={currentPrinter.currentJob.name}
                    className={`w-full h-full object-cover transition-all duration-500 ${
                      currentPrinter.chamberLight ? 'brightness-105' : 'brightness-50'
                    }`}
                  />
                ) : (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <div
                      className={`absolute inset-6 rounded-2xl border transition-all duration-500 ${
                        currentPrinter.chamberLight
                          ? 'border-emerald-400/40 bg-slate-800/60 shadow-[inset_0_0_60px_rgba(16,185,129,0.12)]'
                          : 'border-slate-800 bg-slate-950/90'
                      }`}
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
                        backgroundSize: '28px 28px',
                      }}
                    />
                    <div className="relative z-10 text-center space-y-2">
                      <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-900/90 border border-emerald-500/40 flex items-center justify-center shadow-lg">
                        <Printer className="w-8 h-8 text-emerald-400" />
                      </div>
                      <p className="text-xs font-bold text-white">
                        {currentPrinter.status === 'printing'
                          ? `Printing: ${currentPrinter.currentJob?.name}`
                          : `${currentPrinter.name} • Bed Ready`}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">
                        Nozzle {currentPrinter.nozzleTemp}°C • Bed {currentPrinter.bedTemp}°C
                      </p>
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

                {/* Live HUD Overlay */}
                <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-sm text-white text-[10px] font-mono border border-white/10">
                  {currentPrinter.status === 'printing' && currentPrinter.currentJob
                    ? `Layer ${currentPrinter.currentJob.layerCurrent}/${currentPrinter.currentJob.layerTotal} • ${currentPrinter.currentJob.progress}%`
                    : 'Print Bed Ready'}
                </div>

                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                  <div className="px-2.5 py-1 rounded bg-black/80 text-white font-mono text-[10px] border border-white/10">
                    LIVE • {currentPrinter.cameraQuality || 'HD'} • 30 fps
                  </div>
                  <div className="px-2.5 py-1 rounded bg-black/80 text-white text-[11px] font-semibold truncate max-w-[65%]">
                    {currentPrinter.status === 'printing'
                      ? currentPrinter.currentJob?.name
                      : `${currentPrinter.name} • Idle`}
                  </div>
                </div>
              </div>
            </div>

            {/* Active Print Job Telemetry */}
            {currentPrinter.status === 'printing' && currentPrinter.currentJob && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                      Active Job
                    </span>
                    <h4 className="font-bold text-base text-slate-900">
                      {currentPrinter.currentJob.name}
                    </h4>
                  </div>
                  <span className="text-2xl font-black text-emerald-600">
                    {currentPrinter.currentJob.progress}%
                  </span>
                </div>

                {/* Live Progress Bar */}
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden p-0.5 border border-slate-200">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${currentPrinter.currentJob.progress}%` }}
                  />
                </div>

                {/* Telemetry row */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">CURRENT LAYER</span>
                    <span className="font-bold text-slate-800">
                      {currentPrinter.currentJob.layerCurrent} / {currentPrinter.currentJob.layerTotal}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">ELAPSED TIME</span>
                    <span className="font-bold text-slate-800">
                      {Math.round(currentPrinter.currentJob.elapsedSeconds / 60)} min
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px]">FILAMENT MASS</span>
                    <span className="font-bold text-slate-800">
                      {currentPrinter.currentJob.filamentGrams}g
                    </span>
                  </div>
                </div>

                {/* Print Controls */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleTogglePrinterPlay}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5 text-white" />
                    <span className="text-white">Pause</span>
                  </button>
                  <button
                    onClick={() => setIsSkipModalOpen(true)}
                    className="flex-1 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5 text-amber-700" />
                    <span>Skip Objects</span>
                  </button>
                  <button
                    onClick={handleStopPrinter}
                    className="flex-1 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 text-red-700" />
                    <span>Stop</span>
                  </button>
                </div>
              </div>
            )}

            {/* Bambu Handy Quick Utilities: Calibration, HMS, Timelapses */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                onClick={() => setIsCalibrationModalOpen(true)}
                className="bg-white hover:bg-indigo-50/50 rounded-2xl border border-slate-200 p-3 shadow-sm flex items-center gap-2.5 cursor-pointer transition text-left"
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Calibration</span>
                  <span className="text-[10px] text-slate-400">Bed & Flow</span>
                </div>
              </button>

              <button
                onClick={() => setIsHmsModalOpen(true)}
                className="bg-white hover:bg-rose-50/50 rounded-2xl border border-slate-200 p-3 shadow-sm flex items-center gap-2.5 cursor-pointer transition text-left"
              >
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Printer Health</span>
                  <span className="text-[10px] text-slate-400">
                    {hmsAlerts.filter((a) => !a.resolved).length} Active
                  </span>
                </div>
              </button>

              <button
                onClick={() => setIsTimelapseModalOpen(true)}
                className="bg-white hover:bg-purple-50/50 rounded-2xl border border-slate-200 p-3 shadow-sm flex items-center gap-2.5 cursor-pointer transition text-left"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
                  <Film className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Timelapses</span>
                  <span className="text-[10px] text-slate-400">{timelapses.length} SD Clips</span>
                </div>
              </button>
            </div>

            {/* Thermal Telemetry (Interactive Heaters) */}
            <div className="grid grid-cols-3 gap-3">
              {/* Nozzle */}
              <div
                onClick={() =>
                  setTempModal({
                    open: true,
                    target: 'nozzle',
                    currentTarget: currentPrinter.targetNozzleTemp,
                  })
                }
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm text-center cursor-pointer hover:border-orange-300 transition"
                title="Click to set nozzle temperature"
              >
                <div className="w-8 h-8 mx-auto rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-1.5">
                  <Flame className="w-4 h-4 text-orange-600" />
                </div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  NOZZLE
                </span>
                <div className="font-black text-base text-slate-900 mt-0.5">
                  {currentPrinter.nozzleTemp}°C
                </div>
                <span className="text-[10px] text-emerald-600 font-semibold block">
                  Target: {currentPrinter.targetNozzleTemp}°C ✎
                </span>
              </div>

              {/* Heatbed */}
              <div
                onClick={() =>
                  setTempModal({
                    open: true,
                    target: 'bed',
                    currentTarget: currentPrinter.targetBedTemp,
                  })
                }
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm text-center cursor-pointer hover:border-red-300 transition"
                title="Click to set bed temperature"
              >
                <div className="w-8 h-8 mx-auto rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-1.5">
                  <Thermometer className="w-4 h-4 text-red-600" />
                </div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  HEATBED
                </span>
                <div className="font-black text-base text-slate-900 mt-0.5">
                  {currentPrinter.bedTemp}°C
                </div>
                <span className="text-[10px] text-emerald-600 font-semibold block">
                  Target: {currentPrinter.targetBedTemp}°C ✎
                </span>
              </div>

              {/* Chamber & Fan */}
              <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm text-center">
                <div className="w-8 h-8 mx-auto rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-1.5">
                  <Fan className="w-4 h-4 text-blue-600" />
                </div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  COOLING FAN
                </span>
                <div className="font-black text-base text-slate-900 mt-0.5">
                  {currentPrinter.fanSpeed}%
                </div>
                <span className="text-[10px] text-slate-400">Chamber: {currentPrinter.chamberTemp}°C</span>
              </div>
            </div>

            {/* AMS 4-Slot Filament System (Interactive) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-bold text-sm text-slate-900">AMS 4-Slot Material System</h4>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold inline-flex items-center gap-1">
                    <Droplets className="w-3 h-3" /> {currentPrinter.amsHumidity ?? 16}% RH • Dry
                  </span>
                </div>
                <button
                  onClick={handleToggleAmsAutoRefill}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 cursor-pointer transition ${
                    (currentPrinter.amsAutoRefill ?? true)
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <RefreshCw className="w-3 h-3" />
                  Auto-Refill {(currentPrinter.amsAutoRefill ?? true) ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {currentPrinter.ams.map((slot) => (
                  <div
                    key={slot.slot}
                    onClick={() => setEditingAmsSlot(slot)}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 hover:border-emerald-400 hover:bg-emerald-50/20 cursor-pointer transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400">SLOT {slot.slot}</span>
                      <div
                        className="w-4 h-4 rounded-full border border-slate-300 shadow-sm"
                        style={{ backgroundColor: slot.colorHex }}
                      />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800 block truncate">
                        {slot.material}
                      </span>
                      <span className="text-[10px] text-slate-500 block truncate">
                        {slot.colorName}
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${slot.percentage}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-slate-400 block text-right font-mono">
                      {slot.percentage}% remaining
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Printing Speed Mode */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-emerald-600" />
                  Print Speed Dynamics
                </span>
                <span className="text-xs font-bold text-emerald-600 uppercase">
                  {currentPrinter.speedMode}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[
                  { mode: 'silent', label: 'Silent', speed: '50%' },
                  { mode: 'standard', label: 'Standard', speed: '100%' },
                  { mode: 'sport', label: 'Sport', speed: '180%' },
                  { mode: 'ludicrous', label: 'Ludicrous', speed: '320%' },
                ].map((s) => {
                  const isActive = currentPrinter.speedMode === s.mode;
                  return (
                    <button
                      key={s.mode}
                      onClick={() => handleChangeSpeed(s.mode as any)}
                      className={`py-2 px-1 rounded-xl text-center border transition cursor-pointer ${
                        isActive
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 font-medium'
                      }`}
                    >
                      <span className="block text-[11px]">{s.label}</span>
                      <span className="block text-[9px] text-slate-400">{s.speed}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Motion, Axis Control, Extruder & 3-Channel Fans */}
            <AxisExtruderControlPanel
              printer={currentPrinter}
              onJogAxis={handleJogAxis}
              onHomeAll={handleHomeAll}
              onExtrudeAction={handleExtrudeAction}
              onFanChange={handleFanChange}
            />
                </>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: ME (Real User Profile, Real History, Real Favorites)
            ========================================================================= */}
        {activeTab === 'me' && (
          <div className="flex-1 pb-28 md:pb-12 bg-[#F8F9FA] py-6 w-full">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
              {/* User Profile Card */}
            <div
              onClick={userProfile ? undefined : onOpenAuthModal}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between cursor-pointer hover:border-emerald-300 transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden text-slate-500 shadow-inner">
                  {userProfile?.avatar_url ? (
                    <img
                      src={userProfile.avatar_url}
                      alt={userProfile.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-emerald-600" />
                  )}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-1.5">
                    {userProfile ? userProfile.name || userProfile.email : 'Sign In / Sign Up'}
                    {isAdmin && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        ADMIN
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {userProfile?.email ? userProfile.email : 'Tap to sync prints, quotes & favorites'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400" />
            </div>

            {/* 5 Real Quick Tiles Grid */}
            <div className="grid grid-cols-5 gap-1.5 bg-white rounded-2xl border border-slate-200 p-2.5 shadow-sm text-center">
              {/* Real Orders & Tracking */}
              <button
                onClick={() => setIsOrdersModalOpen(true)}
                className="p-1.5 rounded-xl hover:bg-slate-50 transition flex flex-col items-center gap-1 cursor-pointer relative"
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center relative">
                  <Package className="w-4 h-4 text-indigo-700" />
                  {dynamicOrders.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-indigo-600 text-[9px] font-black text-white flex items-center justify-center">
                      {dynamicOrders.length}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium text-slate-700">Orders ({dynamicOrders.length})</span>
              </button>

              {/* Real Printing History */}
              <button
                onClick={() => setIsHistoryModalOpen(true)}
                className="p-1.5 rounded-xl hover:bg-slate-50 transition flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-emerald-700" />
                </div>
                <span className="text-[10px] font-medium text-slate-700">History ({printHistory.length})</span>
              </button>

              {/* Print Queue */}
              <button
                onClick={() => setActiveTab('devices')}
                className="p-1.5 rounded-xl hover:bg-slate-50 transition flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <ListOrdered className="w-4 h-4 text-blue-700" />
                </div>
                <span className="text-[10px] font-medium text-slate-700">Live Device</span>
              </button>

              {/* Browsing History */}
              <button
                onClick={() => setIsBrowsingModalOpen(true)}
                className="p-1.5 rounded-xl hover:bg-slate-50 transition flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <Eye className="w-4 h-4 text-purple-700" />
                </div>
                <span className="text-[10px] font-medium text-slate-700">Viewed ({browsingIds.length})</span>
              </button>

              {/* Real Ratings & Saved */}
              <button
                onClick={() => setIsFavoritesModalOpen(true)}
                className="p-1.5 rounded-xl hover:bg-slate-50 transition flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Star className="w-4 h-4 text-amber-700" />
                </div>
                <span className="text-[10px] font-medium text-slate-700">Saved ({favoriteIds.length})</span>
              </button>
            </div>

            {/* MakerWorld Rewards & Boosts Card */}
            <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-white rounded-2xl border border-amber-200 p-4 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center">
                  <Award className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <span className="font-extrabold text-sm text-slate-900 block">
                    Creator Rewards: {makerStats.points} Points
                  </span>
                  <span className="text-[11px] text-amber-800">
                    {makerStats.boostsRemaining} Boost Token(s) available • Redeem for filament & models
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                TIER 2
              </span>
            </div>

            {/* Store & Custom 3D Printing Banner */}
            <div
              onClick={() => setActiveTab('shop')}
              className="bg-gradient-to-r from-emerald-50 via-teal-50 to-white text-slate-900 rounded-2xl p-4 shadow-sm flex items-center justify-between cursor-pointer hover:shadow-md transition border border-emerald-200"
            >
              <div className="space-y-0.5">
                <span className="font-black text-base block text-slate-900">The One 3D Store</span>
                <p className="text-xs text-slate-600 font-medium">3D Printers, Filaments, Plates & Custom Prints</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center border border-emerald-200">
                <ShoppingBag className="w-5 h-5 text-emerald-700" />
              </div>
            </div>

            {/* Menu List Items */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm divide-y divide-slate-100">
              {/* AI 3D Model Studio */}
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="w-full p-4 flex items-center justify-between hover:bg-emerald-50/50 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <span className="font-semibold text-sm text-slate-800 flex items-center gap-1.5">
                      AI 3D Model Studio
                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded">
                        NEW
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-400">Generate 3D prints, OpenSCAD code & G-code from prompt</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* Filament Library */}
              <button
                onClick={() => setIsFilamentLibraryOpen(true)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <Layers className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <span className="font-semibold text-sm text-slate-800 block">Filament Technical Library</span>
                    <span className="text-[11px] text-slate-400">PLA, PETG, TPU, ABS, Carbon Fiber real specs</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* Learning */}
              <button
                onClick={() => setIsLearningOpen(true)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <span className="font-semibold text-sm text-slate-800 block">3D Printing Academy</span>
                    <span className="text-[11px] text-slate-400">Slicing optimization & troubleshooting guides</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* Support Center */}
              <button
                onClick={() => setIsSupportOpen(true)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <HelpCircle className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <span className="font-semibold text-sm text-slate-800 block">Direct Support Center</span>
                    <span className="text-[11px] text-slate-400">WhatsApp direct order assistance & helpdesk</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* App Feature Lab */}
              <button
                onClick={() => setIsFeatureLabOpen(true)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <FlaskConical className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <span className="font-semibold text-sm text-slate-800 block">App Feature Lab</span>
                    <span className="text-[11px] text-slate-400">AI spaghetti detection, auto bed mesh</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* Push Notification Preferences */}
              <button
                onClick={() => setIsNotifPrefsOpen(true)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <Bell className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <span className="font-semibold text-sm text-slate-800 block">Push Notification Alerts</span>
                    <span className="text-[11px] text-slate-400">Print complete, safety alerts, filament low & timelapse</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* Timelapses & SD Card Gallery */}
              <button
                onClick={() => setIsTimelapseModalOpen(true)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                    <Film className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <span className="font-semibold text-sm text-slate-800 block">Timelapses & Saved Prints</span>
                    <span className="text-[11px] text-slate-400">Watch recorded print timelapses & 1-tap reprint</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* Cloud Sync Status (Admin Only) */}
              {isAdmin && (
                <button
                  onClick={onOpenDbModal}
                  className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                      <Settings className="w-4 h-4 text-slate-600" />
                    </div>
                    <div>
                      <span className="font-semibold text-sm text-slate-800 block">Cloud Sync Status</span>
                      <span className="text-[11px] text-slate-400">Check account & device sync</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}

              {/* Admin Panel (If Admin) */}
              {isAdmin && (
                <button
                  onClick={onOpenAdmin}
                  className="w-full p-4 flex items-center justify-between bg-emerald-50/50 hover:bg-emerald-50 transition text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="font-bold text-sm text-emerald-950 block">Admin Dashboard</span>
                      <span className="text-[11px] text-emerald-700">Manage orders, models, categories</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-600" />
                </button>
              )}
            </div>

            {/* Logout button */}
            {userProfile && (
              <button
                onClick={onLogout}
                className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-2xl text-xs font-bold transition cursor-pointer"
              >
                Sign Out ({userProfile.email})
              </button>
            )}

            {/* PWA Install Button */}
            {canInstallPwa && (
              <button
                onClick={onInstallPwa}
                className="w-full py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-emerald-800" />
                Install The One Print Hub App on Phone / Desktop
              </button>
            )}
            </div>
          </div>
        )}

        {/* =========================================================================
            BOTTOM NAVIGATION BAR (Mobile Only)
            ========================================================================= */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 flex items-center justify-around py-2.5 w-full shadow-lg md:hidden">
          <button
            onClick={() => setActiveTab('models')}
            className={`flex flex-col items-center gap-1 transition cursor-pointer ${
              activeTab === 'models' ? 'text-emerald-600 font-bold' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Box className="w-6 h-6" />
            <span className="text-[11px]">Models</span>
          </button>

          <button
            onClick={() => setActiveTab('shop')}
            className={`flex flex-col items-center gap-1 transition cursor-pointer ${
              activeTab === 'shop' ? 'text-emerald-600 font-bold' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <ShoppingBag className="w-6 h-6" />
            <span className="text-[11px]">Shop</span>
          </button>

          <button
            onClick={() => setActiveTab('devices')}
            className={`flex flex-col items-center gap-1 transition relative cursor-pointer ${
              activeTab === 'devices' ? 'text-emerald-600 font-bold' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <div className="relative">
              <Printer className="w-6 h-6" />
              {currentPrinter?.status === 'printing' && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
              )}
            </div>
            <span className="text-[11px]">Devices</span>
          </button>

          <button
            onClick={() => setActiveTab('me')}
            className={`flex flex-col items-center gap-1 transition cursor-pointer ${
              activeTab === 'me' ? 'text-emerald-600 font-bold' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <User className="w-6 h-6" />
            <span className="text-[11px]">Me</span>
          </button>
        </nav>
      </div>

      {/* =========================================================================
          INTERACTIVE DYNAMIC MODALS
          ========================================================================= */}

      {/* 1. Add / Upload Custom 3D Model Modal */}
      {isUploadModelModalOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-base text-slate-900">Add / Upload 3D Model</h3>
              </div>
              <button
                onClick={() => setIsUploadModelModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewModel} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Model Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GoPro Handlebar Mount, Spiral Planter..."
                  value={newModelForm.name}
                  onChange={(e) => setNewModelForm({ ...newModelForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category</label>
                  <select
                    value={newModelForm.category_slug}
                    onChange={(e) => setNewModelForm({ ...newModelForm, category_slug: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Price (₹ INR)</label>
                  <input
                    type="number"
                    min="50"
                    step="10"
                    value={newModelForm.price_inr}
                    onChange={(e) => setNewModelForm({ ...newModelForm, price_inr: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Est. Print Time</label>
                  <input
                    type="text"
                    placeholder="e.g. 1h 45m"
                    value={newModelForm.print_time}
                    onChange={(e) => setNewModelForm({ ...newModelForm, print_time: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Filament Type</label>
                  <input
                    type="text"
                    placeholder="e.g. PLA+ Matte Black"
                    value={newModelForm.filament_type}
                    onChange={(e) => setNewModelForm({ ...newModelForm, filament_type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Image URL / Preview</label>
                <input
                  type="url"
                  placeholder="https://... (or leave empty for default 3D render)"
                  value={newModelForm.imageUrl}
                  onChange={(e) => setNewModelForm({ ...newModelForm, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Description</label>
                <textarea
                  rows={2}
                  placeholder="Key features, slicing tolerances, infill recommendations..."
                  value={newModelForm.description}
                  onChange={(e) => setNewModelForm({ ...newModelForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition cursor-pointer"
              >
                Save & Add to 3D Models Feed
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. Temperature Setter Dialog */}
      {tempModal.open && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                Set {tempModal.target === 'nozzle' ? 'Nozzle / Hotend' : 'Heatbed'} Target
              </h3>
              <button
                onClick={() => setTempModal({ open: false, target: 'nozzle', currentTarget: 0 })}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {tempModal.target === 'nozzle' ? (
                <>
                  <button
                    onClick={() => handleApplyTemperature(220)}
                    className="p-2.5 bg-slate-50 hover:bg-orange-50 hover:text-orange-950 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    220°C (PLA)
                  </button>
                  <button
                    onClick={() => handleApplyTemperature(240)}
                    className="p-2.5 bg-slate-50 hover:bg-orange-50 hover:text-orange-950 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    240°C (PETG)
                  </button>
                  <button
                    onClick={() => handleApplyTemperature(255)}
                    className="p-2.5 bg-slate-50 hover:bg-orange-50 hover:text-orange-950 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    255°C (ABS)
                  </button>
                  <button
                    onClick={() => handleApplyTemperature(0)}
                    className="p-2.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-xl text-xs font-bold col-span-3 cursor-pointer"
                  >
                    Turn Heater Off (0°C Cooldown)
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => handleApplyTemperature(55)}
                    className="p-2.5 bg-slate-50 hover:bg-red-50 hover:text-red-950 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    55°C (PLA)
                  </button>
                  <button
                    onClick={() => handleApplyTemperature(70)}
                    className="p-2.5 bg-slate-50 hover:bg-red-50 hover:text-red-950 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    70°C (PETG)
                  </button>
                  <button
                    onClick={() => handleApplyTemperature(90)}
                    className="p-2.5 bg-slate-50 hover:bg-red-50 hover:text-red-950 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    90°C (ABS)
                  </button>
                  <button
                    onClick={() => handleApplyTemperature(0)}
                    className="p-2.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-xl text-xs font-bold col-span-3 cursor-pointer"
                  >
                    Turn Bed Off (0°C Cooldown)
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. AMS Slot Configurator */}
      {editingAmsSlot && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                Configure AMS Slot {editingAmsSlot.slot}
              </h3>
              <button onClick={() => setEditingAmsSlot(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Material Grade</label>
                <select
                  value={editingAmsSlot.material}
                  onChange={(e) => setEditingAmsSlot({ ...editingAmsSlot, material: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs cursor-pointer"
                >
                  <option value="PLA Basic">PLA Basic</option>
                  <option value="PLA Matte">PLA Matte</option>
                  <option value="PETG Basic">PETG Basic</option>
                  <option value="TPU 95A">TPU 95A Flexible</option>
                  <option value="PLA-CF">PLA Carbon Fiber</option>
                  <option value="ABS Tough">ABS Engineering</option>
                  <option value="Silk PLA">Silk Dual-Tone</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Color Swatch</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { name: 'Pure White', hex: '#F8FAFC' },
                    { name: 'Charcoal Black', hex: '#1E293B' },
                    { name: 'Emerald Green', hex: '#10B981' },
                    { name: 'Crimson Red', hex: '#EF4444' },
                    { name: 'Imperial Gold', hex: '#F59E0B' },
                    { name: 'Cyan Blue', hex: '#06B6D4' },
                    { name: 'Purple', hex: '#8B5CF6' },
                  ].map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setEditingAmsSlot({ ...editingAmsSlot, colorHex: c.hex, colorName: c.name })}
                      className={`w-7 h-7 rounded-full border transition cursor-pointer ${
                        editingAmsSlot.colorHex === c.hex ? 'ring-2 ring-emerald-500 scale-110' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-bold text-slate-700">Spool Remaining</span>
                  <span className="font-bold text-emerald-600">{editingAmsSlot.percentage}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  value={editingAmsSlot.percentage}
                  onChange={(e) => setEditingAmsSlot({ ...editingAmsSlot, percentage: Number(e.target.value) })}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => handleSaveAmsSlot(editingAmsSlot)}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Save Spool Configuration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. 3D Model WebGL Viewer Modal */}
      {preview3DModel && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">{preview3DModel.name}</h3>
                <span className="text-xs text-slate-500">Interactive 3D WebGL Turntable</span>
              </div>
              <button
                onClick={() => setPreview3DModel(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4">
              <ThreeViewer initialModel={preview3DModel.category_slug} />
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="font-bold text-sm text-slate-800">₹{preview3DModel.price_inr}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setSendToPrinterProduct(preview3DModel);
                    setPreview3DModel(null);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-white" />
                  <span className="text-white">Print Now</span>
                </button>
                <button
                  onClick={() => {
                    onOrderProduct(preview3DModel);
                    setPreview3DModel(null);
                  }}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-medium cursor-pointer"
                >
                  Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Send To Printer Dialog */}
      {sendToPrinterProduct && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-base text-slate-900">One-Tap 3D Print</h3>
              </div>
              <button
                onClick={() => setSendToPrinterProduct(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3">
              <img
                src={sendToPrinterProduct.image_url}
                alt={sendToPrinterProduct.name}
                className="w-14 h-14 rounded-xl object-cover"
              />
              <div>
                <h4 className="font-bold text-sm text-slate-800">{sendToPrinterProduct.name}</h4>
                <p className="text-xs text-slate-500">
                  Est: {sendToPrinterProduct.print_time} • {sendToPrinterProduct.filament_type}
                </p>
              </div>
            </div>

            {/* Target Printer */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Target Connected Printer</label>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">{currentPrinter.name}</span>
                <span className="text-[10px] text-emerald-600 font-bold uppercase">{currentPrinter.status}</span>
              </div>
            </div>

            {/* Select AMS Spool */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Select Loaded Material Slot</label>
              <div className="grid grid-cols-2 gap-2">
                {currentPrinter.ams.map((slot) => (
                  <button
                    key={slot.slot}
                    type="button"
                    onClick={() => setSelectedAmsSlot(slot.slot)}
                    className={`p-2 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                      selectedAmsSlot === slot.slot
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div
                      className="w-3.5 h-3.5 rounded-full border border-slate-300"
                      style={{ backgroundColor: slot.colorHex }}
                    />
                    <div className="truncate">
                      <span className="text-[11px] block truncate">
                        Slot {slot.slot}: {slot.material}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleStartPrint}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="text-white font-bold">Start Printing on {currentPrinter.name}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Add / Bind Device Modal */}
      {isQrModalOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-center">
            <div className="flex justify-end">
              <button onClick={() => setIsQrModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="font-extrabold text-lg text-slate-900">Add & Bind 3D Printer</h3>
              <p className="text-xs text-slate-500">Scan QR or enter local IP address of your 3D printer</p>
            </div>

            <div className="w-44 h-44 mx-auto p-4 bg-slate-100 border-2 border-dashed border-emerald-500 rounded-3xl flex flex-col items-center justify-center gap-2 relative overflow-hidden">
              <QrCode className="w-20 h-20 text-slate-700" />
              <div className="absolute inset-x-0 h-0.5 bg-emerald-500 animate-pulse shadow-md" />
              <span className="text-[10px] text-emerald-700 font-bold">Scanning Local Network...</span>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  const newP: DynamicPrinter = {
                    id: 'printer-' + Date.now(),
                    name: 'The One Lab A1 Mini',
                    model: 'High-Precision Bed-Slinger',
                    ipAddress: '192.168.1.' + Math.floor(Math.random() * 200 + 50),
                    status: 'idle',
                    nozzleTemp: 24,
                    targetNozzleTemp: 0,
                    bedTemp: 24,
                    targetBedTemp: 0,
                    chamberTemp: 25,
                    fanSpeed: 0,
                    speedMode: 'standard',
                    chamberLight: true,
                    ams: [
                      { slot: 1, material: 'PLA Basic', colorName: 'White', colorHex: '#FFFFFF', percentage: 90, brand: 'The One' },
                      { slot: 2, material: 'PETG Basic', colorName: 'Black', colorHex: '#1E293B', percentage: 80, brand: 'The One' },
                      { slot: 3, material: 'TPU 95A', colorName: 'Cyan', colorHex: '#06B6D4', percentage: 70, brand: 'The One' },
                      { slot: 4, material: 'Silk PLA', colorName: 'Gold', colorHex: '#F59E0B', percentage: 50, brand: 'The One' },
                    ],
                  };
                  const updated = [...printers, newP];
                  setPrinters(updated);
                  setActivePrinterId(newP.id);
                  setDeviceSubTab('list');
                  setActiveTab('devices');
                  setIsQrModalOpen(false);
                  setPrintSuccessToast(`Device bound: "${newP.name}" connected!`);
                  setTimeout(() => setPrintSuccessToast(null), 4000);
                }}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                <span className="text-white font-bold">Bind Discovered Printer</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Real Printing History Modal */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-base text-slate-900">Printing History</h3>
              </div>
              <div className="flex items-center gap-2">
                {printHistory.length > 0 && (
                  <button
                    onClick={() => {
                      if (confirm('Clear all print history?')) {
                        clearPrintHistory();
                        setPrintHistory([]);
                      }
                    }}
                    className="text-xs text-red-500 hover:text-red-700 font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button onClick={() => setIsHistoryModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto py-3 space-y-2.5 flex-1 pr-1">
              {printHistory.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs">
                  No print jobs logged yet. Start a print to record history!
                </div>
              ) : (
                printHistory.map((h) => (
                  <div key={h.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-bold text-xs text-slate-900 block">{h.modelName}</span>
                      <span className="text-[10px] text-slate-500">
                        {h.printerName} • {h.durationFormatted} • {h.filamentUsedGrams}g
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        h.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {h.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 8. Real Favorites Modal */}
      {isFavoritesModalOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="font-bold text-base text-slate-900">Saved Wishlist ({favoriteIds.length})</h3>
              </div>
              <button onClick={() => setIsFavoritesModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-3 space-y-2.5 flex-1 pr-1">
              {dynamicProducts.filter((p) => favoriteIds.includes(p.id)).length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs">
                  No saved models yet. Tap the heart icon on any model!
                </div>
              ) : (
                dynamicProducts
                  .filter((p) => favoriteIds.includes(p.id))
                  .map((p) => (
                    <div key={p.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={p.image_url} alt={p.name} className="w-10 h-10 rounded-lg object-cover" />
                        <div>
                          <span className="font-bold text-xs text-slate-900 block truncate max-w-[170px]">{p.name}</span>
                          <span className="text-[10px] text-slate-500">₹{p.price_inr} • {p.print_time}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setSendToPrinterProduct(p);
                            setIsFavoritesModalOpen(false);
                          }}
                          className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          <span className="text-white">Print</span>
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 9. Real Browsing History Modal */}
      {isBrowsingModalOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-base text-slate-900">Recently Viewed</h3>
              </div>
              <button onClick={() => setIsBrowsingModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-3 space-y-2.5 flex-1 pr-1">
              {dynamicProducts.filter((p) => browsingIds.includes(p.id)).length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs">No recently viewed models.</div>
              ) : (
                dynamicProducts
                  .filter((p) => browsingIds.includes(p.id))
                  .map((p) => (
                    <div key={p.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img src={p.image_url} alt={p.name} className="w-10 h-10 rounded-lg object-cover" />
                        <div>
                          <span className="font-bold text-xs text-slate-900 block truncate max-w-[180px]">{p.name}</span>
                          <span className="text-[10px] text-slate-500">₹{p.price_inr} • {p.filament_type}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setPreview3DModel(p);
                          setIsBrowsingModalOpen(false);
                        }}
                        className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-[10px] font-bold cursor-pointer"
                      >
                        3D View
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 10. Technical Filament Library Modal */}
      {isFilamentLibraryOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-base text-slate-900">The One Filament Engineering Specs</h3>
              </div>
              <button onClick={() => setIsFilamentLibraryOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-3 flex-1 pr-1">
              {[
                {
                  name: 'PLA+ High-Speed Precision',
                  temp: '205°C - 225°C',
                  bed: '45°C - 55°C',
                  desc: 'High stiffness, tight dimensional tolerance (±0.02mm), optimized for CoreXY 300mm/s printing.',
                  speed: 'Up to 300 mm/s',
                  density: '1.24 g/cm³',
                  colors: ['#FFFFFF', '#000000', '#EF4444', '#3B82F6', '#10B981'],
                },
                {
                  name: 'PETG Basic Weatherproof',
                  temp: '235°C - 250°C',
                  bed: '70°C - 80°C',
                  desc: 'High impact resistance, hydrophobic, UV resistant, ideal for functional brackets and outdoor housings.',
                  speed: 'Up to 200 mm/s',
                  density: '1.27 g/cm³',
                  colors: ['#00AE42', '#0284C7', '#DC2626', '#FFFFFF'],
                },
                {
                  name: 'TPU 95A Industrial Flexible',
                  temp: '225°C - 240°C',
                  bed: '35°C - 45°C',
                  desc: 'Elastomeric shock absorbing polymer. High elongation at break (>400%). Perfect for gaskets and phone bumpers.',
                  speed: '40 - 60 mm/s',
                  density: '1.21 g/cm³',
                  colors: ['#000000', '#FFFFFF', '#38BDF8'],
                },
                {
                  name: 'PLA-CF Carbon Fiber Composite',
                  temp: '220°C - 240°C',
                  bed: '50°C - 60°C',
                  desc: 'Short carbon fiber reinforcement. Maximum bending modulus, ultra-matte stealth surface texture.',
                  speed: 'Up to 250 mm/s',
                  density: '1.29 g/cm³',
                  colors: ['#1E293B', '#334155'],
                },
              ].map((f) => (
                <div key={f.name} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{f.name}</span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                      {f.speed}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{f.desc}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>Nozzle: {f.temp}</span>
                    <span>Bed: {f.bed}</span>
                    <span>Density: {f.density}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 11. Learning & Academy Modal */}
      {isLearningOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <h3 className="font-extrabold text-base text-slate-900">3D Printing Engineering Academy</h3>
              </div>
              <button onClick={() => setIsLearningOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-3 flex-1 pr-1">
              {[
                {
                  title: 'First Layer Adhesion Optimization',
                  desc: 'Wash textured PEI build plates with dish soap & warm water. Level bed at 60°C to account for thermal expansion.',
                },
                {
                  title: 'Multi-Color Purge Volume Tuning',
                  desc: 'Reduce filament waste up to 45% by purging into infill and setting specific flush multipliers in slicer.',
                },
                {
                  title: 'Stringing & Retraction Calibration',
                  desc: 'Dry hygroscopic filaments (PETG/TPU) for 6h at 55°C. Set retraction speed to 30 mm/s with 0.8mm distance.',
                },
                {
                  title: 'Input Shaping & Resonance Compensation',
                  desc: 'Run internal accelerometer frequency sweeps to calibrate resonance compensation filters for sharp ringing-free corners.',
                },
              ].map((g, i) => (
                <div key={i} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <h4 className="font-bold text-xs text-slate-800">{g.title}</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">{g.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 12. Support Modal */}
      {isSupportOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-base text-slate-900">Direct Support Center</h3>
              </div>
              <button onClick={() => setIsSupportOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Need custom CAD modeling assistance, commercial batch manufacturing, or technical 3D printer support?
            </p>

            <a
              href={`https://wa.me/${settings.whatsapp}?text=Hi%20The%20One%20Print%20Hub!%20I%20need%20custom%203D%20printing%20support`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              Direct WhatsApp Support (+{settings.whatsapp})
            </a>
          </div>
        </div>
      )}

      {/* 13. App Feature Lab Modal */}
      {isFeatureLabOpen && (
        <div className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-base text-slate-900">App Feature Lab (Experimental)</h3>
              </div>
              <button onClick={() => setIsFeatureLabOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {[
                { title: 'AI Spaghetti & Failure Detection', enabled: true },
                { title: 'First Layer Lidar Scan Auto-Pause', enabled: true },
                { title: 'Auto Timelapse Video Compilation', enabled: true },
                { title: 'Remote Power Off via Smart Plug', enabled: false },
              ].map((f, i) => (
                <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">{f.title}</span>
                  <div className={`w-8 h-4 rounded-full p-0.5 ${f.enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                    <div className={`w-3 h-3 rounded-full bg-white transition-all ${f.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 14. AI 3D Generator Modal */}
      <AI3DGeneratorModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onSendToPrinter={(job) => {
          if (currentPrinter.isRealHardware) {
        sendRealPrinterCommand(currentPrinter, { type: 'stop' });
      }
      setPrinters((prev) =>
            prev.map((p) => {
              if (p.id === activePrinterId) {
                return {
                  ...p,
                  status: 'printing',
                  targetNozzleTemp: 220,
                  targetBedTemp: 60,
                  currentJob: {
                    id: 'ai-job-' + Date.now(),
                    name: job.name,
                    progress: 2,
                    elapsedSeconds: 15,
                    totalSeconds: 3600 * 2,
                    layerCurrent: 4,
                    layerTotal: 340,
                    filamentGrams: job.weight,
                    startedAt: new Date().toLocaleTimeString(),
                  },
                };
              }
              return p;
            })
          );
          setPrintSuccessToast(`AI Model "${job.name}" sent to ${currentPrinter.name}!`);
          setActiveTab('devices');
          setTimeout(() => setPrintSuccessToast(null), 5000);
        }}
        onOrderPrint={(name) => {
          const aiProduct: Product = {
            id: 'ai-' + Date.now(),
            name,
            description: 'Custom AI Generated 3D Print',
            category_slug: 'customized',
            image_url: getPollinationsModelRenderUrl(name),
            price_inr: 499,
            print_time: '2h 15m',
            filament_type: 'PLA+ / PETG',
            infill_percentage: 20,
            layer_height: '0.16mm Standard',
            tags: ['AI Generated', 'Custom'],
            is_featured: false,
            download_available: true,
          };
          setIsAiModalOpen(false);
          setCheckoutProduct(aiProduct);
        }}
        onListModelInStore={(prod) => {
          const updated = saveDynamicProduct(prod);
          setDynamicProducts(updated);
          setPrintSuccessToast(`✨ "${prod.name}" is now live in the store feed!`);
          setTimeout(() => setPrintSuccessToast(null), 5000);
        }}
        onBuyNow={(prod) => {
          setIsAiModalOpen(false);
          setCheckoutProduct(prod);
        }}
      />

      {/* 15. Real E-Commerce Shopping Checkout Modal */}
      <CheckoutModal
        product={checkoutProduct}
        onClose={() => setCheckoutProduct(null)}
        onOrderSuccess={(order) => {
          setDynamicOrders(loadDynamicOrders());
          setPrintSuccessToast(`🛍️ Order Placed! Tracking ID: #${order.id.slice(-6).toUpperCase()}`);
          setTimeout(() => setPrintSuccessToast(null), 6000);
        }}
      />

      {/* 16. My Orders & Delivery Tracking Modal */}
      {isOrdersModalOpen && (
        <div className="fixed inset-0 z-[180] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Package className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg text-slate-900">My Orders & Shipments</h3>
                  <p className="text-xs text-slate-500 font-medium">Real-time dynamic order fulfillment & dispatch tracking</p>
                </div>
              </div>
              <button
                onClick={() => setIsOrdersModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {dynamicOrders.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 mx-auto flex items-center justify-center text-slate-400">
                  <ShoppingBag className="w-8 h-8 text-slate-400" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">No Orders Placed Yet</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                    Select any 3D print in the catalog or generate your own model with AI Studio, then click "Buy Now" to checkout with your address.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsOrdersModalOpen(false);
                    setActiveTab('models');
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Browse Store Catalog
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {dynamicOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-emerald-300 transition shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-black text-slate-900">
                            {ord.trackingNumber || `#${ord.id.slice(-8).toUpperCase()}`}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              ord.orderStatus === 'Delivered'
                                ? 'bg-emerald-100 text-emerald-800'
                                : ord.orderStatus === 'Dispatched'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ord.orderStatus}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">{ord.createdAt}</span>
                        </div>
                        <h4 className="font-extrabold text-sm text-slate-900 mt-1">{ord.productName}</h4>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-sm text-emerald-700">₹{ord.totalPrice}</span>
                        <span className="block text-[10px] font-medium text-slate-500 uppercase">{ord.paymentMethod}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-white p-2.5 rounded-xl border border-slate-100">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Material</span>
                        <span className="font-semibold text-slate-800">{ord.material}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Color / Qty</span>
                        <span className="font-semibold text-slate-800">{ord.colorName} (x{ord.quantity})</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Infill</span>
                        <span className="font-semibold text-slate-800">{ord.infill}%</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Payment Status</span>
                        <span className="font-semibold text-emerald-700">{ord.paymentStatus}</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600 flex items-start gap-1.5 pt-1 border-t border-slate-100">
                      <span className="font-semibold text-slate-700 flex-shrink-0">Ship to:</span>
                      <span className="truncate">
                        {ord.shippingAddress.fullName}, {ord.shippingAddress.address}, {ord.shippingAddress.city} ({ord.shippingAddress.state}) - {ord.shippingAddress.pincode} (📞 {ord.shippingAddress.phone})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {currentPrinter && (
        <>
          <SkipObjectsModal
            open={isSkipModalOpen}
            onClose={() => setIsSkipModalOpen(false)}
            printer={currentPrinter}
            onToggleSkipObject={handleToggleSkipObject}
          />
          <HmsDiagnosticsModal
            open={isHmsModalOpen}
            onClose={() => setIsHmsModalOpen(false)}
            printer={currentPrinter}
            alerts={hmsAlerts}
            onResolveAlert={handleResolveHmsAlert}
            onScanTelemetry={handleScanTelemetryForHms}
            onAddAiAlert={handleAddAiHmsAlert}
          />
          <CalibrationModal
            open={isCalibrationModalOpen}
            onClose={() => setIsCalibrationModalOpen(false)}
            printer={currentPrinter}
            onCalibrationComplete={handleCalibrationComplete}
          />
          <MakerPrintProfileModal
            product={profilePrintProduct}
            printer={currentPrinter}
            onClose={() => setProfilePrintProduct(null)}
            onStartPrint={handleProfilePrintStart}
          />
        </>
      )}
      <TimelapseSdCardModal
        open={isTimelapseModalOpen}
        onClose={() => setIsTimelapseModalOpen(false)}
        clips={timelapses}
        onReprintFile={handleReprintTimelapseClip}
        onDeleteClip={handleDeleteTimelapse}
      />
      <NotificationPrefsModal
        open={isNotifPrefsOpen}
        onClose={() => setIsNotifPrefsOpen(false)}
        prefs={notifPrefs}
        onChangePrefs={setNotifPrefs}
      />
      <ShoppingCartModal
        open={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        makerPoints={makerStats.points}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckoutCart={handleCheckoutCart}
      />
      <RealPrinterConnectModal
        open={isRealPrinterModalOpen}
        onClose={() => setIsRealPrinterModalOpen(false)}
        onAddPrinter={handleAddRealPrinter}
      />
    </div>
  );
};
export default TheOnePrintApp;
