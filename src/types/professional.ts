
export interface Professional {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  phone?: string;
  whatsapp_number?: string;
  address?: string;
  bio?: string;
  avatar_url?: string;
  photo_url?: string; // Alias para avatar_url
  plan: 'free' | 'start' | 'pro' | 'pro_plus' | 'super_plus';
  plan_expires_at?: string;
  monthly_bookings_count: number;
  rating: number;
  review_count: number;
  webhook_url?: string;
  evolution_instance_id?: string;
  is_profile_complete: boolean;
  created_at: string;
  updated_at: string;

  // Multi-professional support fields
  role?: 'admin' | 'staff';
  owner_user_id?: string | null;
  display_name?: string;
  is_active?: boolean;
}

export interface Service {
  id: string;
  professional_id: string;
  name: string;
  description?: string;
  duration: number; // em minutos
  price: number;
  image_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  professional_id: string;
  service_id: string;
  client_name: string;
  client_phone: string;
  client_email?: string;
  booking_date: string;
  booking_time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  payment_method: 'online' | 'cash' | 'pix';
  payment_status: 'pending' | 'paid' | 'failed';
  payment_link?: string;
  total_price: number;
  notes?: string;
  whatsapp_message_id?: string;
  confirmation_sent: boolean;
  reminder_sent: boolean;
  webhook_sent: boolean;
  created_at: string;
  updated_at: string;
  service?: Service;
}

export interface PlanLimit {
  id: string;
  plan_name: string;
  monthly_bookings_limit?: number;
  has_whatsapp_automation: boolean;
  has_payment_integration: boolean;
  has_reminders: boolean;
  has_advanced_reports: boolean;
  price_monthly: number;
  price_yearly: number;
  created_at: string;
}
