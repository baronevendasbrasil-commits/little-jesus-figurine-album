export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      broski_donations: {
        Row: {
          access_hash: string
          amount_cents: number
          amount_refunded: number
          client_ip_address: string | null
          client_user_agent: string | null
          confirmed_at: string | null
          created_at: string
          creation_attempts: number
          creation_error: string | null
          creation_retryable: boolean
          currency: string
          donor_email: string
          donor_name: string
          external_reference: string
          fbc: string | null
          fbp: string | null
          id: string
          last_event_created: number
          meta_report_error: string | null
          meta_reported_at: string | null
          method: string
          multibanco: Json | null
          provider_id: string | null
          request_body: string | null
          request_hash: string
          request_payload: NonNullable<Json>
          retry_until: string | null
          sck: string | null
          src: string | null
          status: string
          tracking_allowed: boolean
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          utmify_report_error: string | null
          utmify_reported_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_hash: string
          amount_cents: number
          amount_refunded?: number
          client_ip_address?: string | null
          client_user_agent?: string | null
          confirmed_at?: string | null
          created_at?: string
          creation_attempts?: number
          creation_error?: string | null
          creation_retryable?: boolean
          currency?: string
          donor_email: string
          donor_name: string
          external_reference: string
          fbc?: string | null
          fbp?: string | null
          id: string
          last_event_created?: number
          meta_report_error?: string | null
          meta_reported_at?: string | null
          method: string
          multibanco?: Json | null
          provider_id?: string | null
          request_body?: string | null
          request_hash: string
          request_payload: NonNullable<Json>
          retry_until?: string | null
          sck?: string | null
          src?: string | null
          status?: string
          tracking_allowed?: boolean
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          utmify_report_error?: string | null
          utmify_reported_at?: string | null
        }
        Update: {
          access_hash?: string
          amount_cents?: number
          amount_refunded?: number
          client_ip_address?: string | null
          client_user_agent?: string | null
          confirmed_at?: string | null
          created_at?: string
          creation_attempts?: number
          creation_error?: string | null
          creation_retryable?: boolean
          currency?: string
          donor_email?: string
          donor_name?: string
          external_reference?: string
          fbc?: string | null
          fbp?: string | null
          id?: string
          last_event_created?: number
          meta_report_error?: string | null
          meta_reported_at?: string | null
          method?: string
          multibanco?: Json | null
          provider_id?: string | null
          request_body?: string | null
          request_hash?: string
          request_payload?: NonNullable<Json>
          retry_until?: string | null
          sck?: string | null
          src?: string | null
          status?: string
          tracking_allowed?: boolean
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          utmify_report_error?: string | null
          utmify_reported_at?: string | null
        }
        Relationships: []
      }
      broski_payment_events: {
        Row: {
          donation_id: string
          event_type: string
          id: string
          received_at: string
        }
        ComputedFields: never
        Insert: {
          donation_id: string
          event_type: string
          id: string
          received_at?: string
        }
        Update: {
          donation_id?: string
          event_type?: string
          id?: string
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "broski_payment_events_donation_id_fkey"
            columns: ["donation_id"]
            isOneToOne: false
            referencedRelation: "broski_donations"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_orders: {
        Row: {
          access_hash: string
          amount_cents: number
          confirmed: boolean
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string
          delivery: Json | null
          expires_at: string | null
          id: string
          pix_code: string | null
          provider_id: string | null
          public_support: boolean
          request_id: string
          status: string
          updated_at: string
          webhook_hash: string
        }
        ComputedFields: never
        Insert: {
          access_hash: string
          amount_cents: number
          confirmed?: boolean
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone: string
          delivery?: Json | null
          expires_at?: string | null
          id?: string
          pix_code?: string | null
          provider_id?: string | null
          public_support?: boolean
          request_id: string
          status?: string
          updated_at?: string
          webhook_hash: string
        }
        Update: {
          access_hash?: string
          amount_cents?: number
          confirmed?: boolean
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          delivery?: Json | null
          expires_at?: string | null
          id?: string
          pix_code?: string | null
          provider_id?: string | null
          public_support?: boolean
          request_id?: string
          status?: string
          updated_at?: string
          webhook_hash?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_broski_event: {
        Args: {
          p_amount: number
          p_amount_refunded: number
          p_currency: string
          p_event_created: number
          p_event_id: string
          p_event_type: string
          p_external_reference: string
          p_method: string
          p_paid_at: string
          p_provider_id: string
          p_status: string
        }
        Returns: string
      }
      campaign_payment_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      confirm_campaign_payment: {
        Args: {
          p_amount_cents: number
          p_order_id: string
          p_provider_id: string
          p_status: string
        }
        Returns: string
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
