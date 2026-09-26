import React from 'react';
import { Product } from '../types';
import { X, Clock, Layers, ArrowRight, MessageSquare, ShoppingBag, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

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
    `Hello! I want to order the "${product.name}" (Price: ₹${product.price_inr} INR) from The_One Print Hub.`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-[#0F172A] border border-violet-500/25 rounded-2xl shadow-2xl shadow-violet-950/40 overflow-hidden text-foreground animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Header */}
        <div className="relative h-64 sm:h-72 w-full bg-[#0B0F19] overflow-hidden">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/40 to-transparent" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 h-9 w-9 rounded-full bg-background/70 border border-violet-500/30 text-muted-foreground hover:text-foreground hover:bg-background flex items-center justify-center transition-all cursor-pointer shadow-md"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Category & Featured Badge */}
          <div className="absolute bottom-4 left-5 flex items-center gap-2">
            <Badge variant="outline" className="bg-background/80 backdrop-blur-md border-violet-500/40 text-violet-300 font-mono uppercase text-xs tracking-wider">
              {product.category_slug}
            </Badge>
            {product.is_featured && (
              <Badge variant="amber" className="font-mono text-xs flex items-center gap-1 shadow-md">
                <Sparkles className="h-3 w-3" />
                SIGNATURE
              </Badge>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-7 flex flex-col gap-5">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold font-display text-white tracking-tight">
              {product.name}
            </h3>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Technical Specifications Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 bg-background/50 rounded-xl border border-violet-500/15">
              <div className="text-[10px] font-mono text-violet-300/80 uppercase tracking-wider">Print Time</div>
              <div className="text-xs font-bold text-white font-mono mt-1 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-violet-400" />
                <span>{product.print_time}</span>
              </div>
            </div>

            <div className="p-2.5 bg-background/50 rounded-xl border border-violet-500/15">
              <div className="text-[10px] font-mono text-violet-300/80 uppercase tracking-wider">Layer Height</div>
              <div className="text-xs font-bold text-white font-mono mt-1 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-violet-400" />
                <span>{product.layer_height}</span>
              </div>
            </div>

            <div className="p-2.5 bg-background/50 rounded-xl border border-violet-500/15">
              <div className="text-[10px] font-mono text-violet-300/80 uppercase tracking-wider">Infill</div>
              <div className="text-xs font-bold text-white font-mono mt-1">
                {product.infill_percentage}% Gyroid
              </div>
            </div>

            <div className="p-2.5 bg-background/50 rounded-xl border border-violet-500/15">
              <div className="text-[10px] font-mono text-violet-300/80 uppercase tracking-wider">Surface</div>
              <div className="text-xs font-bold text-white font-mono mt-1">
                Matte Satin
              </div>
            </div>
          </div>

          {/* Material Spec */}
          <div className="p-3 rounded-xl bg-background/40 border border-violet-500/20 text-xs font-mono flex items-center justify-between">
            <span className="text-slate-400 uppercase tracking-wider text-[11px]">Material Grade</span>
            <span className="text-amber-400 font-bold bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
              {product.filament_type}
            </span>
          </div>

          {/* Action Row */}
          <div className="pt-4 border-t border-violet-500/20 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Finished Price</div>
              <div className="text-2xl font-black font-mono text-amber-400 flex items-baseline gap-1">
                ₹{product.price_inr}
                <span className="text-xs text-slate-400 font-sans font-medium">INR</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                className="border-violet-500/30 hover:border-violet-400"
                asChild
              >
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
                  <span>WhatsApp</span>
                </a>
              </Button>

              <Button
                variant="glow"
                size="sm"
                onClick={() => {
                  onOrder(product);
                  onClose();
                }}
                className="flex items-center gap-1.5"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Order Now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
