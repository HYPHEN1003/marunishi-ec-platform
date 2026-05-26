export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      benchmark_shops: {
        Row: {
          base_url: string
          created_at: string
          deleted_at: string | null
          id: string
          is_active: boolean
          name: string
          priority: number
          rakuten_shop_code: string | null
          updated_at: string
          yahoo_seller_id: string | null
        }
        Insert: {
          base_url: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_active?: boolean
          name: string
          priority?: number
          rakuten_shop_code?: string | null
          updated_at?: string
          yahoo_seller_id?: string | null
        }
        Update: {
          base_url?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_active?: boolean
          name?: string
          priority?: number
          rakuten_shop_code?: string | null
          updated_at?: string
          yahoo_seller_id?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          level: number
          name: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          level?: number
          name: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          level?: number
          name?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      competitor_prices: {
        Row: {
          benchmark_shop_id: string | null
          created_at: string
          effective_price: number
          fetched_at: string
          id: string
          item_name: string
          mall: string
          price: number
          product_id: string | null
          shipping_fee: number
          shop_name: string
          url: string | null
        }
        Insert: {
          benchmark_shop_id?: string | null
          created_at?: string
          effective_price: number
          fetched_at?: string
          id?: string
          item_name: string
          mall: string
          price: number
          product_id?: string | null
          shipping_fee?: number
          shop_name: string
          url?: string | null
        }
        Update: {
          benchmark_shop_id?: string | null
          created_at?: string
          effective_price?: number
          fetched_at?: string
          id?: string
          item_name?: string
          mall?: string
          price?: number
          product_id?: string | null
          shipping_fee?: number
          shop_name?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competitor_prices_benchmark_shop_id_fkey"
            columns: ["benchmark_shop_id"]
            isOneToOne: false
            referencedRelation: "benchmark_shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competitor_prices_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_sales_summary: {
        Row: {
          category_id: string | null
          commission: number
          cost_total: number
          created_at: string
          date: string
          id: string
          inventory_level: number | null
          mall_type: string
          net_profit: number
          product_id: string | null
          quantity: number
          revenue: number
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          commission?: number
          cost_total?: number
          created_at?: string
          date: string
          id?: string
          inventory_level?: number | null
          mall_type: string
          net_profit?: number
          product_id?: string | null
          quantity?: number
          revenue?: number
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          commission?: number
          cost_total?: number
          created_at?: string
          date?: string
          id?: string
          inventory_level?: number | null
          mall_type?: string
          net_profit?: number
          product_id?: string | null
          quantity?: number
          revenue?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_sales_summary_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_sales_summary_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      forecasts: {
        Row: {
          confidence_lower_80: number | null
          confidence_lower_95: number | null
          confidence_upper_80: number | null
          confidence_upper_95: number | null
          created_at: string
          forecast_date: string
          id: string
          mall_type: string | null
          model_version: string | null
          predicted_quantity: number
          target_ref: string | null
          target_type: string
          target_uuid: string | null
        }
        Insert: {
          confidence_lower_80?: number | null
          confidence_lower_95?: number | null
          confidence_upper_80?: number | null
          confidence_upper_95?: number | null
          created_at?: string
          forecast_date: string
          id?: string
          mall_type?: string | null
          model_version?: string | null
          predicted_quantity?: number
          target_ref?: string | null
          target_type: string
          target_uuid?: string | null
        }
        Update: {
          confidence_lower_80?: number | null
          confidence_lower_95?: number | null
          confidence_upper_80?: number | null
          confidence_upper_95?: number | null
          created_at?: string
          forecast_date?: string
          id?: string
          mall_type?: string | null
          model_version?: string | null
          predicted_quantity?: number
          target_ref?: string | null
          target_type?: string
          target_uuid?: string | null
        }
        Relationships: []
      }
      inventory: {
        Row: {
          created_at: string
          id: string
          mall_type: string
          product_id: string
          quantity: number
          sync_status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          mall_type: string
          product_id: string
          quantity?: number
          sync_status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          mall_type?: string
          product_id?: string
          quantity?: number
          sync_status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          commission_amount: number
          cost_amount: number
          created_at: string
          deleted_at: string | null
          id: string
          mall_order_id: string
          mall_type: string
          ordered_at: string
          product_id: string | null
          quantity: number
          raw_data: Json | null
          status: string
          total_amount: number
          unit_price: number
          updated_at: string
        }
        Insert: {
          commission_amount?: number
          cost_amount?: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          mall_order_id: string
          mall_type: string
          ordered_at: string
          product_id?: string | null
          quantity?: number
          raw_data?: Json | null
          status?: string
          total_amount?: number
          unit_price?: number
          updated_at?: string
        }
        Update: {
          commission_amount?: number
          cost_amount?: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          mall_order_id?: string
          mall_type?: string
          ordered_at?: string
          product_id?: string | null
          quantity?: number
          raw_data?: Json | null
          status?: string
          total_amount?: number
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_mall_mappings: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          mall_product_id: string
          mall_sku: string | null
          mall_type: string
          product_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          mall_product_id: string
          mall_sku?: string | null
          mall_type: string
          product_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          mall_product_id?: string
          mall_sku?: string | null
          mall_type?: string
          product_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_mall_mappings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          attributes: Json
          brand: string | null
          category_id: string | null
          cost_price: number
          created_at: string
          deleted_at: string | null
          id: string
          internal_sku: string
          is_active: boolean
          is_monitored: boolean
          jan: string | null
          last_checked_at_rakuten: string | null
          last_checked_at_yahoo: string | null
          last_suggestion_level_rakuten: string | null
          last_suggestion_level_yahoo: string | null
          model: string | null
          my_price: number
          name: string
          sales_rank: number | null
          stock: number
          updated_at: string
        }
        Insert: {
          attributes?: Json
          brand?: string | null
          category_id?: string | null
          cost_price?: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          internal_sku: string
          is_active?: boolean
          is_monitored?: boolean
          jan?: string | null
          last_checked_at_rakuten?: string | null
          last_checked_at_yahoo?: string | null
          last_suggestion_level_rakuten?: string | null
          last_suggestion_level_yahoo?: string | null
          model?: string | null
          my_price?: number
          name: string
          sales_rank?: number | null
          stock?: number
          updated_at?: string
        }
        Update: {
          attributes?: Json
          brand?: string | null
          category_id?: string | null
          cost_price?: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          internal_sku?: string
          is_active?: boolean
          is_monitored?: boolean
          jan?: string | null
          last_checked_at_rakuten?: string | null
          last_checked_at_yahoo?: string | null
          last_suggestion_level_rakuten?: string | null
          last_suggestion_level_yahoo?: string | null
          model?: string | null
          my_price?: number
          name?: string
          sales_rank?: number | null
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_events: {
        Row: {
          created_at: string
          end_date: string
          event_name: string
          event_type: string
          id: string
          mall_type: string
          start_date: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date: string
          event_name: string
          event_type: string
          id?: string
          mall_type: string
          start_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          event_name?: string
          event_type?: string
          id?: string
          mall_type?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      search_history: {
        Row: {
          id: string
          lowest_mall: string | null
          lowest_price: number | null
          lowest_shop: string | null
          matched_product_id: string | null
          query_jan: string | null
          query_name: string | null
          result_count: number
          searched_at: string
          suggestion_level: string | null
          user_id: string | null
        }
        Insert: {
          id?: string
          lowest_mall?: string | null
          lowest_price?: number | null
          lowest_shop?: string | null
          matched_product_id?: string | null
          query_jan?: string | null
          query_name?: string | null
          result_count?: number
          searched_at?: string
          suggestion_level?: string | null
          user_id?: string | null
        }
        Update: {
          id?: string
          lowest_mall?: string | null
          lowest_price?: number | null
          lowest_shop?: string | null
          matched_product_id?: string | null
          query_jan?: string | null
          query_name?: string | null
          result_count?: number
          searched_at?: string
          suggestion_level?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "search_history_matched_product_id_fkey"
            columns: ["matched_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

