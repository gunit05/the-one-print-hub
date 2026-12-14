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

-- Admin access is granted explicitly by a trusted operator for a specific email.
CREATE TABLE IF NOT EXISTS public.print_hub_admins (
    email TEXT PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Migrate installations using the earlier user-id allow-list to explicit email access.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'print_hub_admins'
          AND column_name = 'user_id'
    ) THEN
        ALTER TABLE public.print_hub_admins ADD COLUMN IF NOT EXISTS email TEXT;
        UPDATE public.print_hub_admins AS admins
        SET email = lower(btrim(users.email))
        FROM auth.users AS users
        WHERE admins.user_id = users.id
          AND users.email IS NOT NULL;
        DELETE FROM public.print_hub_admins WHERE email IS NULL;
        ALTER TABLE public.print_hub_admins DROP COLUMN user_id CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.print_hub_admins'::regclass
          AND contype = 'p'
    ) THEN
        ALTER TABLE public.print_hub_admins
            ADD CONSTRAINT print_hub_admins_pkey PRIMARY KEY (email);
    END IF;
END;
$$;

ALTER TABLE public.print_hub_admins ALTER COLUMN email SET NOT NULL;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.print_hub_admins'::regclass
          AND conname = 'print_hub_admins_normalized_email_check'
    ) THEN
        ALTER TABLE public.print_hub_admins
            ADD CONSTRAINT print_hub_admins_normalized_email_check
            CHECK (email = lower(btrim(email)) AND position('@' IN email) > 1);
    END IF;
END;
$$;

ALTER TABLE public.print_hub_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.print_hub_admins FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.print_hub_admins TO service_role;

CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.users (id, email, full_name, avatar_url, role)
    VALUES (
        NEW.id,
        lower(btrim(coalesce(NEW.email, ''))),
        coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(coalesce(NEW.email, ''), '@', 1)),
        coalesce(NEW.raw_user_meta_data ->> 'avatar_url', NEW.raw_user_meta_data ->> 'picture'),
        'customer'
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = coalesce(EXCLUDED.full_name, public.users.full_name),
        avatar_url = coalesce(EXCLUDED.avatar_url, public.users.avatar_url);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

INSERT INTO public.users (id, email, full_name, avatar_url, role)
SELECT
    id,
    lower(btrim(coalesce(email, ''))),
    coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', split_part(coalesce(email, ''), '@', 1)),
    coalesce(raw_user_meta_data ->> 'avatar_url', raw_user_meta_data ->> 'picture'),
    'customer'
FROM auth.users
WHERE email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_print_hub_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.users
        WHERE id = auth.uid()
          AND role = 'admin'
    ) OR EXISTS (
        SELECT 1
        FROM public.print_hub_admins
        WHERE email = lower(btrim(coalesce(auth.jwt() ->> 'email', '')))
    );
$$;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Admins can update user roles" ON public.users;
CREATE POLICY "Users can view own profile"
    ON public.users FOR SELECT TO authenticated
    USING (auth.uid() = id OR public.is_print_hub_admin());
CREATE POLICY "Admins can update user roles"
    ON public.users FOR UPDATE TO authenticated
    USING (public.is_print_hub_admin())
    WITH CHECK (public.is_print_hub_admin());

REVOKE ALL ON FUNCTION public.is_print_hub_admin() FROM PUBLIC, anon;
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
ON CONFLICT (key) DO NOTHING;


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

