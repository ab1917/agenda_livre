export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          client_email: string | null
          client_name: string
          client_phone: string
          created_at: string
          id: string
          notes: string | null
          payment_id: string | null
          payment_link: string | null
          payment_method: string | null
          payment_provider: string | null
          payment_status: string | null
          professional_id: string
          service_id: string | null
          status: string
          total_price: number | null
          updated_at: string
          coupon_code: string | null
          original_price: number | null
          discount_amount: number | null
          final_price: number | null
        }
        Insert: {
          appointment_date: string
          appointment_time: string
          client_email?: string | null
          client_name: string
          client_phone: string
          created_at?: string
          id?: string
          notes?: string | null
          payment_id?: string | null
          payment_link?: string | null
          payment_method?: string | null
          payment_provider?: string | null
          payment_status?: string | null
          professional_id: string
          service_id?: string | null
          status?: string
          total_price?: number | null
          updated_at?: string
          coupon_code?: string | null
          original_price?: number | null
          discount_amount?: number | null
          final_price?: number | null
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          client_email?: string | null
          client_name?: string
          client_phone?: string
          created_at?: string
          id?: string
          notes?: string | null
          payment_id?: string | null
          payment_link?: string | null
          payment_method?: string | null
          payment_provider?: string | null
          payment_status?: string | null
          professional_id?: string
          service_id?: string | null
          status?: string
          total_price?: number | null
          updated_at?: string
          coupon_code?: string | null
          original_price?: number | null
          discount_amount?: number | null
          final_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_logs: {
        Row: {
          id: string
          instance_name: string
          event_type: string
          event_data: Json
          professional_id: string | null
          created_at: string
          status: string
          processed_at: string | null
          error_message: string | null
          metadata: Json
        }
        Insert: {
          id?: string
          instance_name: string
          event_type: string
          event_data?: Json
          professional_id?: string | null
          created_at?: string
          status?: string
          processed_at?: string | null
          error_message?: string | null
          metadata?: Json
        }
        Update: {
          id?: string
          instance_name?: string
          event_type?: string
          event_data?: Json
          professional_id?: string | null
          created_at?: string
          status?: string
          processed_at?: string | null
          error_message?: string | null
          metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: "automation_logs_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_slots: {
        Row: {
          created_at: string
          day_of_week: number
          duration: number
          end_time: string
          id: string
          is_active: boolean
          professional_id: string
          start_time: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          duration?: number
          end_time: string
          id?: string
          is_active?: boolean
          professional_id: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          duration?: number
          end_time?: string
          id?: string
          is_active?: boolean
          professional_id?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_slots_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          booking_date: string
          booking_time: string
          client_email: string | null
          client_name: string
          client_phone: string
          confirmation_sent: boolean | null
          created_at: string
          id: string
          notes: string | null
          payment_link: string | null
          payment_method: string
          payment_status: string | null
          professional_id: string
          reminder_sent: boolean | null
          service_id: string
          status: string | null
          total_price: number
          updated_at: string
          webhook_sent: boolean | null
          whatsapp_message_id: string | null
        }
        Insert: {
          booking_date: string
          booking_time: string
          client_email?: string | null
          client_name: string
          client_phone: string
          confirmation_sent?: boolean | null
          created_at?: string
          id?: string
          notes?: string | null
          payment_link?: string | null
          payment_method: string
          payment_status?: string | null
          professional_id: string
          reminder_sent?: boolean | null
          service_id: string
          status?: string | null
          total_price: number
          updated_at?: string
          webhook_sent?: boolean | null
          whatsapp_message_id?: string | null
        }
        Update: {
          booking_date?: string
          booking_time?: string
          client_email?: string | null
          client_name?: string
          client_phone?: string
          confirmation_sent?: boolean | null
          created_at?: string
          id?: string
          notes?: string | null
          payment_link?: string | null
          payment_method?: string
          payment_status?: string | null
          professional_id?: string
          reminder_sent?: boolean | null
          service_id?: string
          status?: string | null
          total_price?: number
          updated_at?: string
          webhook_sent?: boolean | null
          whatsapp_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_settings: {
        Row: {
          accepts_credit_card: boolean | null
          access_token: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          max_installments: number | null
          professional_id: string
          provider: string
  
          updated_at: string | null
          webhook_url: string | null
        }
        Insert: {
          accepts_credit_card?: boolean | null
          access_token?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          max_installments?: number | null
          professional_id: string
          provider: string
  
          updated_at?: string | null
          webhook_url?: string | null
        }
        Update: {
          accepts_credit_card?: boolean | null
          access_token?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          max_installments?: number | null
          professional_id?: string
          provider?: string
  
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_settings_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_limits: {
        Row: {
          created_at: string
          has_advanced_reports: boolean | null
          has_payment_integration: boolean | null
          has_reminders: boolean | null
          has_whatsapp_automation: boolean | null
          id: string
          monthly_bookings_limit: number | null
          plan_name: string
          price_monthly: number | null
          price_yearly: number | null
        }
        Insert: {
          created_at?: string
          has_advanced_reports?: boolean | null
          has_payment_integration?: boolean | null
          has_reminders?: boolean | null
          has_whatsapp_automation?: boolean | null
          id?: string
          monthly_bookings_limit?: number | null
          plan_name: string
          price_monthly?: number | null
          price_yearly?: number | null
        }
        Update: {
          created_at?: string
          has_advanced_reports?: boolean | null
          has_payment_integration?: boolean | null
          has_reminders?: boolean | null
          has_whatsapp_automation?: boolean | null
          id?: string
          monthly_bookings_limit?: number | null
          plan_name?: string
          price_monthly?: number | null
          price_yearly?: number | null
        }
        Relationships: []
      }
      professionals: {
        Row: {
          address: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          evolution_instance_id: string | null
          id: string
          monthly_bookings_count: number | null
          name: string
          phone: string | null
          plan: string | null
          plan_expires_at: string | null
          rating: number | null
          review_count: number | null
          slug: string
          updated_at: string
          user_id: string
          webhook_url: string | null
          whatsapp_number: string | null
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          evolution_instance_id?: string | null
          id?: string
          monthly_bookings_count?: number | null
          name: string
          phone?: string | null
          plan?: string | null
          plan_expires_at?: string | null
          rating?: number | null
          review_count?: number | null
          slug: string
          updated_at?: string
          user_id: string
          webhook_url?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          evolution_instance_id?: string | null
          id?: string
          monthly_bookings_count?: number | null
          name?: string
          phone?: string | null
          plan?: string | null
          plan_expires_at?: string | null
          rating?: number | null
          review_count?: number | null
          slug?: string
          updated_at?: string
          user_id?: string
          webhook_url?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      service_coupons: {
        Row: {
          id: string
          service_id: string
          professional_id: string
          code: string
          discount_type: string
          discount_value: number
          min_amount: number | null
          max_discount: number | null
          valid_days: number[] | null
          payment_method: string
          usage_limit: number | null
          usage_count: number
          is_active: boolean
          expires_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          service_id: string
          professional_id: string
          code: string
          discount_type: string
          discount_value: number
          min_amount?: number | null
          max_discount?: number | null
          valid_days?: number[] | null
          payment_method?: string
          usage_limit?: number | null
          usage_count?: number
          is_active?: boolean
          expires_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          service_id?: string
          professional_id?: string
          code?: string
          discount_type?: string
          discount_value?: number
          min_amount?: number | null
          max_discount?: number | null
          valid_days?: number[] | null
          payment_method?: string
          usage_limit?: number | null
          usage_count?: number
          is_active?: boolean
          expires_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_coupons_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_coupons_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professionals"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_usage: {
        Row: {
          id: string
          coupon_id: string
          appointment_id: string
          client_phone: string
          used_at: string
          discount_amount: number
          original_price: number
          final_price: number
        }
        Insert: {
          id?: string
          coupon_id: string
          appointment_id: string
          client_phone: string
          used_at?: string
          discount_amount: number
          original_price: number
          final_price: number
        }
        Update: {
          id?: string
          coupon_id?: string
          appointment_id?: string
          client_phone?: string
          used_at?: string
          discount_amount?: number
          original_price?: number
          final_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "coupon_usage_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "service_coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usage_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          description: string | null
          duration: number
          id: string
          is_active: boolean | null
          name: string
          price: number
          professional_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration: number
          id?: string
          is_active?: boolean | null
          name: string
          price: number
          professional_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: number
          id?: string
          is_active?: boolean | null
          name?: string
          price?: number
          professional_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          id: string
          email: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_plan_limits: {
        Args: { prof_id: string; action_type: string }
        Returns: boolean
      }
      create_professionals_table: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      table_exists: {
        Args: { table_name: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
