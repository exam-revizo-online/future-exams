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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          earned_at: string
          id: string
          key: string
          meta: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          earned_at?: string
          id?: string
          key: string
          meta?: NonNullable<Json>
          user_id: string
        }
        Update: {
          earned_at?: string
          id?: string
          key?: string
          meta?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          meta: NonNullable<Json>
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      announcements: {
        Row: {
          author_id: string
          body: string
          created_at: string
          featured: boolean
          id: string
          published: boolean
          published_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          featured?: boolean
          id?: string
          published?: boolean
          published_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          featured?: boolean
          id?: string
          published?: boolean
          published_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      banned_usernames: {
        Row: {
          username: string
        }
        ComputedFields: never
        Insert: {
          username: string
        }
        Update: {
          username?: string
        }
        Relationships: []
      }
      blocked_identities: {
        Row: {
          created_at: string
          email_hash: string | null
          id: string
          reason: string
          username_lower: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_hash?: string | null
          id?: string
          reason?: string
          username_lower?: string | null
        }
        Update: {
          created_at?: string
          email_hash?: string | null
          id?: string
          reason?: string
          username_lower?: string | null
        }
        Relationships: []
      }
      bundle_configurations: {
        Row: {
          bundle_id: string | null
          completed: boolean
          config: NonNullable<Json>
          created_at: string
          guest_id: string | null
          id: string
          purchase_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          bundle_id?: string | null
          completed?: boolean
          config?: NonNullable<Json>
          created_at?: string
          guest_id?: string | null
          id?: string
          purchase_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          bundle_id?: string | null
          completed?: boolean
          config?: NonNullable<Json>
          created_at?: string
          guest_id?: string | null
          id?: string
          purchase_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bundle_configurations_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_configurations_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_items: {
        Row: {
          bundle_id: string
          coming_soon: boolean
          created_at: string
          exam_board: string | null
          id: string
          kind: string
          notes: string | null
          paper_label: string | null
          product_key: string | null
          slug: string
          sort_order: number
          subject: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          bundle_id: string
          coming_soon?: boolean
          created_at?: string
          exam_board?: string | null
          id?: string
          kind: string
          notes?: string | null
          paper_label?: string | null
          product_key?: string | null
          slug: string
          sort_order?: number
          subject?: string | null
          title: string
        }
        Update: {
          bundle_id?: string
          coming_soon?: boolean
          created_at?: string
          exam_board?: string | null
          id?: string
          kind?: string
          notes?: string | null
          paper_label?: string | null
          product_key?: string | null
          slug?: string
          sort_order?: number
          subject?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
        ]
      }
      bundles: {
        Row: {
          badge: string | null
          coming_soon: boolean
          cover_url: string | null
          created_at: string
          id: string
          included_items: NonNullable<Json>
          list_price_pence: number | null
          long_description: string
          price_pence: number
          sale_ends_at: string | null
          short_description: string
          slug: string
          sort_order: number
          stripe_price_id: string
          title: string
          visible: boolean
          who_for: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          coming_soon?: boolean
          cover_url?: string | null
          created_at?: string
          id?: string
          included_items?: NonNullable<Json>
          list_price_pence?: number | null
          long_description: string
          price_pence: number
          sale_ends_at?: string | null
          short_description: string
          slug: string
          sort_order?: number
          stripe_price_id: string
          title: string
          visible?: boolean
          who_for: string
        }
        Update: {
          badge?: string | null
          coming_soon?: boolean
          cover_url?: string | null
          created_at?: string
          id?: string
          included_items?: NonNullable<Json>
          list_price_pence?: number | null
          long_description?: string
          price_pence?: number
          sale_ends_at?: string | null
          short_description?: string
          slug?: string
          sort_order?: number
          stripe_price_id?: string
          title?: string
          visible?: boolean
          who_for?: string
        }
        Relationships: []
      }
      chat_bans: {
        Row: {
          banned_until: string | null
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_until?: string | null
          created_at?: string
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          banned_until?: string | null
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_groups: {
        Row: {
          created_at: string
          exam_board: string
          id: string
          name: string
          qualification: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_board: string
          id?: string
          name: string
          qualification: string
          subject: string
        }
        Update: {
          created_at?: string
          exam_board?: string
          id?: string
          name?: string
          qualification?: string
          subject?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          flagged: boolean
          flagged_reason: string | null
          group_id: string
          id: string
          image_path: string | null
          user_id: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          flagged?: boolean
          flagged_reason?: string | null
          group_id: string
          id?: string
          image_path?: string | null
          user_id: string
          visible?: boolean
        }
        Update: {
          content?: string
          created_at?: string
          flagged?: boolean
          flagged_reason?: string | null
          group_id?: string
          id?: string
          image_path?: string | null
          user_id?: string
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_warnings: {
        Row: {
          created_at: string
          group_id: string | null
          id: string
          level: string
          message_id: string | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id?: string | null
          id?: string
          level: string
          message_id?: string | null
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string | null
          id?: string
          level?: string
          message_id?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_warnings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_warnings_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      educudo_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      educudo_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "educudo_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "educudo_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_preferences: {
        Row: {
          app_emails_enabled: boolean
          bundle_promos: boolean
          created_at: string
          daily_revision_reminders: boolean
          exam_reminders: boolean
          last_bundle_promo_sent_at: string | null
          last_bundle_variant: number
          last_daily_sent_at: string | null
          last_daily_variant: number
          last_exam_reminder_sent_at: string | null
          last_predicted_promo_sent_at: string | null
          last_predicted_variant: number
          last_release_alert_at: string | null
          last_release_key: string | null
          last_seasonal_key: string | null
          last_seasonal_sent_at: string | null
          last_seasonal_variant: number
          last_streak_sent_at: string | null
          last_streak_variant: number
          marketing_opt_in: boolean
          permanent_deletion_email_sent_at: string | null
          predicted_paper_promos: boolean
          priority_release_alerts: boolean
          seasonal_campaign_emails: boolean
          streak_reminders: boolean
          updated_at: string
          user_id: string
          welcome_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          app_emails_enabled?: boolean
          bundle_promos?: boolean
          created_at?: string
          daily_revision_reminders?: boolean
          exam_reminders?: boolean
          last_bundle_promo_sent_at?: string | null
          last_bundle_variant?: number
          last_daily_sent_at?: string | null
          last_daily_variant?: number
          last_exam_reminder_sent_at?: string | null
          last_predicted_promo_sent_at?: string | null
          last_predicted_variant?: number
          last_release_alert_at?: string | null
          last_release_key?: string | null
          last_seasonal_key?: string | null
          last_seasonal_sent_at?: string | null
          last_seasonal_variant?: number
          last_streak_sent_at?: string | null
          last_streak_variant?: number
          marketing_opt_in?: boolean
          permanent_deletion_email_sent_at?: string | null
          predicted_paper_promos?: boolean
          priority_release_alerts?: boolean
          seasonal_campaign_emails?: boolean
          streak_reminders?: boolean
          updated_at?: string
          user_id: string
          welcome_sent_at?: string | null
        }
        Update: {
          app_emails_enabled?: boolean
          bundle_promos?: boolean
          created_at?: string
          daily_revision_reminders?: boolean
          exam_reminders?: boolean
          last_bundle_promo_sent_at?: string | null
          last_bundle_variant?: number
          last_daily_sent_at?: string | null
          last_daily_variant?: number
          last_exam_reminder_sent_at?: string | null
          last_predicted_promo_sent_at?: string | null
          last_predicted_variant?: number
          last_release_alert_at?: string | null
          last_release_key?: string | null
          last_seasonal_key?: string | null
          last_seasonal_sent_at?: string | null
          last_seasonal_variant?: number
          last_streak_sent_at?: string | null
          last_streak_variant?: number
          marketing_opt_in?: boolean
          permanent_deletion_email_sent_at?: string | null
          predicted_paper_promos?: boolean
          priority_release_alerts?: boolean
          seasonal_campaign_emails?: boolean
          streak_reminders?: boolean
          updated_at?: string
          user_id?: string
          welcome_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      entitlement_variants: {
        Row: {
          board_style: string
          created_at: string
          guest_id: string | null
          id: string
          paper_id: string
          paper_label: string
          product_key: string
          purchase_id: string | null
          selected_at: string
          source: string
          subject: string
          tier: string | null
          updated_at: string
          user_id: string | null
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          board_style: string
          created_at?: string
          guest_id?: string | null
          id?: string
          paper_id: string
          paper_label: string
          product_key: string
          purchase_id?: string | null
          selected_at?: string
          source?: string
          subject: string
          tier?: string | null
          updated_at?: string
          user_id?: string | null
          variant_id: string
        }
        Update: {
          board_style?: string
          created_at?: string
          guest_id?: string | null
          id?: string
          paper_id?: string
          paper_label?: string
          product_key?: string
          purchase_id?: string | null
          selected_at?: string
          source?: string
          subject?: string
          tier?: string | null
          updated_at?: string
          user_id?: string | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entitlement_variants_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_boards: {
        Row: {
          created_at: string
          id: string
          name: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          website?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          website?: string | null
        }
        Relationships: []
      }
      exam_timetables: {
        Row: {
          archived: boolean
          created_at: string
          duration_mins: number
          exam_board: string
          exam_date: string
          id: string
          last_updated: string
          paper_code: string
          paper_name: string
          qualification: string
          source_url: string | null
          status: Database["public"]["Enums"]["exam_status"]
          subject: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          duration_mins?: number
          exam_board: string
          exam_date: string
          id?: string
          last_updated?: string
          paper_code: string
          paper_name: string
          qualification: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["exam_status"]
          subject: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          duration_mins?: number
          exam_board?: string
          exam_date?: string
          id?: string
          last_updated?: string
          paper_code?: string
          paper_name?: string
          qualification?: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["exam_status"]
          subject?: string
        }
        Relationships: []
      }
      mistakes: {
        Row: {
          concept: string
          created_at: string
          id: string
          last_missed_at: string
          last_reviewed_at: string | null
          misses: number
          resolved_at: string | null
          review_count: number
          subject: string
          topic: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          concept: string
          created_at?: string
          id?: string
          last_missed_at?: string
          last_reviewed_at?: string | null
          misses?: number
          resolved_at?: string | null
          review_count?: number
          subject: string
          topic: string
          updated_at?: string
          user_id: string
        }
        Update: {
          concept?: string
          created_at?: string
          id?: string
          last_missed_at?: string
          last_reviewed_at?: string | null
          misses?: number
          resolved_at?: string | null
          review_count?: number
          subject?: string
          topic?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      paper_jobs: {
        Row: {
          attempts: number
          claimed_at: string | null
          created_at: string
          draft: NonNullable<Json>
          error: string | null
          id: string
          library_key: string
          pdf_path: string | null
          spec: NonNullable<Json>
          stage: number
          status: string
          total_stages: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          draft?: NonNullable<Json>
          error?: string | null
          id?: string
          library_key: string
          pdf_path?: string | null
          spec?: NonNullable<Json>
          stage?: number
          status?: string
          total_stages?: number
          updated_at?: string
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          draft?: NonNullable<Json>
          error?: string | null
          id?: string
          library_key?: string
          pdf_path?: string | null
          spec?: NonNullable<Json>
          stage?: number
          status?: string
          total_stages?: number
          updated_at?: string
        }
        Relationships: []
      }
      paper_releases: {
        Row: {
          created_at: string
          exam_board: string | null
          id: string
          notes: string | null
          priority_release_at: string
          product_key: string
          public_release_at: string
          qualification: string | null
          subject: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_board?: string | null
          id?: string
          notes?: string | null
          priority_release_at?: string
          product_key: string
          public_release_at?: string
          qualification?: string | null
          subject?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          exam_board?: string | null
          id?: string
          notes?: string | null
          priority_release_at?: string
          product_key?: string
          public_release_at?: string
          qualification?: string | null
          subject?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      paper_variants: {
        Row: {
          academic_year: string
          active: boolean
          board_style: string
          coming_soon: boolean
          created_at: string
          id: string
          library_key: string
          paper_id: string
          paper_label: string
          product_key: string
          subject: string
          tier: string | null
          time_allowed: string
          total_marks: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          active?: boolean
          board_style: string
          coming_soon?: boolean
          created_at?: string
          id?: string
          library_key: string
          paper_id: string
          paper_label: string
          product_key: string
          subject: string
          tier?: string | null
          time_allowed?: string
          total_marks?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          academic_year?: string
          active?: boolean
          board_style?: string
          coming_soon?: boolean
          created_at?: string
          id?: string
          library_key?: string
          paper_id?: string
          paper_label?: string
          product_key?: string
          subject?: string
          tier?: string | null
          time_allowed?: string
          total_marks?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: []
      }
      pass_subject_selections: {
        Row: {
          created_at: string
          id: string
          plan_key: string
          product_key: string
          selected_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          plan_key: string
          product_key: string
          selected_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          plan_key?: string
          product_key?: string
          selected_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pass_waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
          notified_at: string | null
          plan_key: string
          source: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          notified_at?: string | null
          plan_key?: string
          source?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          notified_at?: string | null
          plan_key?: string
          source?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      past_papers: {
        Row: {
          created_at: string
          exam_board: string
          examiner_report_url: string | null
          file_url: string | null
          id: string
          mark_scheme_url: string | null
          paper_name: string
          paper_number: string | null
          paper_type: string | null
          qualification: string
          source_url: string | null
          subject: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_board: string
          examiner_report_url?: string | null
          file_url?: string | null
          id?: string
          mark_scheme_url?: string | null
          paper_name: string
          paper_number?: string | null
          paper_type?: string | null
          qualification: string
          source_url?: string | null
          subject: string
          year: number
        }
        Update: {
          created_at?: string
          exam_board?: string
          examiner_report_url?: string | null
          file_url?: string | null
          id?: string
          mark_scheme_url?: string | null
          paper_name?: string
          paper_number?: string | null
          paper_type?: string | null
          qualification?: string
          source_url?: string | null
          subject?: string
          year?: number
        }
        Relationships: []
      }
      predicted_papers: {
        Row: {
          created_at: string
          exam_board: string
          id: string
          price_pence: number
          provider: string
          qualification: string
          stripe_price_id: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_board: string
          id?: string
          price_pence: number
          provider: string
          qualification: string
          stripe_price_id?: string | null
          subject: string
        }
        Update: {
          created_at?: string
          exam_board?: string
          id?: string
          price_pence?: number
          provider?: string
          qualification?: string
          stripe_price_id?: string | null
          subject?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_status: string
          bio: string | null
          created_at: string
          current_streak: number
          deletion_reason: string | null
          deletion_reason_details: string | null
          deletion_requested_at: string | null
          deletion_scheduled_at: string | null
          display_name: string | null
          exam_board: string | null
          exam_year: number | null
          id: string
          last_activity_date: string | null
          longest_streak: number
          onboarding: NonNullable<Json>
          onboarding_completed_at: string | null
          priority_access: boolean
          priority_access_granted_at: string | null
          qualification: string | null
          reactivated_at: string | null
          reminders_opt_in: boolean
          subjects: string[]
          target_grades: NonNullable<Json>
          theme_preference: string
          updated_at: string
          username: string | null
          year_group: string | null
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          bio?: string | null
          created_at?: string
          current_streak?: number
          deletion_reason?: string | null
          deletion_reason_details?: string | null
          deletion_requested_at?: string | null
          deletion_scheduled_at?: string | null
          display_name?: string | null
          exam_board?: string | null
          exam_year?: number | null
          id: string
          last_activity_date?: string | null
          longest_streak?: number
          onboarding?: NonNullable<Json>
          onboarding_completed_at?: string | null
          priority_access?: boolean
          priority_access_granted_at?: string | null
          qualification?: string | null
          reactivated_at?: string | null
          reminders_opt_in?: boolean
          subjects?: string[]
          target_grades?: NonNullable<Json>
          theme_preference?: string
          updated_at?: string
          username?: string | null
          year_group?: string | null
        }
        Update: {
          account_status?: string
          bio?: string | null
          created_at?: string
          current_streak?: number
          deletion_reason?: string | null
          deletion_reason_details?: string | null
          deletion_requested_at?: string | null
          deletion_scheduled_at?: string | null
          display_name?: string | null
          exam_board?: string | null
          exam_year?: number | null
          id?: string
          last_activity_date?: string | null
          longest_streak?: number
          onboarding?: NonNullable<Json>
          onboarding_completed_at?: string | null
          priority_access?: boolean
          priority_access_granted_at?: string | null
          qualification?: string | null
          reactivated_at?: string | null
          reminders_opt_in?: boolean
          subjects?: string[]
          target_grades?: NonNullable<Json>
          theme_preference?: string
          updated_at?: string
          username?: string | null
          year_group?: string | null
        }
        Relationships: []
      }
      promo_campaigns: {
        Row: {
          archived: boolean
          body: string
          created_at: string
          cta_href: string
          cta_label: string
          ends_at: string
          id: string
          key: string
          kind: string
          sort_order: number
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          body: string
          created_at?: string
          cta_href?: string
          cta_label?: string
          ends_at: string
          id?: string
          key: string
          kind: string
          sort_order?: number
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          body?: string
          created_at?: string
          cta_href?: string
          cta_label?: string
          ends_at?: string
          id?: string
          key?: string
          kind?: string
          sort_order?: number
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          access_granted_at: string | null
          amount_pence: number
          bundle_id: string | null
          confirmation_email_sent: boolean
          created_at: string
          download_token: string | null
          guest_email: string | null
          guest_id: string | null
          id: string
          notes: string | null
          paper_label: string | null
          pdf_path: string | null
          predicted_paper_id: string | null
          refund_checked_at: string | null
          refund_reason: string | null
          refund_status: string
          refunded_at: string | null
          status: string
          stripe_payment_intent_id: string | null
          stripe_refund_id: string | null
          stripe_session_id: string | null
          unlock_error: string | null
          unlock_status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_granted_at?: string | null
          amount_pence: number
          bundle_id?: string | null
          confirmation_email_sent?: boolean
          created_at?: string
          download_token?: string | null
          guest_email?: string | null
          guest_id?: string | null
          id?: string
          notes?: string | null
          paper_label?: string | null
          pdf_path?: string | null
          predicted_paper_id?: string | null
          refund_checked_at?: string | null
          refund_reason?: string | null
          refund_status?: string
          refunded_at?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_refund_id?: string | null
          stripe_session_id?: string | null
          unlock_error?: string | null
          unlock_status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          access_granted_at?: string | null
          amount_pence?: number
          bundle_id?: string | null
          confirmation_email_sent?: boolean
          created_at?: string
          download_token?: string | null
          guest_email?: string | null
          guest_id?: string | null
          id?: string
          notes?: string | null
          paper_label?: string | null
          pdf_path?: string | null
          predicted_paper_id?: string | null
          refund_checked_at?: string | null
          refund_reason?: string | null
          refund_status?: string
          refunded_at?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_refund_id?: string | null
          stripe_session_id?: string | null
          unlock_error?: string | null
          unlock_status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchases_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_predicted_paper_id_fkey"
            columns: ["predicted_paper_id"]
            isOneToOne: false
            referencedRelation: "predicted_papers"
            referencedColumns: ["id"]
          },
        ]
      }
      qualifications: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      question_attempts: {
        Row: {
          chosen: string | null
          concept: string | null
          correct: boolean
          created_at: string
          id: string
          marks_awarded: number
          marks_total: number
          question_hash: string
          question_text: string
          session_id: string | null
          subject: string
          topic: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chosen?: string | null
          concept?: string | null
          correct?: boolean
          created_at?: string
          id?: string
          marks_awarded?: number
          marks_total?: number
          question_hash: string
          question_text: string
          session_id?: string | null
          subject: string
          topic: string
          user_id: string
        }
        Update: {
          chosen?: string | null
          concept?: string | null
          correct?: boolean
          created_at?: string
          id?: string
          marks_awarded?: number
          marks_total?: number
          question_hash?: string
          question_text?: string
          session_id?: string | null
          subject?: string
          topic?: string
          user_id?: string
        }
        Relationships: []
      }
      question_bank: {
        Row: {
          assessment_objective: string | null
          board_style: string
          command_word: string | null
          content_hash: string
          created_at: string
          diagram_required: boolean
          difficulty: number
          id: string
          marks: number
          paper_id: string
          product_key: string
          question_number: string
          question_type: string | null
          subject: string
          tier: string | null
          topic: string | null
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          assessment_objective?: string | null
          board_style: string
          command_word?: string | null
          content_hash: string
          created_at?: string
          diagram_required?: boolean
          difficulty?: number
          id?: string
          marks?: number
          paper_id: string
          product_key: string
          question_number: string
          question_type?: string | null
          subject: string
          tier?: string | null
          topic?: string | null
          variant_id: string
        }
        Update: {
          assessment_objective?: string | null
          board_style?: string
          command_word?: string | null
          content_hash?: string
          created_at?: string
          diagram_required?: boolean
          difficulty?: number
          id?: string
          marks?: number
          paper_id?: string
          product_key?: string
          question_number?: string
          question_type?: string | null
          subject?: string
          tier?: string | null
          topic?: string | null
          variant_id?: string
        }
        Relationships: []
      }
      saved_items: {
        Row: {
          created_at: string
          id: string
          item_key: string
          item_type: string
          label: string | null
          metadata: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_key: string
          item_type: string
          label?: string | null
          metadata?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_key?: string
          item_type?: string
          label?: string | null
          metadata?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      study_sessions: {
        Row: {
          confidence: number
          created_at: string
          did_past_paper: boolean
          did_questions: boolean
          id: string
          minutes: number
          past_paper_percent: number | null
          questions_correct: number
          questions_total: number
          remind_later: boolean
          subject: string
          topic: string
          used_flashcards: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number
          created_at?: string
          did_past_paper?: boolean
          did_questions?: boolean
          id?: string
          minutes?: number
          past_paper_percent?: number | null
          questions_correct?: number
          questions_total?: number
          remind_later?: boolean
          subject: string
          topic: string
          used_flashcards?: boolean
          user_id: string
        }
        Update: {
          confidence?: number
          created_at?: string
          did_past_paper?: boolean
          did_questions?: boolean
          id?: string
          minutes?: number
          past_paper_percent?: number | null
          questions_correct?: number
          questions_total?: number
          remind_later?: boolean
          subject?: string
          topic?: string
          used_flashcards?: boolean
          user_id?: string
        }
        Relationships: []
      }
      subjects: {
        Row: {
          category: string | null
          created_at: string
          id: string
          name: string
          qualification_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          name: string
          qualification_id?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          name?: string
          qualification_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subjects_qualification_id_fkey"
            columns: ["qualification_id"]
            isOneToOne: false
            referencedRelation: "qualifications"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          legacy_all_access: boolean
          plan_key: string
          price_id: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          legacy_all_access?: boolean
          plan_key?: string
          price_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          legacy_all_access?: boolean
          plan_key?: string
          price_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          closure_reason: string | null
          created_at: string
          email_sent: boolean
          feedback: string | null
          id: string
          last_response_at: string | null
          logged_in: boolean
          message: string
          page_url: string | null
          purchase_id: string | null
          quick_check_passed: boolean | null
          rating: number | null
          refund_status: string | null
          status: string
          stripe_refund_id: string | null
          ticket_id: string
          updated_at: string
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          closure_reason?: string | null
          created_at?: string
          email_sent?: boolean
          feedback?: string | null
          id?: string
          last_response_at?: string | null
          logged_in?: boolean
          message: string
          page_url?: string | null
          purchase_id?: string | null
          quick_check_passed?: boolean | null
          rating?: number | null
          refund_status?: string | null
          status?: string
          stripe_refund_id?: string | null
          ticket_id?: string
          updated_at?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          closure_reason?: string | null
          created_at?: string
          email_sent?: boolean
          feedback?: string | null
          id?: string
          last_response_at?: string | null
          logged_in?: boolean
          message?: string
          page_url?: string | null
          purchase_id?: string | null
          quick_check_passed?: boolean | null
          rating?: number | null
          refund_status?: string | null
          status?: string
          stripe_refund_id?: string | null
          ticket_id?: string
          updated_at?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      topic_catalogue: {
        Row: {
          created_at: string
          id: string
          qualification: string
          sort_order: number
          subject: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          qualification?: string
          sort_order?: number
          subject: string
          topic: string
        }
        Update: {
          created_at?: string
          id?: string
          qualification?: string
          sort_order?: number
          subject?: string
          topic?: string
        }
        Relationships: []
      }
      user_exams: {
        Row: {
          created_at: string
          exam_board: string | null
          exam_date: string
          id: string
          paper_name: string | null
          reminder_milestones: number[]
          subject: string
          train_for_exam: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_board?: string | null
          exam_date: string
          id?: string
          paper_name?: string | null
          reminder_milestones?: number[]
          subject: string
          train_for_exam?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          exam_board?: string | null
          exam_date?: string
          id?: string
          paper_name?: string | null
          reminder_milestones?: number[]
          subject?: string
          train_for_exam?: boolean
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      welcome_offers: {
        Row: {
          created_at: string
          discount_type: string | null
          eligible: boolean
          expires_at: string
          purchase_id: string | null
          redeemed_at: string | null
          reminder_sent_at: string | null
          started_at: string
          updated_at: string
          user_id: string
          welcome_email_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_type?: string | null
          eligible?: boolean
          expires_at: string
          purchase_id?: string | null
          redeemed_at?: string | null
          reminder_sent_at?: string | null
          started_at?: string
          updated_at?: string
          user_id: string
          welcome_email_sent_at?: string | null
        }
        Update: {
          created_at?: string
          discount_type?: string | null
          eligible?: boolean
          expires_at?: string
          purchase_id?: string | null
          redeemed_at?: string | null
          reminder_sent_at?: string | null
          started_at?: string
          updated_at?: string
          user_id?: string
          welcome_email_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "welcome_offers_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "welcome_offers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      auto_archive_past_exams: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      generate_support_ticket_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_admin_entitlement: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_chat_banned: { Args: { _user_id: string }; Returns: boolean }
      is_username_available: { Args: { _username: string }; Returns: boolean }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      user_matches_group: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "student" | "moderator" | "teacher" | "content_editor"
      exam_status: "live" | "awaiting" | "demo" | "admin"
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
    Enums: {
      app_role: ["admin", "student", "moderator", "teacher", "content_editor"],
      exam_status: ["live", "awaiting", "demo", "admin"],
    },
  },
} as const
