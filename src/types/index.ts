export interface Profile {
  id: string;
  email: string;
  subscription_plan: 'free' | 'pro' | 'enterprise';
  credits_remaining: number;
  created_at: string;
}

export interface Job {
  id: string;
  user_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  platform: 'avito' | 'wb' | 'ozon';
  product_name: string;
  features: string | null;
  price: number | null;
  original_photo_url: string | null;
  result_urls: Record<string, string> | null;
  ai_generated_text: {
    title: string;
    bullets: string[];
    cta: string;
  } | null;
  error_message: string | null;
  processing_started_at: string | null;
  processing_completed_at: string | null;
  created_at: string;
}

export interface Template {
  id: string;
  name: string;
  platform: string;
  photo_index: number;
  html_template: string;
  preview_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  status: string;
  provider: string | null;
  provider_payment_id: string | null;
  created_at: string;
}

export interface GenerateRequest {
  productName: string;
  features?: string;
  price?: number;
  platform?: 'avito' | 'wb' | 'ozon';
}

export interface GenerateResponse {
  jobId: string;
  status: string;
}

export interface AiGeneratedText {
  title: string;
  bullets: string[];
  cta: string;
}

export interface PlatformConfig {
  name: string;
  photoWidth: number;
  photoHeight: number;
  photoCount: number;
}
