-- =========================================================================
-- THE ONE PRINT HUB - SUPABASE DATABASE SCHEMA
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/etjiuyfwbemgzwhwblet/sql
-- =========================================================================

-- 1. SITE SETTINGS TABLE (Dynamic Site Name, Tagline, Announcement)
CREATE TABLE IF NOT EXISTS public.site_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_print_hub_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
    SELECT LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN (
        'admin@theoneprinthub.com',
        'gunit@theoneprinthub.com'
    );
$$;

REVOKE ALL ON FUNCTION public.is_print_hub_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_print_hub_admin() TO authenticated;

DROP POLICY IF EXISTS "Allow public read access on site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Allow anon insert/update on site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admins can manage site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
    ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage site settings"
    ON public.site_settings FOR ALL TO authenticated
    USING (public.is_print_hub_admin())
    WITH CHECK (public.is_print_hub_admin());

-- Initial Site Settings
INSERT INTO public.site_settings (key, value)
VALUES
    ('site_info', '{
        "name": "The_One Print Hub",
        "tagline": "Custom 3D Printing Solutions | Prototypes | Functional Parts | Precision",
        "location": "Goa, India",
        "badge": "Official PWA & Production Lab",
        "instagram": "theoneprinthub",
        "order_form_url": "https://forms.gle/CeCav8RR1wZxnJMr9",
        "whatsapp": "+919876543210",
        "hero_title": "PRECISION 3D PRINTING & APPS ECOSYSTEM",
        "hero_subtitle": "Experience next-gen industrial additive manufacturing. From custom gym keychains to intricate architectural organizers."
    }'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;


-- 2. CATEGORIES TABLE (Matching your Instagram story highlights)
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    description TEXT,
    display_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access on categories" ON public.categories;
DROP POLICY IF EXISTS "Allow anon manage categories" ON public.categories;
DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
CREATE POLICY "Public can read categories"
    ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage categories"
    ON public.categories FOR ALL TO authenticated
    USING (public.is_print_hub_admin())
    WITH CHECK (public.is_print_hub_admin());

-- Insert Category Highlights
INSERT INTO public.categories (slug, name, icon, description, display_order)
VALUES
    ('customized', 'CUSTOMIZED', 'Sparkles', 'Custom engineering prototypes, corporate merchandise & bespoke gifts', 1),
    ('toys', 'TOYS', 'Gamepad2', 'Articulated action figures, flexi-dragons, fidget gadgets & collectibles', 2),
    ('keychains', 'KEYCHAINS', 'KeyRound', 'Gym kettlebell & dumbbell keychains, shaker bottles & custom nameplates', 3),
    ('vases', 'VASES', 'Flower2', 'Parametric spiral vases, Voronoi architectural vessels & modern planters', 4),
    ('organizers', 'ORGANIZERS', 'Layers', 'Fluted multi-tier desk organizers, modular drawers & cable management', 5),
    ('puzzles', 'PUZZLES', 'Puzzle', 'Interlocking geometric puzzles, cryptex mechanical boxes & brainteasers', 6)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name, icon = EXCLUDED.icon, description = EXCLUDED.description, display_order = EXCLUDED.display_order;


-- 3. PRODUCTS / SHOWCASE TABLE
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_slug TEXT REFERENCES public.categories(slug) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    price_inr NUMERIC DEFAULT 0,
    print_time TEXT,
    filament_type TEXT DEFAULT 'PLA Matte / PETG',
    infill_percentage INT DEFAULT 20,
    layer_height TEXT DEFAULT '0.16mm High Detail',
    tags TEXT[] DEFAULT '{}',
    is_featured BOOLEAN DEFAULT false,
    download_available BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access on products" ON public.products;
DROP POLICY IF EXISTS "Allow anon manage products" ON public.products;
DROP POLICY IF EXISTS "Public can read products" ON public.products;
DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
CREATE POLICY "Public can read products"
    ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage products"
    ON public.products FOR ALL TO authenticated
    USING (public.is_print_hub_admin())
    WITH CHECK (public.is_print_hub_admin());

