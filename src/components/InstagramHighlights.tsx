import React from 'react';
import { Category } from '../types';
import { Sparkles, Gamepad2, KeyRound, Flower2, Layers, Puzzle, Grid3X3, Package } from 'lucide-react';

interface InstagramHighlightsProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  isDbConnected?: boolean;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  customized: <Sparkles className="w-4 h-4" />,
  toys: <Gamepad2 className="w-4 h-4" />,
  keychains: <KeyRound className="w-4 h-4" />,
  vases: <Flower2 className="w-4 h-4" />,
  organizers: <Layers className="w-4 h-4" />,
  puzzles: <Puzzle className="w-4 h-4" />,
};

export const InstagramHighlights: React.FC<InstagramHighlightsProps> = ({
  categories, selectedCategory, onSelectCategory,
}) => {
  return (
    <section className="highlights-section" id="categories">
      <div className="container">
        {/* Header */}
        <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
          <div>
            <div className="section-eyebrow">
              <span className="live-dot" />
              PRODUCT CATEGORIES
            </div>
            <h2 className="highlights-title">Browse by Type</h2>
          </div>
          <span className="font-mono text-[0.65rem] text-zinc-600 px-3 py-1 rounded-full"
            style={{ background: '#f5faf9', border: '1px solid #d5e7e3' }}>
            {categories.length} COLLECTIONS
          </span>
        </div>

        {/* Pills */}
        <div className="highlights-scroll">
          {/* ALL */}
          <button
            onClick={() => onSelectCategory('all')}
            className={`cat-pill ${selectedCategory === 'all' ? 'active' : ''}`}
          >
            <Grid3X3 className="w-4 h-4" />
            All Prints
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id || cat.slug}
              onClick={() => onSelectCategory(cat.slug)}
              className={`cat-pill ${selectedCategory === cat.slug ? 'active' : ''}`}
              title={cat.description}
            >
              {cat.icon
                ? <span className="text-base leading-none">{cat.icon}</span>
                : ICON_MAP[cat.slug.toLowerCase()] || <Package className="w-4 h-4" />
              }
              {cat.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
