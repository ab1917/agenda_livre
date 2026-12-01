/**
 * Tipos para o banco de dados Supabase
 */

export interface Database {
  public: {
    Tables: {
      whatsapp_connection: {
        Row: {
          id: string;
          instance_name: string;
          professional_id: string;
          professional_name: string;
          status: 'disconnected' | 'qr_ready' | 'connected' | 'error';
          phone_number?: string;
          qr_code?: string;
          evolution_api_url?: string;
          evolution_api_key?: string;
          last_connected_at?: string;
          error_message?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          instance_name: string;
          professional_id: string;
          professional_name: string;
          status?: 'disconnected' | 'qr_ready' | 'connected' | 'error';
          phone_number?: string;
          qr_code?: string;
          evolution_api_url?: string;
          evolution_api_key?: string;
          last_connected_at?: string;
          error_message?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          instance_name?: string;
          professional_id?: string;
          professional_name?: string;
          status?: 'disconnected' | 'qr_ready' | 'connected' | 'error';
          phone_number?: string;
          qr_code?: string;
          evolution_api_url?: string;
          evolution_api_key?: string;
          last_connected_at?: string;
          error_message?: string;
          updated_at?: string;
        };
      };
      whatsapp_configs: {
        Row: {
          id: string;
          professional_id: string;
          instance_id: string;
          is_active: boolean;
          confirmation_enabled: boolean;
          reminder_enabled: boolean;
          confirmation_delay_minutes: number;
          reminder_delay_hours: number;
          confirmation_template: string;
          reminder_template: string;
          webhook_url?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          professional_id: string;
          instance_id: string;
          is_active?: boolean;
          confirmation_enabled?: boolean;
          reminder_enabled?: boolean;
          confirmation_delay_minutes?: number;
          reminder_delay_hours?: number;
          confirmation_template: string;
          reminder_template: string;
          webhook_url?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          professional_id?: string;
          instance_id?: string;
          is_active?: boolean;
          confirmation_enabled?: boolean;
          reminder_enabled?: boolean;
          confirmation_delay_minutes?: number;
          reminder_delay_hours?: number;
          confirmation_template?: string;
          reminder_template?: string;
          webhook_url?: string;
          updated_at?: string;
        };
      };
      professionals: {
        Row: {
          id: string;
          name: string;
          email: string;
          evolution_instance_id?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          evolution_instance_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          evolution_instance_id?: string;
          updated_at?: string;
        };
      };
      payment_settings: {
        Row: {
          id: string;
          professional_id: string;
          provider: string;
          access_token: string;
          public_key?: string;
          webhook_url?: string;
          webhook_secret?: string;
          is_active: boolean;
          max_installments: number;
          accepts_credit_card: boolean;
          accepts_pix: boolean;
          accepts_boleto: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          professional_id: string;
          provider: string;
          access_token: string;
          public_key?: string;
          webhook_url?: string;
          webhook_secret?: string;
          is_active?: boolean;
          max_installments?: number;
          accepts_credit_card?: boolean;
          accepts_pix?: boolean;
          accepts_boleto?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          professional_id?: string;
          provider?: string;
          access_token?: string;
          public_key?: string;
          webhook_url?: string;
          webhook_secret?: string;
          is_active?: boolean;
          max_installments?: number;
          accepts_credit_card?: boolean;
          accepts_pix?: boolean;
          accepts_boleto?: boolean;
          updated_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          appointment_id?: string;
          professional_id: string;
          provider: string;
          external_payment_id?: string;
          payment_link?: string;
          amount: number;
          status: string;
          payment_method?: string;
          installments: number;
          webhook_data?: any;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          appointment_id?: string;
          professional_id: string;
          provider: string;
          external_payment_id?: string;
          payment_link?: string;
          amount: number;
          status?: string;
          payment_method?: string;
          installments?: number;
          webhook_data?: any;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          appointment_id?: string;
          professional_id?: string;
          provider?: string;
          external_payment_id?: string;
          payment_link?: string;
          amount?: number;
          status?: string;
          payment_method?: string;
          installments?: number;
          webhook_data?: any;
          updated_at?: string;
        };
      };
      payment_webhooks: {
        Row: {
          id: string;
          provider: string;
          webhook_data: any;
          processed: boolean;
          error_message?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          provider: string;
          webhook_data: any;
          processed?: boolean;
          error_message?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          provider?: string;
          webhook_data?: any;
          processed?: boolean;
          error_message?: string;
        };
      };
      reminder_settings: {
        Row: {
          id: string;
          professional_id: string;
          is_active: boolean;
          reminder_times: number[];
          notification_channels: string[];
          whatsapp_template: string;
          email_template: string;
          sms_template: string;
          auto_cancel_hours: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          professional_id: string;
          is_active?: boolean;
          reminder_times?: number[];
          notification_channels?: string[];
          whatsapp_template?: string;
          email_template?: string;
          sms_template?: string;
          auto_cancel_hours?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          professional_id?: string;
          is_active?: boolean;
          reminder_times?: number[];
          notification_channels?: string[];
          whatsapp_template?: string;
          email_template?: string;
          sms_template?: string;
          auto_cancel_hours?: number;
          updated_at?: string;
        };
      };
      appointment_reminders: {
        Row: {
          id: string;
          appointment_id: string;
          professional_id: string;
          reminder_time: string;
          notification_channel: string;
          status: string;
          sent_at?: string;
          delivered_at?: string;
          response_received_at?: string;
          response_type?: string;
          retry_count: number;
          error_message?: string;
          metadata: any;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          appointment_id: string;
          professional_id: string;
          reminder_time: string;
          notification_channel: string;
          status?: string;
          sent_at?: string;
          delivered_at?: string;
          response_received_at?: string;
          response_type?: string;
          retry_count?: number;
          error_message?: string;
          metadata?: any;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          appointment_id?: string;
          professional_id?: string;
          reminder_time?: string;
          notification_channel?: string;
          status?: string;
          sent_at?: string;
          delivered_at?: string;
          response_received_at?: string;
          response_type?: string;
          retry_count?: number;
          error_message?: string;
          metadata?: any;
          updated_at?: string;
        };
      };
      reminder_responses: {
        Row: {
          id: string;
          reminder_id: string;
          appointment_id: string;
          response_type: string;
          response_data: any;
          client_phone?: string;
          client_email?: string;
          processed: boolean;
          processed_at?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          reminder_id: string;
          appointment_id: string;
          response_type: string;
          response_data?: any;
          client_phone?: string;
          client_email?: string;
          processed?: boolean;
          processed_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          reminder_id?: string;
          appointment_id?: string;
          response_type?: string;
          response_data?: any;
          client_phone?: string;
          client_email?: string;
          processed?: boolean;
          processed_at?: string;
        };
      };

    };
  };
}