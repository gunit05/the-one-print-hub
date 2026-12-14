import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  X,
  ShoppingBag,
  CheckCircle2,
  Clock,
  MapPin,
  CreditCard,
  DollarSign,
  MessageCircle,
  Printer,
} from 'lucide-react';
import { Product } from '../types';
import { DynamicOrder } from '../lib/dynamicStore';
import { placePrintHubOrder } from '../lib/supabase';

interface CheckoutModalProps {
  product: Product | null;
  onClose: () => void;
  onOrderSuccess?: (order: DynamicOrder) => void;
  whatsappNumber?: string;
}

const MATERIAL_OPTIONS = [
  { id: 'pla', name: 'PLA+ Premium', desc: 'High-speed, smooth finish, rigid', extraPrice: 0 },
  { id: 'petg', name: 'PETG Tough', desc: 'Waterproof, heat & UV resistant', extraPrice: 50 },
  { id: 'tpu', name: 'TPU Flexible 95A', desc: 'Impact absorbing, rubber-like', extraPrice: 100 },
  { id: 'cf', name: 'Carbon Fiber Matte', desc: 'Ultra-stiff, aerospace grade', extraPrice: 150 },
  { id: 'silk', name: 'Silk Dual-Color', desc: 'High-gloss dichromatic sheen', extraPrice: 80 },
];

const COLOR_SWATCHES = [
  { name: 'Charcoal Black', hex: '#1E293B' },
  { name: 'Pure White', hex: '#F8FAFC' },
  { name: 'Emerald Green', hex: '#00AE42' },
  { name: 'Silk Gold', hex: '#F59E0B' },
  { name: 'Crimson Red', hex: '#EF4444' },
  { name: 'Royal Blue', hex: '#2563EB' },
];

const INFILL_OPTIONS = [
  { value: 15, label: '15% Lightweight', desc: 'Display & decorative' },
  { value: 30, label: '30% Functional', desc: 'Recommended balance' },
  { value: 60, label: '60% Heavy-Duty', desc: 'Maximum structural load' },
];