-- 5. COD ORDERS & PRIVATE TRACKING
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT NOT NULL UNIQUE,
    tracking_number TEXT NOT NULL UNIQUE,
    customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    items JSONB NOT NULL CHECK (jsonb_typeof(items) = 'array'),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
    shipping_fee NUMERIC(10, 2) NOT NULL CHECK (shipping_fee >= 0),
    total_price NUMERIC(10, 2) NOT NULL CHECK (total_price = subtotal + shipping_fee),
    shipping_address JSONB NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'COD' CHECK (payment_method = 'COD'),
    payment_status TEXT NOT NULL DEFAULT 'Cash on Delivery' CHECK (payment_status = 'Cash on Delivery'),
    order_status TEXT NOT NULL DEFAULT 'Order Placed'
        CHECK (order_status IN ('Order Placed', 'In 3D Print Queue', 'Printing', 'Quality Check', 'Dispatched', 'Delivered', 'Cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_customer_created_at_idx
    ON public.orders (customer_id, created_at DESC);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.orders FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON TABLE public.orders TO authenticated;
DROP POLICY IF EXISTS "Customers and admins can read orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Customers and admins can read orders"
    ON public.orders FOR SELECT TO authenticated
    USING (customer_id = auth.uid() OR public.is_print_hub_admin());
CREATE POLICY "Admins can update orders"
    ON public.orders FOR UPDATE TO authenticated
    USING (public.is_print_hub_admin())
    WITH CHECK (public.is_print_hub_admin());

CREATE OR REPLACE FUNCTION public.place_print_hub_order(
    p_items JSONB,
    p_shipping_address JSONB
)
RETURNS SETOF public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_item JSONB;
    v_items JSONB := '[]'::jsonb;
    v_product public.products%ROWTYPE;
    v_product_id UUID;
    v_quantity INTEGER;
    v_material TEXT;
    v_material_extra NUMERIC(10, 2);
    v_color_name TEXT;
    v_color_hex TEXT;
    v_infill INTEGER;
    v_subtotal NUMERIC(10, 2) := 0;
    v_shipping_fee NUMERIC(10, 2);
    v_customer_name TEXT;
    v_phone TEXT;
    v_address TEXT;
    v_city TEXT;
    v_state TEXT;
    v_pincode TEXT;
    v_order_number TEXT;
    v_tracking_number TEXT;
BEGIN
    IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Order items must be a list.' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(p_items) < 1 OR jsonb_array_length(p_items) > 20 THEN
        RAISE EXCEPTION 'An order must contain between 1 and 20 product lines.' USING ERRCODE = '22023';
    END IF;
    IF jsonb_typeof(p_shipping_address) IS DISTINCT FROM 'object' THEN
        RAISE EXCEPTION 'A delivery address is required.' USING ERRCODE = '22023';
    END IF;

    v_customer_name := nullif(trim(p_shipping_address ->> 'fullName'), '');
    v_phone := regexp_replace(coalesce(p_shipping_address ->> 'phone', ''), '[^0-9]', '', 'g');
    IF length(v_phone) = 12 AND left(v_phone, 2) = '91' THEN
        v_phone := substring(v_phone FROM 3);
    END IF;
    v_address := nullif(trim(p_shipping_address ->> 'address'), '');
    v_city := nullif(trim(p_shipping_address ->> 'city'), '');
    v_state := nullif(trim(p_shipping_address ->> 'state'), '');
    v_pincode := nullif(trim(p_shipping_address ->> 'pincode'), '');

    IF v_customer_name IS NULL OR length(v_customer_name) > 100
        OR v_address IS NULL OR length(v_address) > 300
        OR v_city IS NULL OR length(v_city) > 100
        OR v_state IS NULL OR length(v_state) > 100
        OR v_phone !~ '^[6-9][0-9]{9}$'
        OR v_pincode IS NULL OR v_pincode !~ '^[1-9][0-9]{5}$' THEN
        RAISE EXCEPTION 'Enter a valid name, Indian mobile number, complete address, and six-digit PIN code.' USING ERRCODE = '22023';
    END IF;

    FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
    LOOP
        IF coalesce(v_item ->> 'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            OR coalesce(v_item ->> 'quantity', '') !~ '^[1-9][0-9]?$' THEN
            RAISE EXCEPTION 'A product or quantity in the cart is invalid.' USING ERRCODE = '22023';
        END IF;

        v_product_id := (v_item ->> 'product_id')::uuid;
        v_quantity := (v_item ->> 'quantity')::integer;
        IF v_quantity > 20 THEN
            RAISE EXCEPTION 'A product quantity cannot exceed 20.' USING ERRCODE = '22023';
        END IF;

        SELECT * INTO v_product
        FROM public.products
        WHERE id = v_product_id;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'A cart item is no longer available. Refresh the catalog and try again.' USING ERRCODE = '22023';
        END IF;

        v_material := CASE lower(coalesce(v_item ->> 'material', ''))
            WHEN 'petg tough' THEN 'PETG Tough'
            WHEN 'tpu flexible 95a' THEN 'TPU Flexible 95A'
            WHEN 'carbon fiber matte' THEN 'Carbon Fiber Matte'
            WHEN 'silk dual-color' THEN 'Silk Dual-Color'
            ELSE 'PLA+ Premium'
        END;
        v_material_extra := CASE v_material
            WHEN 'PETG Tough' THEN 50
            WHEN 'TPU Flexible 95A' THEN 100
            WHEN 'Carbon Fiber Matte' THEN 150
            WHEN 'Silk Dual-Color' THEN 80
            ELSE 0
        END;
        v_color_name := left(coalesce(nullif(trim(v_item ->> 'color_name'), ''), 'Charcoal Black'), 40);
        v_color_hex := CASE
            WHEN coalesce(v_item ->> 'color_hex', '') ~ '^#[0-9A-Fa-f]{6}$' THEN v_item ->> 'color_hex'
            ELSE '#1E293B'
        END;
        v_infill := CASE
            WHEN coalesce(v_item ->> 'infill', '') ~ '^[0-9]{1,3}$'
                AND (v_item ->> 'infill')::integer BETWEEN 5 AND 100 THEN (v_item ->> 'infill')::integer
            ELSE 20
        END;

        v_subtotal := v_subtotal + (coalesce(v_product.price_inr, 0) + v_material_extra) * v_quantity;
        v_items := v_items || jsonb_build_array(jsonb_build_object(
            'product_id', v_product.id,
            'product_name', v_product.name,
            'product_image', coalesce(v_product.image_url, ''),
            'quantity', v_quantity,
            'material', v_material,
            'color_name', v_color_name,
            'color_hex', v_color_hex,
            'infill', v_infill,
            'custom_notes', left(coalesce(v_item ->> 'custom_notes', ''), 300),
            'unit_price', coalesce(v_product.price_inr, 0) + v_material_extra
        ));
    END LOOP;

    v_shipping_fee := CASE WHEN v_subtotal >= 999 THEN 0 ELSE 79 END;
    v_order_number := 'TOPH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    v_tracking_number := 'TRK-' || upper(replace(gen_random_uuid()::text, '-', ''));

    RETURN QUERY
    INSERT INTO public.orders (
        order_number, tracking_number, customer_id, items, subtotal, shipping_fee,
        total_price, shipping_address
    )
    VALUES (
        v_order_number, v_tracking_number, auth.uid(), v_items, v_subtotal, v_shipping_fee,
        v_subtotal + v_shipping_fee,
        jsonb_build_object(
            'fullName', v_customer_name,
            'phone', v_phone,
            'address', v_address,
            'city', v_city,
            'state', v_state,
            'pincode', v_pincode
        )
    )
    RETURNING *;
END;
$$;
REVOKE ALL ON FUNCTION public.place_print_hub_order(JSONB, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_print_hub_order(JSONB, JSONB) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.track_print_hub_order(p_tracking_number TEXT)
RETURNS TABLE (
    order_number TEXT,
    tracking_number TEXT,
    order_status TEXT,
    payment_status TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    items JSONB,
    subtotal NUMERIC,
    shipping_fee NUMERIC,
    total_price NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT o.order_number, o.tracking_number, o.order_status, o.payment_status,
        o.created_at, o.items, o.subtotal, o.shipping_fee, o.total_price
    FROM public.orders AS o
    WHERE lower(o.tracking_number) = lower(trim(p_tracking_number))
    LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.track_print_hub_order(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_print_hub_order(TEXT) TO anon, authenticated;

-- 6. PUBLIC PRODUCT IMAGE STORAGE
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'product-images',
    'product-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;
CREATE POLICY "Public can view product images"
    ON storage.objects FOR SELECT TO anon, authenticated
    USING (bucket_id = 'product-images');
CREATE POLICY "Admins can upload product images"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'product-images' AND public.is_print_hub_admin());
CREATE POLICY "Admins can update product images"
    ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'product-images' AND public.is_print_hub_admin())
    WITH CHECK (bucket_id = 'product-images' AND public.is_print_hub_admin());
CREATE POLICY "Admins can delete product images"
    ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'product-images' AND public.is_print_hub_admin());