-- Seed Products matching your real Instagram showcase photos!
INSERT INTO public.products (category_slug, name, description, image_url, price_inr, print_time, filament_type, infill_percentage, layer_height, tags, is_featured, download_available)
VALUES
    ('keychains', 'Gym Kettlebell 20KG & Shaker Keychains', 'Tactile miniature kettlebell with authentic 20KG debossed text, gym dumbbell, and dual-color mini shaker bottle with twist cap.', 'https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=800&q=80', 299, '1h 15m', 'PLA+ Matte Black & White', 25, '0.12mm Ultra Fine', ARRAY['Gym', 'Fitness', 'Kettlebell', 'Keychains'], true, true),
    ('organizers', 'Dual-Tier Fluted Architectural Desk Organizer', 'Minimalist dual-level desk caddy featuring vertical acoustic-fluted exterior walls for stationery, tools and EDC accessories.', 'https://images.unsplash.com/photo-1591129841117-3adfd313e34f?auto=format&fit=crop&w=800&q=80', 799, '5h 40m', 'Matte Carbon Black PLA', 15, '0.20mm Standard', ARRAY['Desk', 'Minimalist', 'Organizer', 'Workspace'], true, true),
    ('customized', 'Jeep 4x4 Mountain Silhouette Wall Key Holder', 'Multilayer dual-tone wall rack with iconic 4x4 Jeep grill, off-road tires, alpine pine forest backdrop and 5 sturdy coat/key hooks.', 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80', 949, '6h 20m', 'PETG Dual Color', 30, '0.16mm Precision', ARRAY['Automotive', 'Jeep', 'WallDecor', 'Home'], true, true),
    ('toys', 'Miles Morales Spider-Man Articulated Figurine', 'High-detail collectible figurine in stealth stance with signature dual-tone black & crimson web detailing printed on high-resolution bed.', 'https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=800&q=80', 1299, '9h 10m', 'PLA Pro Dual Color', 20, '0.12mm Fine', ARRAY['Marvel', 'Spiderman', 'ActionFigure', 'Collectible'], true, false),
    ('toys', 'Symbiote Venom / Black Panther Dynamic Sculpture', 'Hyper-detailed aggressive muscle anatomy dynamic print with sharp organic textures and glossy obsidian finish.', 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80', 1499, '11h 30m', 'Gloss PolyTerra Obsidian', 25, '0.12mm Fine', ARRAY['Venom', 'Sculpture', 'Dynamic', 'Art'], false, false),
    ('vases', 'Algorithmic Voronoi Mountain Vessel', 'Generative math-driven Voronoi geometry creating intricate shadow casting when lit from within. Perfect modern centerpiece.', 'https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?auto=format&fit=crop&w=800&q=80', 899, '7h 15m', 'Silk Silver / Marble PLA', 100, 'Spiral Vase Mode 0.28mm', ARRAY['Vase', 'Voronoi', 'Interior', 'Parametric'], true, true),
    ('puzzles', 'Mechanical Gear Labyrinth & Cryptex Cube', 'Engaging interlocking sliding maze puzzle requiring 16 sequence rotations to unlock the hidden secret vault compartment.', 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80', 649, '4h 50m', 'Tough PLA Low Friction', 35, '0.16mm High Tolerance', ARRAY['Puzzle', 'Brainteaser', 'Interactive', 'Gift'], false, true)
ON CONFLICT DO NOTHING;


-- 4. CUSTOM INQUIRIES & PRINT QUOTE REQUESTS
CREATE TABLE IF NOT EXISTS public.inquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name TEXT NOT NULL,
    contact TEXT NOT NULL,
    category_slug TEXT,
    service_type TEXT DEFAULT 'Custom 3D Print',
    filament_choice TEXT DEFAULT 'PLA Matte',
    layer_resolution TEXT DEFAULT '0.16mm High Quality',
    infill_percentage INT DEFAULT 20,
    model_link_or_details TEXT,
    estimated_price NUMERIC,
    user_email TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ADD COLUMN IF NOT EXISTS user_email TEXT;
DROP POLICY IF EXISTS "Allow public insert on inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Allow public read their own or all for preview" ON public.inquiries;
DROP POLICY IF EXISTS "Public can submit inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Admins can read inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Admins can update inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Admins can delete inquiries" ON public.inquiries;
CREATE POLICY "Public can submit inquiries"
    ON public.inquiries FOR INSERT TO anon, authenticated
    WITH CHECK (
        length(trim(customer_name)) > 0
        AND length(trim(contact)) > 0
        AND status = 'pending'
    );
CREATE POLICY "Admins can read inquiries"
    ON public.inquiries FOR SELECT TO authenticated
    USING (public.is_print_hub_admin());
CREATE POLICY "Admins can update inquiries"
    ON public.inquiries FOR UPDATE TO authenticated
    USING (public.is_print_hub_admin())
    WITH CHECK (public.is_print_hub_admin());
CREATE POLICY "Admins can delete inquiries"
    ON public.inquiries FOR DELETE TO authenticated
    USING (public.is_print_hub_admin());
