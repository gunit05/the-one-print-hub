import React from 'react';
import { Product } from '../types';
import { X, Clock, Layers, ArrowRight, MessageSquare, ShoppingBag, Sparkles } from 'lucide-react';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onOrder: (product: Product) => void;
  whatsappNumber: string;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onOrder,
  whatsappNumber,
}) => {
  if (!product) return null;

  const whatsappText = encodeURIComponent(
    `Hello! I want to order the "${product.name}" (Price: ₹${product.price_inr} INR) from The One Print Hub.`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden text-slate-900 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Header */}
        <div className="relative h-64 sm:h-72 w-full bg-slate-100 overflow-hidden">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                `https://image.pollinations.ai/prompt/${encodeURIComponent(`3d printed ${product.name}`)}?width=600&height=400&nologo=true`;
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 h-9 w-9 rounded-full bg-white/80 hover:bg-white text-slate-700 flex items-center justify-center transition-all cursor-pointer shadow-md"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Category & Featured Badge */}
          <div className="absolute bottom-4 left-5 flex items-center gap-2">
            <span className="bg-white/90 backdrop-blur-md text-slate-800 font-bold uppercase text-[11px] px-2.5 py-1 rounded-md shadow-sm">
              {product.category_slug}
            </span>
            {product.is_featured && (
              <span className="bg-emerald-600 text-white font-bold text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1 shadow-sm">
                <Sparkles className="h-3 w-3" />
                SIGNATURE MODEL
              </span>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 flex flex-col gap-5">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {product.name}
            </h3>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Technical Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Print Time</div>
              <div className="text-xs font-bold text-slate-800 mt-1 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-emerald-600" />
                <span>{product.print_time}</span>
              </div>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Layer Height</div>
              <div className="text-xs font-bold text-slate-800 mt-1 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-emerald-600" />
                <span>{product.layer_height}</span>
              </div>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Infill</div>
              <div className="text-xs font-bold text-slate-800 mt-1">
                {product.infill_percentage}% Gyroid
              </div>
            </div>

            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quality</div>
              <div className="text-xs font-bold text-slate-800 mt-1">
                Textured Gold PEI
              </div>
            </div>
          </div>

          {/* Material Spec */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[11px]">Material Grade</span>
            <span className="text-emerald-800 font-bold bg-emerald-100 px-2.5 py-0.5 rounded-md">
              {product.filament_type}
            </span>
          </div>

          {/* Action Row */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Price</div>
              <div className="text-2xl font-black text-slate-900 flex items-baseline gap-1">
                ₹{product.price_inr}
                <span className="text-xs text-slate-500 font-medium">INR</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <a
                href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                <span>WhatsApp</span>
              </a>

              <button
                onClick={() => {
                  onOrder(product);
                  onClose();
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-md shadow-emerald-600/20"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Instant Order</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
