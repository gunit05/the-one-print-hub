import React from 'react';
import { Product } from '../types';
import { Clock, Layers, ArrowUpRight, ShoppingCart, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ProductCatalogProps {
  products: Product[];
  selectedCategory: string;
  onSelectProduct: (product: Product) => void;
  onOrderProduct: (product: Product) => void;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products, selectedCategory, onSelectProduct, onOrderProduct,
}) => {
  return (
    <section className="catalog-section" id="catalog">
      <div className="container">

        {/* Header */}
        <div className="mb-12">
          <div className="section-eyebrow">
            <span className="live-dot" />
            COLLECTION 2026 // PRODUCTION CREATIONS
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="section-title">Featured 3D Creations</h2>
              <p className="section-sub">
                High-precision additive manufacturing — functional parts, decorative models, and custom designs.
              </p>
            </div>
            <div className="font-mono text-xs text-zinc-600 whitespace-nowrap">
              <span className="text-violet-400 font-bold">{products.length}</span> items ·{' '}
              <span className="uppercase">{selectedCategory === 'all' ? 'All' : selectedCategory}</span>
            </div>
          </div>
        </div>

        {/* Grid */}
        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-2xl text-center"
            style={{ border: '1px dashed #b9cfcb', background: 'rgba(255,255,255,0.62)' }}>
            <div className="text-4xl mb-3">◎</div>
            <p className="text-zinc-300 font-semibold">No models in this collection</p>
            <p className="text-zinc-600 text-sm font-mono mt-1">Select "All Prints" or try another category</p>
          </div>
        ) : (
          <div className="catalog-grid">
            {products.map((product) => (
              <div key={product.id} className="product-card group">

                {/* Image */}
                <div className="product-img-wrap" onClick={() => onSelectProduct(product)}>
                  <img
                    src={product.image_url || 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&h=300&fit=crop'}
                    alt={product.name}
                    className="product-img"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&h=300&fit=crop';
                    }}
                  />
                  <div className="product-img-overlay" />

                  {/* Badges */}
                  <div className="product-badge-wrap">
                    <Badge variant="secondary" className="text-[0.58rem] px-2">
                      {product.category_slug.toUpperCase()}
                    </Badge>
                    {product.is_featured && (
                      <Badge variant="amber" className="text-[0.58rem] px-2">
                        ★ FEATURED
                      </Badge>
                    )}
                  </div>

                  {/* Quick View */}
                  <button
                    className="product-quick-btn"
                    onClick={(e) => { e.stopPropagation(); onSelectProduct(product); }}
                    title="Quick view"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>

                  {/* Metrics */}
                  <div className="product-metrics">
                    <span className="metric-chip">
                      <Clock className="w-3 h-3 text-violet-500" />
                      {product.print_time}
                    </span>
                    <span className="metric-chip">
                      <Layers className="w-3 h-3 text-violet-500" />
                      {product.layer_height}
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="product-body">
                  <div>
                    <h3 className="product-name" onClick={() => onSelectProduct(product)}>
                      {product.name}
                    </h3>
                    <p className="product-desc mt-1">{product.description}</p>
                  </div>

                  <div className="product-specs">
                    <span className="product-spec-tag">{product.filament_type}</span>
                    <span className="product-spec-tag">{product.infill_percentage}% infill</span>
                    {product.download_available && (
                      <span className="product-spec-tag">↓ Download</span>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="product-footer">
                  <div>
                    <div className="product-price-label">From</div>
                    <div>
                      <span className="product-price">₹{product.price_inr}</span>
                      <span className="product-price-unit">INR</span>
                    </div>
                  </div>

                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="icon_sm"
                      onClick={() => onSelectProduct(product)}
                      title="View specs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => onOrderProduct(product)}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      Order
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