const ORDER_STEPS: DynamicOrder['orderStatus'][] = [
  'Order Placed',
  'In 3D Print Queue',
  'Printing',
  'Quality Check',
  'Dispatched',
  'Delivered',
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  product,
  onClose,
  onOrderSuccess,
  whatsappNumber = '919876543210',
}) => {
  if (!product) return null;

  // Customization state
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedMaterial, setSelectedMaterial] = useState(MATERIAL_OPTIONS[0]);
  const [selectedColor, setSelectedColor] = useState(COLOR_SWATCHES[0]);
  const [selectedInfill, setSelectedInfill] = useState<number>(30);
  const [customNotes, setCustomNotes] = useState<string>('');

  // Shipping state
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [state, setState] = useState<string>('Goa');
  const [pincode, setPincode] = useState<string>('');

  // Payment state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [confirmedOrder, setConfirmedOrder] = useState<DynamicOrder | null>(null);
  const [submissionError, setSubmissionError] = useState('');

  // Financial Calculations
  const unitPrice = product.price_inr + selectedMaterial.extraPrice;
  const subtotal = unitPrice * quantity;
  const shippingFee = subtotal >= 999 ? 0 : 79;
  const grandTotal = subtotal + shippingFee;

  // Handle Order Placement
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    const digits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setSubmissionError('Please enter a valid Indian 10-digit mobile number.');
      return;
    }
    if (!/^[1-9]\d{5}$/.test(pincode.trim())) {
      setSubmissionError('Please enter a valid 6-digit PIN code.');
      return;
    }

    setSubmissionError('');
    setIsSubmitting(true);
    try {
      const newOrder = await placePrintHubOrder([{
        productId: product.id,
        quantity,
        material: selectedMaterial.name,
        colorName: selectedColor.name,
        colorHex: selectedColor.hex,
        infill: selectedInfill,
        customNotes: customNotes.trim(),
      }], {
        fullName: fullName.trim(),
        phone: digits,
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
      });
      setConfirmedOrder(newOrder);
      onOrderSuccess?.(newOrder);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#00AE42', '#F59E0B', '#3B82F6', '#8B5CF6'],
      });
    } catch (err: unknown) {
      setSubmissionError(err instanceof Error ? err.message : 'Order could not be placed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // WhatsApp Order Link Generator
  const generateWhatsAppLink = (order: DynamicOrder) => {
    const text = encodeURIComponent(
      `*NEW 3D PRINT ORDER #${order.orderNumber || order.id}*\n` +
      `Tracking code: ${order.trackingNumber || 'available in the order receipt'}\n` +
      `--------------------------------\n` +
      `*Item:* ${order.productName} (Qty: ${order.quantity})\n` +
      `*Material:* ${order.material}\n` +
      `*Color:* ${order.colorName}\n` +
      `*Infill:* ${order.infill}%\n` +
      `*Total Price:* ₹${order.totalPrice} INR\n` +
      `*Payment:* ${order.paymentMethod}\n` +
      `--------------------------------\n` +
      `*Shipping To:*\n` +
      `${order.shippingAddress.fullName}\n` +
      `Phone: ${order.shippingAddress.phone}\n` +
      `${order.shippingAddress.address}, ${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode}\n` +
      (order.customNotes ? `*Notes:* ${order.customNotes}\n` : '') +
      `--------------------------------\n` +
      `Please confirm my print order with estimated dispatch date. Thank you!`
    );
    return `https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${text}`;
  };

  return (
    <div className="fixed inset-0 z-[180] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col animate-scale-in">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 flex items-center gap-2">
                {confirmedOrder ? 'Order Confirmed!' : '3D Print Order Checkout'}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  {confirmedOrder ? 'Queued for Printing' : 'The One Hub Store'}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {confirmedOrder
                  ? `Order #${confirmedOrder.orderNumber} • Track with ${confirmedOrder.trackingNumber}`
                  : 'Configure material, enter delivery address & confirm instant 3D print order'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-200/80 text-slate-400 hover:text-slate-600 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        {confirmedOrder ? (
          /* ================================================================
             SCREEN 2: ORDER SUCCESS RECEIPT & TRACKING
             ================================================================ */
          <div className="overflow-y-auto p-5 sm:p-8 space-y-6 flex-1 text-slate-900">
            {/* Top Confirmed Banner */}
            <div className="bg-gradient-to-br from-emerald-50 via-teal-50 to-white rounded-2xl p-6 border border-emerald-200 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-600/30">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Cash on Delivery • Order saved</span>
                <h4 className="text-xl sm:text-2xl font-black text-slate-900">Thank You for Your Order!</h4>
                <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
                    We have saved your order. Keep the tracking code below and contact us on WhatsApp for updates.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-emerald-200 shadow-sm text-xs font-mono font-bold text-slate-800">
                <span>ORDER:</span>
                <span className="text-emerald-700 font-extrabold">{confirmedOrder.orderNumber}</span>
                <span className="text-slate-300">|</span>
                <span>TRACK:</span>
                <span className="text-slate-600">{confirmedOrder.trackingNumber}</span>
              </div>
            </div>

            {/* Live 3D Print Job Progress Steps */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h5 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                Live Order & Production Timeline
              </h5>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center text-xs">
                {ORDER_STEPS.map((step, index) => {
                  const reached = ORDER_STEPS.indexOf(confirmedOrder.orderStatus) >= index;
                  return (
                    <div key={step} className={`p-3 rounded-xl space-y-1 border ${
                      reached ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className={`w-2.5 h-2.5 rounded-full mx-auto ${reached ? 'bg-emerald-600' : 'bg-slate-300'}`} />
                      <span className="font-bold text-slate-900 block">{step}</span>
                      <span className={`text-[10px] ${reached ? 'text-emerald-700' : 'text-slate-400'}`}>
                        {reached ? 'Complete' : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Order Invoice Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product Info */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={confirmedOrder.productImage}
                    alt={confirmedOrder.productName}
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                  />
                  <div>
                    <h5 className="font-bold text-sm text-slate-900 line-clamp-1">{confirmedOrder.productName}</h5>
                    <p className="text-xs text-slate-500">Qty: {confirmedOrder.quantity} • Infill: {confirmedOrder.infill}%</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        {confirmedOrder.material}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900">₹{confirmedOrder.totalPrice}</span>
                    </div>
                  </div>
                </div>
                <div className="text-xs text-slate-600 pt-2 border-t border-slate-200/80 space-y-1">
                  <div className="flex justify-between">
                    <span>Payment Method:</span>
                    <span className="font-bold text-slate-800">{confirmedOrder.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Payment Status:</span>
                    <span className="font-bold text-slate-700">{confirmedOrder.paymentStatus}</span>
                  </div>
                </div>
              </div>

              {/* Delivery Address */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-xs">
                <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block">Shipping Address</span>
                <p className="font-bold text-sm text-slate-900">{confirmedOrder.shippingAddress.fullName}</p>
                <p className="text-slate-600 leading-relaxed">
                  {confirmedOrder.shippingAddress.address}, {confirmedOrder.shippingAddress.city},{' '}
                  {confirmedOrder.shippingAddress.state} - {confirmedOrder.shippingAddress.pincode}
                </p>
                <p className="text-slate-500 font-mono">Phone: {confirmedOrder.shippingAddress.phone}</p>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3 justify-end">
              <a
                href={generateWhatsAppLink(confirmedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
              >
                <MessageCircle className="w-4 h-4 text-white" />
                <span>Send Receipt on WhatsApp</span>
              </a>
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          /* ================================================================
             SCREEN 1: CHECKOUT FORM (Customization, Address & Payment)
             ================================================================ */
          <form onSubmit={handlePlaceOrder} className="overflow-y-auto p-4 sm:p-6 space-y-6 flex-1 text-slate-900">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* LEFT COLUMN: Customization & Item Overview (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                {/* Product Card Overview */}
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3">
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-20 h-20 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {product.category_slug}
                    </span>
                    <h4 className="font-extrabold text-sm text-slate-900 truncate mt-1">{product.name}</h4>
                    <p className="text-xs text-slate-500">Est. Print Time: {product.print_time}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-base font-black text-slate-900">₹{unitPrice}</span>
                      <span className="text-[11px] text-slate-400">per piece</span>
                    </div>
                  </div>
                </div>

                {/* 1. Quantity Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>Order Quantity</span>
                    <span className="text-slate-400 font-normal">Up to 20 per order</span>
                  </label>
                  <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-xl border border-slate-200 w-fit">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 transition flex items-center justify-center cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-8 text-center font-extrabold text-sm text-slate-900">{quantity}</span>
                    <button
                      type="button"
                      disabled={quantity >= 20}
                      onClick={() => setQuantity(Math.min(20, quantity + 1))}
                      className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 transition flex items-center justify-center cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* 2. Material Grade */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>Engineering Material</span>
                    <span className="text-emerald-700 text-[11px] font-semibold">{selectedMaterial.name}</span>
                  </label>
                  <div className="space-y-1.5">
                    {MATERIAL_OPTIONS.map((mat) => (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => setSelectedMaterial(mat)}
                        className={`w-full p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                          selectedMaterial.id === mat.id
                            ? 'bg-emerald-50/80 border-emerald-400 shadow-sm'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs text-slate-900">{mat.name}</div>
                          <div className="text-[10px] text-slate-500">{mat.desc}</div>
                        </div>
                        <span className="text-xs font-extrabold text-slate-800">
                          {mat.extraPrice > 0 ? `+₹${mat.extraPrice}` : 'Included'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Filament Color Swatches */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>Filament Color</span>
                    <span className="text-xs text-slate-500 font-medium">{selectedColor.name}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {COLOR_SWATCHES.map((color) => (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        title={color.name}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          selectedColor.name === color.name
                            ? 'scale-125 border-emerald-500 shadow-md ring-2 ring-emerald-300'
                            : 'border-slate-300 hover:scale-110'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* 4. Infill Density */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Internal Strength (Infill)</label>
                  <div className="grid grid-cols-3 gap-2">
                    {INFILL_OPTIONS.map((inf) => (
                      <button
                        key={inf.value}
                        type="button"
                        onClick={() => setSelectedInfill(inf.value)}
                        className={`p-2 rounded-xl border text-center transition cursor-pointer ${
                          selectedInfill === inf.value
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="font-bold text-xs">{inf.value}%</div>
                        <div className="text-[9px] opacity-80">{inf.desc.split(' ')[0]}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Address, Payment & Final Total (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                {/* Delivery Address Section */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-600" />
                    Delivery & Shipping Details
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rahul Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">WhatsApp / Phone *</label>
                      <input
                        type="tel"
                        required
                        placeholder="10-digit mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="font-semibold text-slate-700 block mb-1">Street Address / House No. *</label>
                    <input
                      type="text"
                      required
                      placeholder="Flat/House No., Building, Colony, Landmark"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">City *</label>
                      <input
                        type="text"
                        required
                        placeholder="Panaji / Mumbai"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">State *</label>
                      <input
                        type="text"
                        required
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Pincode *</label>
                      <input
                        type="text"
                        required
                        placeholder="6 digits"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="font-semibold text-slate-700 block mb-1">
                      Custom Inscription / Special Instructions (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Deboss initials 'R.S', change scale by 1.2x"
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 text-xs"
                    />
                  </div>
                </div>

                {/* Cash on Delivery */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                    Payment Method
                  </h4>
                  <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-center gap-3">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                    <div className="text-xs">
                      <span className="font-bold text-slate-900 block">Cash on Delivery</span>
                      <p className="text-[11px] text-slate-500">Pay when your order arrives. We will confirm delivery details on WhatsApp.</p>
                    </div>
                  </div>
                </div>

                {/* Final Cost Summary */}
                <div className="p-3.5 bg-slate-100 rounded-2xl border border-slate-200 text-xs space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>Items Total ({quantity} pcs):</span>
                    <span className="font-semibold text-slate-900">₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Courier Shipping:</span>
                    <span className={`font-semibold ${shippingFee === 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                      {shippingFee === 0 ? 'FREE (Orders above ₹999)' : `₹${shippingFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-900 font-extrabold text-sm pt-2 border-t border-slate-200">
                    <span>Grand Total Payable:</span>
                    <span className="text-emerald-700 text-base">₹{grandTotal}</span>
                  </div>
                </div>

                {submissionError && (
                  <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                    {submissionError}
                  </div>
                )}

                {/* Submit Order Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-white" />
                  <span>
                    {isSubmitting ? 'Confirming 3D Print Order...' : `Confirm & Place Order (₹${grandTotal})`}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
