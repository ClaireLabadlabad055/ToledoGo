-- Run this in the Supabase SQL editor

CREATE TABLE IF NOT EXISTS public.merchants (
  id uuid REFERENCES auth.users NOT NULL PRIMARY KEY,
  business_name text NOT NULL,
  delicacy_type text,
  barangay text NOT NULL,
  pickup_landmark text NOT NULL,
  landmark_details text
);

ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert" ON public.merchants;
CREATE POLICY "Allow public insert" ON public.merchants
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select" ON public.merchants;
CREATE POLICY "Allow public select" ON public.merchants
  FOR SELECT USING (true);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  name text,
  email text,
  phone text,
  role text check (role in ('customer', 'merchant', 'admin')),
  address text,
  landmark text,
  created_at timestamp with time zone default timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access" ON public.profiles;
CREATE POLICY "Allow public read access" ON public.profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow profile insertion during sign up" ON public.profiles;
CREATE POLICY "Allow profile insertion during sign up" ON public.profiles
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow individual updates" ON public.profiles;
CREATE POLICY "Allow individual updates" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE TABLE IF NOT EXISTS public.cart_items (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
    product_id TEXT NOT NULL,
    name TEXT,
    price NUMERIC,
    quantity INT DEFAULT 1,
    vendor_name TEXT,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.orders (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users ON DELETE SET NULL,
    order_id TEXT UNIQUE NOT NULL,
    checkout_id TEXT NOT NULL,
    vendor_name TEXT NOT NULL,
    items JSONB NOT NULL,
    total_amount NUMERIC NOT NULL,
    delivery_method TEXT DEFAULT 'Delivery',
    status TEXT DEFAULT 'Preparing',
    customer_name TEXT,
    shipping_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own cart items" ON public.cart_items;
CREATE POLICY "Users can manage their own cart items"
ON public.cart_items
FOR ALL
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
CREATE POLICY "Users can view their own orders"
ON public.orders
FOR ALL
TO authenticated
USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.vendors (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    store_name TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    location TEXT,
    description TEXT,
    cover_image TEXT,
    rating NUMERIC DEFAULT 5.0,
    distance TEXT DEFAULT '1.2 km',
    delivery_time TEXT DEFAULT '15-20 mins',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated users to insert their own vendor profile" ON public.vendors;
CREATE POLICY "Allow authenticated users to insert their own vendor profile"
ON public.vendors
FOR INSERT
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow users to read their own vendor profile" ON public.vendors;
CREATE POLICY "Allow users to read their own vendor profile"
ON public.vendors
FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow users to update their own vendor profile" ON public.vendors;
CREATE POLICY "Allow users to update their own vendor profile"
ON public.vendors
FOR UPDATE
USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.products (
    id BIGSERIAL PRIMARY KEY,
    vendor_id BIGINT REFERENCES public.vendors(id) ON DELETE CASCADE,
    vendor_name TEXT NOT NULL,
    name TEXT NOT NULL,
    price NUMERIC NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'Single Orders',
    order_type TEXT DEFAULT 'Single Order',
    image_url TEXT,
    stock INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read products" ON public.products;
CREATE POLICY "Allow public read products"
ON public.products
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow vendor product management" ON public.products;
CREATE POLICY "Allow vendor product management"
ON public.products
FOR ALL
TO authenticated
USING (auth.uid() IN (SELECT user_id FROM public.vendors WHERE id = vendor_id));
