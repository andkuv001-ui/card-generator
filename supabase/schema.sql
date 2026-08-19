-- Supabase Database Schema for Card Generator
-- Run this in Supabase SQL Editor or via Supabase CLI

-- Enable UUID extension (usually already enabled in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  subscription_plan TEXT DEFAULT 'free' CHECK (subscription_plan IN ('free', 'pro', 'enterprise')),
  credits_remaining INTEGER DEFAULT 3,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Jobs table (generation tasks)
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  platform TEXT DEFAULT 'avito' CHECK (platform IN ('avito', 'wb', 'ozon')),
  product_name TEXT NOT NULL,
  features TEXT,
  price DECIMAL(10,2),
  original_photo_url TEXT,
  result_urls JSONB,
  ai_generated_text JSONB,
  error_message TEXT,
  processing_started_at TIMESTAMPTZ,
  processing_completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Templates table
CREATE TABLE IF NOT EXISTS templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  platform TEXT NOT NULL,
  photo_index INTEGER NOT NULL,
  html_template TEXT NOT NULL,
  preview_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'RUB',
  status TEXT DEFAULT 'pending',
  provider TEXT,
  provider_payment_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_templates_platform ON templates(platform);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);

-- Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Jobs: users can read/insert their own jobs
CREATE POLICY "Users can view own jobs" ON jobs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own jobs" ON jobs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Payments: users can read their own payments
CREATE POLICY "Users can view own payments" ON payments
  FOR SELECT USING (auth.uid() = user_id);

-- Templates are readable by everyone (public)
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Templates are public" ON templates
  FOR SELECT USING (true);

-- Storage policies (for Supabase Storage buckets)
-- Create 'results' and 'uploads' buckets via Supabase Dashboard or API first

-- Results: users can read their own uploaded results
CREATE POLICY "Users can view own results"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'results'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Results: authenticated users can upload their own results
CREATE POLICY "Users can upload own results"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'results'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Results: users can update their own results
CREATE POLICY "Users can update own results"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'results'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Results: users can delete their own results
CREATE POLICY "Users can delete own results"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'results'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Uploads: authenticated users can upload their own photos
CREATE POLICY "Users can upload own uploads"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'uploads'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Uploads: users can read their own uploads
CREATE POLICY "Users can view own uploads"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'uploads'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
