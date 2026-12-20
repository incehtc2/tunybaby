/**
 * OTOMATİK ÜRETİLDİ — elle düzenleme. Kaynak: supabase/migrations
 * Yeniden üretmek için: pnpm db:types
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      addresses: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          full_name: string;
          phone: string;
          city: string;
          district: string;
          address_line: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          full_name: string;
          phone: string;
          city: string;
          district: string;
          address_line: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          full_name?: string;
          phone?: string;
          city?: string;
          district?: string;
          address_line?: string;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      audit_logs: {
        Row: {
          id: number;
          actor_id: string | null;
          action: string;
          entity: string;
          entity_id: string | null;
          diff: Json | null;
          created_at: string;
        };
        Insert: {
          actor_id?: string | null;
          action: string;
          entity: string;
          entity_id?: string | null;
          diff?: Json | null;
          created_at?: string;
        };
        Update: {
          actor_id?: string | null;
          action?: string;
          entity?: string;
          entity_id?: string | null;
          diff?: Json | null;
          created_at?: string;
        };
        Relationships: [
        ];
      };
      banners: {
        Row: {
          id: string;
          placement: string;
          image_url: string;
          image_url_mobile: string | null;
          alt_text: string;
          title: string | null;
          link_type: Database['public']['Enums']['banner_link_type'];
          link_target: string | null;
          starts_at: string | null;
          ends_at: string | null;
          sort_order: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          placement?: string;
          image_url: string;
          image_url_mobile?: string | null;
          alt_text: string;
          title?: string | null;
          link_type?: Database['public']['Enums']['banner_link_type'];
          link_target?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          placement?: string;
          image_url?: string;
          image_url_mobile?: string | null;
          alt_text?: string;
          title?: string | null;
          link_type?: Database['public']['Enums']['banner_link_type'];
          link_target?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [
        ];
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          variant_id: string;
          quantity: number;
        };
        Insert: {
          id?: string;
          cart_id: string;
          variant_id: string;
          quantity: number;
        };
        Update: {
          id?: string;
          cart_id?: string;
          variant_id?: string;
          quantity?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'cart_items_cart_id_fkey';
            columns: ['cart_id'];
            isOneToOne: false;
            referencedRelation: 'carts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cart_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      carts: {
        Row: {
          id: string;
          user_id: string | null;
          session_id: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          session_id?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          session_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      categories: {
        Row: {
          id: string;
          parent_id: string | null;
          slug: string;
          name_tr: string;
          icon: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          parent_id?: string | null;
          slug: string;
          name_tr: string;
          icon?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          parent_id?: string | null;
          slug?: string;
          name_tr?: string;
          icon?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'categories_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      child_profiles: {
        Row: {
          id: string;
          parent_id: string;
          nickname: string | null;
          birth_year: number;
          birth_month: number;
          gender: string | null;
          height_cm: number | null;
          weight_kg: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_id: string;
          nickname?: string | null;
          birth_year: number;
          birth_month: number;
          gender?: string | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          parent_id?: string;
          nickname?: string | null;
          birth_year?: number;
          birth_month?: number;
          gender?: string | null;
          height_cm?: number | null;
          weight_kg?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      collection_products: {
        Row: {
          collection_id: string;
          product_id: string;
          sort_order: number;
        };
        Insert: {
          collection_id: string;
          product_id: string;
          sort_order?: number;
        };
        Update: {
          collection_id?: string;
          product_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'collection_products_collection_id_fkey';
            columns: ['collection_id'];
            isOneToOne: false;
            referencedRelation: 'collections';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collection_products_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      collections: {
        Row: {
          id: string;
          slug: string;
          title: string;
          subtitle: string | null;
          cover_url: string | null;
          cover_alt: string | null;
          sort_order: number;
          starts_at: string | null;
          ends_at: string | null;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          subtitle?: string | null;
          cover_url?: string | null;
          cover_alt?: string | null;
          sort_order?: number;
          starts_at?: string | null;
          ends_at?: string | null;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          subtitle?: string | null;
          cover_url?: string | null;
          cover_alt?: string | null;
          sort_order?: number;
          starts_at?: string | null;
          ends_at?: string | null;
          is_active?: boolean;
        };
        Relationships: [
        ];
      };
      consent_events: {
        Row: {
          id: number;
          user_id: string;
          consent: Database['public']['Enums']['consent_type'];
          granted: boolean;
          text_version: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          consent: Database['public']['Enums']['consent_type'];
          granted: boolean;
          text_version?: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          consent?: Database['public']['Enums']['consent_type'];
          granted?: boolean;
          text_version?: string;
          created_at?: string;
        };
        Relationships: [
        ];
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          type: Database['public']['Enums']['coupon_type'];
          value: number;
          min_order_kurus: number;
          starts_at: string | null;
          ends_at: string | null;
          usage_limit: number | null;
          per_user_limit: number | null;
          used_count: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          code: string;
          type: Database['public']['Enums']['coupon_type'];
          value: number;
          min_order_kurus?: number;
          starts_at?: string | null;
          ends_at?: string | null;
          usage_limit?: number | null;
          per_user_limit?: number | null;
          used_count?: number;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          code?: string;
          type?: Database['public']['Enums']['coupon_type'];
          value?: number;
          min_order_kurus?: number;
          starts_at?: string | null;
          ends_at?: string | null;
          usage_limit?: number | null;
          per_user_limit?: number | null;
          used_count?: number;
          is_active?: boolean;
        };
        Relationships: [
        ];
      };
      favorites: {
        Row: {
          user_id: string;
          product_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          product_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          product_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'favorites_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          body: string;
          payload: Json;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          title: string;
          body: string;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: string;
          title?: string;
          body?: string;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [
        ];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          variant_id: string | null;
          product_name_snapshot: string;
          image_url_snapshot: string | null;
          sku: string;
          size: Database['public']['Enums']['size_code'];
          color: string;
          unit_price_kurus: number;
          quantity: number;
        };
        Insert: {
          id?: string;
          order_id: string;
          variant_id?: string | null;
          product_name_snapshot: string;
          image_url_snapshot?: string | null;
          sku: string;
          size: Database['public']['Enums']['size_code'];
          color: string;
          unit_price_kurus: number;
          quantity: number;
        };
        Update: {
          id?: string;
          order_id?: string;
          variant_id?: string | null;
          product_name_snapshot?: string;
          image_url_snapshot?: string | null;
          sku?: string;
          size?: Database['public']['Enums']['size_code'];
          color?: string;
          unit_price_kurus?: number;
          quantity?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      orders: {
        Row: {
          id: string;
          order_no: string;
          user_id: string | null;
          guest_email: string | null;
          status: Database['public']['Enums']['order_status'];
          subtotal_kurus: number;
          discount_kurus: number;
          shipping_kurus: number;
          grand_total_kurus: number;
          coupon_code: string | null;
          payment_method: Database['public']['Enums']['payment_method'];
          payment_status: Database['public']['Enums']['payment_status'];
          payment_provider_ref: string | null;
          installments: number;
          idempotency_key: string;
          shipping_address_snapshot: Json;
          is_gift: boolean;
          gift_note: string | null;
          created_at: string;
          updated_at: string;
          guest_access_token: string;
          delivery_method: string;
          estimated_delivery_from: string | null;
          estimated_delivery_to: string | null;
          payment_failure_code: string | null;
          paid_at: string | null;
          review_requested_at: string | null;
          cancel_reason: string | null;
        };
        Insert: {
          id?: string;
          order_no?: string;
          user_id?: string | null;
          guest_email?: string | null;
          status?: Database['public']['Enums']['order_status'];
          subtotal_kurus: number;
          discount_kurus?: number;
          shipping_kurus?: number;
          grand_total_kurus: number;
          coupon_code?: string | null;
          payment_method?: Database['public']['Enums']['payment_method'];
          payment_status?: Database['public']['Enums']['payment_status'];
          payment_provider_ref?: string | null;
          installments?: number;
          idempotency_key: string;
          shipping_address_snapshot: Json;
          is_gift?: boolean;
          gift_note?: string | null;
          created_at?: string;
          updated_at?: string;
          guest_access_token?: string;
          delivery_method?: string;
          estimated_delivery_from?: string | null;
          estimated_delivery_to?: string | null;
          payment_failure_code?: string | null;
          paid_at?: string | null;
          review_requested_at?: string | null;
          cancel_reason?: string | null;
        };
        Update: {
          id?: string;
          order_no?: string;
          user_id?: string | null;
          guest_email?: string | null;
          status?: Database['public']['Enums']['order_status'];
          subtotal_kurus?: number;
          discount_kurus?: number;
          shipping_kurus?: number;
          grand_total_kurus?: number;
          coupon_code?: string | null;
          payment_method?: Database['public']['Enums']['payment_method'];
          payment_status?: Database['public']['Enums']['payment_status'];
          payment_provider_ref?: string | null;
          installments?: number;
          idempotency_key?: string;
          shipping_address_snapshot?: Json;
          is_gift?: boolean;
          gift_note?: string | null;
          created_at?: string;
          updated_at?: string;
          guest_access_token?: string;
          delivery_method?: string;
          estimated_delivery_from?: string | null;
          estimated_delivery_to?: string | null;
          payment_failure_code?: string | null;
          paid_at?: string | null;
          review_requested_at?: string | null;
          cancel_reason?: string | null;
        };
        Relationships: [
        ];
      };
      payment_attempts: {
        Row: {
          id: number;
          order_id: string;
          outcome: string;
          card_last4: string | null;
          installments: number;
          created_at: string;
        };
        Insert: {
          order_id: string;
          outcome: string;
          card_last4?: string | null;
          installments?: number;
          created_at?: string;
        };
        Update: {
          order_id?: string;
          outcome?: string;
          card_last4?: string | null;
          installments?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_attempts_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_test_cards: {
        Row: {
          number: string;
          outcome: string;
        };
        Insert: {
          number: string;
          outcome: string;
        };
        Update: {
          number?: string;
          outcome?: string;
        };
        Relationships: [
        ];
      };
      product_certificates: {
        Row: {
          id: string;
          product_id: string;
          kind: Database['public']['Enums']['certificate_kind'];
          title: string;
          file_url: string | null;
          is_demo: boolean;
        };
        Insert: {
          id?: string;
          product_id: string;
          kind: Database['public']['Enums']['certificate_kind'];
          title: string;
          file_url?: string | null;
          is_demo?: boolean;
        };
        Update: {
          id?: string;
          product_id?: string;
          kind?: Database['public']['Enums']['certificate_kind'];
          title?: string;
          file_url?: string | null;
          is_demo?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'product_certificates_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_colors: {
        Row: {
          id: string;
          product_id: string;
          name: string;
          hex: string;
          pattern: string | null;
          sort_order: number;
          family: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          name: string;
          hex: string;
          pattern?: string | null;
          sort_order?: number;
          family?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          name?: string;
          hex?: string;
          pattern?: string | null;
          sort_order?: number;
          family?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_colors_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          color_id: string | null;
          url: string;
          alt_text: string;
          width: number | null;
          height: number | null;
          blurhash: string | null;
          sort_order: number;
        };
        Insert: {
          id?: string;
          product_id: string;
          color_id?: string | null;
          url: string;
          alt_text: string;
          width?: number | null;
          height?: number | null;
          blurhash?: string | null;
          sort_order?: number;
        };
        Update: {
          id?: string;
          product_id?: string;
          color_id?: string | null;
          url?: string;
          alt_text?: string;
          width?: number | null;
          height?: number | null;
          blurhash?: string | null;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'product_images_color_id_fkey';
            columns: ['color_id'];
            isOneToOne: false;
            referencedRelation: 'product_colors';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_images_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          color_id: string;
          sku: string;
          size: Database['public']['Enums']['size_code'];
          price_override_kurus: number | null;
          stock_qty: number;
          chest_cm: number | null;
          length_cm: number | null;
          sleeve_cm: number | null;
          is_active: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          color_id: string;
          sku: string;
          size: Database['public']['Enums']['size_code'];
          price_override_kurus?: number | null;
          stock_qty?: number;
          chest_cm?: number | null;
          length_cm?: number | null;
          sleeve_cm?: number | null;
          is_active?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          color_id?: string;
          sku?: string;
          size?: Database['public']['Enums']['size_code'];
          price_override_kurus?: number | null;
          stock_qty?: number;
          chest_cm?: number | null;
          length_cm?: number | null;
          sleeve_cm?: number | null;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_variants_color_id_fkey';
            columns: ['color_id'];
            isOneToOne: false;
            referencedRelation: 'product_colors';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_variants_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      products: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          long_description: string | null;
          category_id: string;
          brand: string;
          gender: Database['public']['Enums']['product_gender'];
          fabric_composition: string;
          closure_type: Database['public']['Enums']['closure_type'];
          has_cords: boolean;
          wash_temp_c: number;
          care_codes: string[];
          safety_tags: string[];
          fit_type: Database['public']['Enums']['fit_type'] | null;
          usage_warning: string | null;
          origin_country: string | null;
          model_info: string | null;
          price_kurus: number;
          compare_at_kurus: number | null;
          currency: string;
          is_demo: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          sold_count: number;
          search_norm: string | null;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description: string;
          long_description?: string | null;
          category_id: string;
          brand?: string;
          gender?: Database['public']['Enums']['product_gender'];
          fabric_composition: string;
          closure_type: Database['public']['Enums']['closure_type'];
          has_cords?: boolean;
          wash_temp_c: number;
          care_codes?: string[];
          safety_tags?: string[];
          fit_type?: Database['public']['Enums']['fit_type'] | null;
          usage_warning?: string | null;
          origin_country?: string | null;
          model_info?: string | null;
          price_kurus: number;
          compare_at_kurus?: number | null;
          currency?: string;
          is_demo?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          sold_count?: number;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string;
          long_description?: string | null;
          category_id?: string;
          brand?: string;
          gender?: Database['public']['Enums']['product_gender'];
          fabric_composition?: string;
          closure_type?: Database['public']['Enums']['closure_type'];
          has_cords?: boolean;
          wash_temp_c?: number;
          care_codes?: string[];
          safety_tags?: string[];
          fit_type?: Database['public']['Enums']['fit_type'] | null;
          usage_warning?: string | null;
          origin_country?: string | null;
          model_info?: string | null;
          price_kurus?: number;
          compare_at_kurus?: number | null;
          currency?: string;
          is_demo?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          sold_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          birth_date: string | null;
          kvkk_consent_at: string | null;
          marketing_consent_at: string | null;
          personalized_ads_consent_at: string | null;
          notify_campaigns: boolean;
          theme: string;
          locale: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          birth_date?: string | null;
          kvkk_consent_at?: string | null;
          marketing_consent_at?: string | null;
          personalized_ads_consent_at?: string | null;
          notify_campaigns?: boolean;
          theme?: string;
          locale?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          birth_date?: string | null;
          kvkk_consent_at?: string | null;
          marketing_consent_at?: string | null;
          personalized_ads_consent_at?: string | null;
          notify_campaigns?: boolean;
          theme?: string;
          locale?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      push_tokens: {
        Row: {
          token: string;
          user_id: string;
          platform: string;
          updated_at: string;
        };
        Insert: {
          token: string;
          user_id: string;
          platform: string;
          updated_at?: string;
        };
        Update: {
          token?: string;
          user_id?: string;
          platform?: string;
          updated_at?: string;
        };
        Relationships: [
        ];
      };
      return_items: {
        Row: {
          return_id: string;
          order_item_id: string;
          quantity: number;
        };
        Insert: {
          return_id: string;
          order_item_id: string;
          quantity: number;
        };
        Update: {
          return_id?: string;
          order_item_id?: string;
          quantity?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'return_items_order_item_id_fkey';
            columns: ['order_item_id'];
            isOneToOne: false;
            referencedRelation: 'order_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'return_items_return_id_fkey';
            columns: ['return_id'];
            isOneToOne: false;
            referencedRelation: 'returns';
            referencedColumns: ['id'];
          },
        ];
      };
      returns: {
        Row: {
          id: string;
          order_id: string;
          status: Database['public']['Enums']['return_status'];
          reason: Database['public']['Enums']['return_reason'];
          note: string | null;
          photo_urls: string[];
          requested_at: string;
          return_code: string | null;
          return_tracking_no: string | null;
          refund_kurus: number | null;
          events: Json;
          staff_note: string | null;
        };
        Insert: {
          id?: string;
          order_id: string;
          status?: Database['public']['Enums']['return_status'];
          reason: Database['public']['Enums']['return_reason'];
          note?: string | null;
          photo_urls?: string[];
          requested_at?: string;
          return_code?: string | null;
          return_tracking_no?: string | null;
          refund_kurus?: number | null;
          events?: Json;
          staff_note?: string | null;
        };
        Update: {
          id?: string;
          order_id?: string;
          status?: Database['public']['Enums']['return_status'];
          reason?: Database['public']['Enums']['return_reason'];
          note?: string | null;
          photo_urls?: string[];
          requested_at?: string;
          return_code?: string | null;
          return_tracking_no?: string | null;
          refund_kurus?: number | null;
          events?: Json;
          staff_note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'returns_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      review_photos: {
        Row: {
          id: string;
          review_id: string;
          url: string;
        };
        Insert: {
          id?: string;
          review_id: string;
          url: string;
        };
        Update: {
          id?: string;
          review_id?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'review_photos_review_id_fkey';
            columns: ['review_id'];
            isOneToOne: false;
            referencedRelation: 'reviews';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          product_id: string;
          user_id: string | null;
          rating: number;
          title: string | null;
          body: string | null;
          size: Database['public']['Enums']['size_code'] | null;
          fit_feedback: Database['public']['Enums']['fit_feedback'] | null;
          child_height_cm: number | null;
          child_weight_kg: number | null;
          is_verified_purchase: boolean;
          status: Database['public']['Enums']['review_status'];
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          user_id?: string | null;
          rating: number;
          title?: string | null;
          body?: string | null;
          size?: Database['public']['Enums']['size_code'] | null;
          fit_feedback?: Database['public']['Enums']['fit_feedback'] | null;
          child_height_cm?: number | null;
          child_weight_kg?: number | null;
          is_verified_purchase?: boolean;
          status?: Database['public']['Enums']['review_status'];
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          user_id?: string | null;
          rating?: number;
          title?: string | null;
          body?: string | null;
          size?: Database['public']['Enums']['size_code'] | null;
          fit_feedback?: Database['public']['Enums']['fit_feedback'] | null;
          child_height_cm?: number | null;
          child_weight_kg?: number | null;
          is_verified_purchase?: boolean;
          status?: Database['public']['Enums']['review_status'];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      shipments: {
        Row: {
          id: string;
          order_id: string;
          carrier: string;
          tracking_no: string | null;
          status: Database['public']['Enums']['shipment_status'];
          events: Json;
          shipped_at: string | null;
          delivered_at: string | null;
        };
        Insert: {
          id?: string;
          order_id: string;
          carrier: string;
          tracking_no?: string | null;
          status?: Database['public']['Enums']['shipment_status'];
          events?: Json;
          shipped_at?: string | null;
          delivered_at?: string | null;
        };
        Update: {
          id?: string;
          order_id?: string;
          carrier?: string;
          tracking_no?: string | null;
          status?: Database['public']['Enums']['shipment_status'];
          events?: Json;
          shipped_at?: string | null;
          delivered_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'shipments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      size_guides: {
        Row: {
          id: string;
          category_id: string;
          measurements_json: Json;
        };
        Insert: {
          id?: string;
          category_id: string;
          measurements_json: Json;
        };
        Update: {
          id?: string;
          category_id?: string;
          measurements_json?: Json;
        };
        Relationships: [
          {
            foreignKeyName: 'size_guides_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      staff_roles: {
        Row: {
          user_id: string;
          role: Database['public']['Enums']['staff_role'];
          granted_at: string;
        };
        Insert: {
          user_id: string;
          role: Database['public']['Enums']['staff_role'];
          granted_at?: string;
        };
        Update: {
          user_id?: string;
          role?: Database['public']['Enums']['staff_role'];
          granted_at?: string;
        };
        Relationships: [
        ];
      };
      stock_alerts: {
        Row: {
          user_id: string;
          variant_id: string;
          created_at: string;
          notified_at: string | null;
        };
        Insert: {
          user_id: string;
          variant_id: string;
          created_at?: string;
          notified_at?: string | null;
        };
        Update: {
          user_id?: string;
          variant_id?: string;
          created_at?: string;
          notified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'stock_alerts_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      store_settings: {
        Row: {
          id: boolean;
          free_shipping_threshold_kurus: number;
          shipping_fee_kurus: number;
          return_window_days: number;
          updated_at: string;
          popular_searches: string[];
          payment_mode: string;
          demo_step_seconds: number;
          low_stock_threshold: number;
        };
        Insert: {
          id?: boolean;
          free_shipping_threshold_kurus?: number;
          shipping_fee_kurus?: number;
          return_window_days?: number;
          updated_at?: string;
          popular_searches?: string[];
          payment_mode?: string;
          demo_step_seconds?: number;
          low_stock_threshold?: number;
        };
        Update: {
          id?: boolean;
          free_shipping_threshold_kurus?: number;
          shipping_fee_kurus?: number;
          return_window_days?: number;
          updated_at?: string;
          popular_searches?: string[];
          payment_mode?: string;
          demo_step_seconds?: number;
          low_stock_threshold?: number;
        };
        Relationships: [
        ];
      };
    };
    Views: {
      product_cards: {
        Row: {
          id: string | null;
          slug: string | null;
          name: string | null;
          brand: string | null;
          category_id: string | null;
          category_slug: string | null;
          category_ids: string[] | null;
          art_kind: string | null;
          gender: Database['public']['Enums']['product_gender'] | null;
          closure_type: Database['public']['Enums']['closure_type'] | null;
          safety_tags: string[] | null;
          fit_type: Database['public']['Enums']['fit_type'] | null;
          price_kurus: number | null;
          compare_at_kurus: number | null;
          discount_percent: number | null;
          created_at: string | null;
          image_url: string | null;
          image_alt: string | null;
          blurhash: string | null;
          colors: Json | null;
          color_families: string[] | null;
          color_count: number | null;
          sizes: Database['public']['Enums']['size_code'][] | null;
          sizes_in_stock: Database['public']['Enums']['size_code'][] | null;
          total_stock: number | null;
          rating_avg: number | null;
          rating_count: number | null;
          sold_count: number | null;
          is_demo: boolean | null;
          search_norm: string | null;
        };
        Relationships: [];
      };
      product_review_stats: {
        Row: {
          product_id: string | null;
          review_count: number | null;
          rating_avg: number | null;
          r5: number | null;
          r4: number | null;
          r3: number | null;
          r2: number | null;
          r1: number | null;
          fit_small: number | null;
          fit_true: number | null;
          fit_large: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      add_business_days: { Args: { p_from: string; p_days: number }; Returns: string };
      admin_bulk_set_stock: { Args: { p_items: Json }; Returns: Json };
      admin_cancel_order: { Args: { p_order_id: string; p_reason: string }; Returns: undefined };
      admin_dashboard: { Args: { p_days?: number }; Returns: Json };
      admin_get_customer: { Args: { p_user_id: string }; Returns: Json };
      admin_get_order: { Args: { p_order_id: string }; Returns: Json };
      admin_import_catalog: { Args: { p_products: Json; p_variants: Json }; Returns: Json };
      admin_list_customers: { Args: { p_search?: string; p_limit?: number; p_offset?: number }; Returns: { id: string; email: string; full_name: string; created_at: string; kvkk_accepted: boolean; marketing_consent: boolean; order_count: number; total_spent_kurus: number; total_count: number }[] };
      admin_list_staff: { Args: Record<PropertyKey, never>; Returns: { user_id: string; email: string; roles: string }[] };
      admin_mark_delivered: { Args: { p_order_id: string }; Returns: undefined };
      admin_set_staff_role: { Args: { p_email: string; p_role: Database['public']['Enums']['staff_role']; p_granted: boolean }; Returns: undefined };
      admin_ship_order: { Args: { p_order_id: string; p_carrier: string; p_tracking_no: string }; Returns: undefined };
      admin_update_return: { Args: { p_return_id: string; p_action: string; p_note?: string; p_refund_kurus?: number }; Returns: undefined };
      advance_demo_order: { Args: { p_order_id: string; p_access_token?: string }; Returns: undefined };
      category_lineage: { Args: { cat_id: string }; Returns: string[] };
      compute_totals: { Args: { p_subtotal: number; p_coupon_type: Database['public']['Enums']['coupon_type']; p_coupon_value: number }; Returns: { subtotal: number; discount: number; shipping: number; grand_total: number }[] };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      get_order_detail: { Args: { p_order_id: string; p_access_token?: string }; Returns: Json };
      get_order_summary: { Args: { p_order_id: string; p_access_token?: string }; Returns: Json };
      has_staff_role: { Args: { roles: Database['public']['Enums']['staff_role'][] }; Returns: boolean };
      lookup_guest_order: { Args: { p_order_no: string; p_email: string }; Returns: Json };
      my_staff_roles: { Args: Record<PropertyKey, never>; Returns: Database['public']['Enums']['staff_role'][] };
      place_order: { Args: { p_items: Json; p_address: Json; p_idempotency_key: string; p_expected_total: number; p_accept_terms: boolean; p_guest_email?: string; p_coupon?: string; p_installments?: number; p_is_gift?: boolean; p_gift_note?: string }; Returns: Json };
      quote_cart: { Args: { p_items: Json; p_coupon?: string; p_email?: string }; Returns: Json };
      request_return: { Args: { p_order_id: string; p_items: Json; p_reason: Database['public']['Enums']['return_reason']; p_access_token?: string; p_note?: string; p_photo_urls?: string[] }; Returns: Json };
      require_staff: { Args: { roles: Database['public']['Enums']['staff_role'][] }; Returns: undefined };
      search_products: {
        Args: { q: string };
        Returns: Database['public']['Views']['product_cards']['Row'][];
        SetofOptions: { from: '*'; to: 'product_cards'; isOneToOne: false; isSetofReturn: true };
      };
      search_suggestions: { Args: { q: string }; Returns: Json };
      set_consent: { Args: { p_consent: Database['public']['Enums']['consent_type']; p_granted: boolean }; Returns: undefined };
      simulate_payment: { Args: { p_order_id: string; p_card_number: string; p_access_token?: string; p_installments?: number }; Returns: Json };
      submit_review: { Args: { p_product_slug: string; p_rating: number; p_body: string; p_fit: Database['public']['Enums']['fit_feedback']; p_title?: string; p_size?: Database['public']['Enums']['size_code']; p_child_height_cm?: number; p_child_weight_kg?: number }; Returns: string };
      tr_normalize: { Args: { input: string }; Returns: string };
    };
    Enums: {
      banner_link_type: 'product' | 'category' | 'collection' | 'url' | 'none';
      certificate_kind: 'dye_test' | 'formaldehyde_test' | 'azo_dye_test' | 'conformity';
      closure_type: 'snap' | 'zipper' | 'button' | 'back_closure' | 'none';
      consent_type: 'kvkk' | 'marketing' | 'personalized_ads' | 'child_data';
      coupon_type: 'percent' | 'fixed' | 'free_shipping';
      fit_feedback: 'small' | 'true_to_size' | 'large';
      fit_type: 'slim' | 'regular' | 'relaxed';
      order_status: 'awaiting_payment' | 'preparing' | 'shipped' | 'delivered' | 'return_in_progress' | 'returned' | 'cancelled';
      payment_method: 'card' | 'apple_pay' | 'google_pay' | 'bank_transfer' | 'cash_on_delivery';
      payment_status: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
      product_gender: 'girl' | 'boy' | 'unisex';
      return_reason: 'size_mismatch' | 'not_liked' | 'damaged' | 'wrong_item';
      return_status: 'requested' | 'approved' | 'rejected' | 'in_transit' | 'received' | 'refunded';
      review_status: 'pending' | 'approved' | 'rejected';
      shipment_status: 'preparing' | 'shipped' | 'out_for_delivery' | 'delivered' | 'returned';
      size_code: '0-3m' | '3-6m' | '6-9m' | '9-12m' | '12-18m' | '18-24m' | '2-3y';
      staff_role: 'admin' | 'editor' | 'warehouse' | 'support';
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database['public'];
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
export type Views<T extends keyof PublicSchema['Views']> = PublicSchema['Views'][T]['Row'];
