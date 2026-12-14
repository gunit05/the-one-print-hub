import React, { useState } from 'react';
import {
  X,
  Bell,
  Trash2,
  ShoppingCart,
  Plus,
  Minus,
  Truck,
} from 'lucide-react';
import { NotificationPrefs, CartItem } from '../lib/dynamicStore';

// ============================================================================
// 1. PUSH NOTIFICATION PREFERENCES MODAL
// ============================================================================
interface NotificationPrefsModalProps {
  open: boolean;
  onClose: () => void;
  prefs: NotificationPrefs;
  onChangePrefs: (next: NotificationPrefs) => void;
}

export const NotificationPrefsModal: React.FC<NotificationPrefsModalProps> = ({
  open,
  onClose,
  prefs,
  onChangePrefs,
}) => {
  if (!open) return null;

  const items: { key: keyof NotificationPrefs; label: string; desc: string }[] = [
    { key: 'printComplete', label: 'Order & Print Updates', desc: 'Notify when your 3D print order is ready or shipped' },
    { key: 'hmsErrors', label: 'Important Account Alerts', desc: 'Instant updates about your orders and saved designs' },
    { key: 'filamentRunout', label: 'Restock & Catalog Alerts', desc: 'Get notified when new materials and models arrive' },
    { key: 'layerMilestones', label: 'Production Milestones', desc: 'Status updates while your custom order is being printed' },
    { key: 'timelapseReady', label: 'Rewards & Offer Alerts', desc: 'Notify when you earn new Creator Rewards points' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <Bell className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Push Notifications</h3>
              <p className="text-[11px] text-slate-500">Real-time order & account alerts</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {items.map((item) => {
            const active = prefs[item.key];
            return (
              <div
                key={item.key}
                onClick={() => onChangePrefs({ ...prefs, [item.key]: !active })}
                className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer hover:border-emerald-300 transition"
              >
                <div>
                  <span className="font-bold text-xs text-slate-800 block">{item.label}</span>
                  <span className="text-[11px] text-slate-500">{item.desc}</span>
                </div>
                <div
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                    active ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                      active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. FULL SHOPPING CART & REWARDS CHECKOUT MODAL
// ============================================================================
interface ShoppingCartModalProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckoutCart: (details: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  }) => Promise<void>;
}

export const ShoppingCartModal: React.FC<ShoppingCartModalProps> = ({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onCheckoutCart,
}) => {
  const [step, setStep] = useState<'cart' | 'shipping'>('cart');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.price_inr * item.quantity, 0);
  const shippingFee = subtotal >= 999 || subtotal === 0 ? 0 : 79;
  const finalTotal = subtotal + shippingFee;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setCheckoutError('Enter a valid Indian 10-digit mobile number.');
      return;
    }
    if (!/^[1-9]\d{5}$/.test(pincode.trim())) {
      setCheckoutError('Enter a valid 6-digit PIN code.');
      return;
    }

    setCheckoutError('');
    setIsSubmitting(true);
    try {
      await onCheckoutCart({
        fullName: fullName.trim(),
        phone: digits,
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      });
      setStep('cart');
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Order could not be placed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                {step === 'cart' ? `Shopping Cart (${cart.reduce((s, i) => s + i.quantity, 0)})` : 'Delivery & Payment'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Free shipping on orders above ₹999
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="text-center py-10 space-y-2">
            <ShoppingCart className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Your cart is empty</p>
            <p className="text-xs text-slate-500">
              Add 3D printed models, filaments, or accessories from the Shop tab.
            </p>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                >
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 truncate">{item.name}</h4>
                    <span className="text-[10px] text-slate-500 block">{item.variant}</span>
                    <span className="text-xs font-extrabold text-emerald-700">₹{item.price_inr}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onUpdateQty(item.id, -1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="w-3 h-3 text-slate-700" />
                    </button>
                    <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                    <button
                      onClick={() => onUpdateQty(item.id, 1)}
                      disabled={item.quantity >= 20}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-slate-700" />
                    </button>
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="flex items-center gap-1">
                  <Truck className="w-3 h-3" /> Delivery
                </span>
                <span>{shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}</span>
              </div>
              <div className="flex justify-between font-black text-sm text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Total</span>
                <span className="text-emerald-700">₹{finalTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              onClick={() => setStep('shipping')}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs cursor-pointer shadow-md transition"
            >
              <span className="text-white">Proceed to Checkout • ₹{finalTotal.toLocaleString('en-IN')}</span>
            </button>
          </>
        ) : (
          <form onSubmit={handlePlaceOrder} className="space-y-2.5 overflow-y-auto pr-1">
            <input
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              required
              placeholder="Phone Number (e.g. +91 98765 43210)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              required
              placeholder="Street Address / Flat / Landmark"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                required
                placeholder="State"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                required
                placeholder="Pincode"
                value={pincode}
                maxLength={6}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
              <span className="font-bold">Cash on Delivery</span> — pay when the parcel arrives.
            </div>

            {checkoutError && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                {checkoutError}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setStep('cart')}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md"
              >
                <span className="text-white">
                  {isSubmitting ? 'Saving order…' : `Place COD Order • ₹${finalTotal.toLocaleString('en-IN')}`}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
