-- Supabase Database Schema for Card Generator (no auth mode)

-- Jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
