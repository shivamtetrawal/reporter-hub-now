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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ad_clicks: {
        Row: {
          ad_id: string
          created_at: string
          id: string
          user_id: string | null
        }
        Insert: {
          ad_id: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Update: {
          ad_id?: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_clicks_ad_id_fkey"
            columns: ["ad_id"]
            isOneToOne: false
            referencedRelation: "ads"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_impressions: {
        Row: {
          ad_id: string
          created_at: string
          id: string
          user_id: string | null
        }
        Insert: {
          ad_id: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Update: {
          ad_id?: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_impressions_ad_id_fkey"
            columns: ["ad_id"]
            isOneToOne: false
            referencedRelation: "ads"
            referencedColumns: ["id"]
          },
        ]
      }
      ads: {
        Row: {
          active: boolean | null
          ad_format: string | null
          audience_type: string | null
          clicks: number | null
          created_at: string
          created_by: string | null
          cta_label: string | null
          description: string | null
          end_date: string | null
          id: string
          image_url: string
          impressions: number | null
          is_free_users_only: boolean | null
          placement: string[] | null
          start_date: string | null
          target_url: string
          title: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          active?: boolean | null
          ad_format?: string | null
          audience_type?: string | null
          clicks?: number | null
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          image_url: string
          impressions?: number | null
          is_free_users_only?: boolean | null
          placement?: string[] | null
          start_date?: string | null
          target_url: string
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          active?: boolean | null
          ad_format?: string | null
          audience_type?: string | null
          clicks?: number | null
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          image_url?: string
          impressions?: number | null
          is_free_users_only?: boolean | null
          placement?: string[] | null
          start_date?: string | null
          target_url?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action_type: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_type: string
        }
        Insert: {
          action_type: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type: string
        }
        Update: {
          action_type?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      channel_post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "channel_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_posts: {
        Row: {
          approved_by: string | null
          category: string | null
          channel_id: string
          content: string | null
          created_at: string
          description: string | null
          id: string
          image_urls: string[] | null
          likes: number | null
          post_type: string
          status: Database["public"]["Enums"]["approval_status"] | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string | null
          views: number | null
        }
        Insert: {
          approved_by?: string | null
          category?: string | null
          channel_id: string
          content?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_urls?: string[] | null
          likes?: number | null
          post_type?: string
          status?: Database["public"]["Enums"]["approval_status"] | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
          views?: number | null
        }
        Update: {
          approved_by?: string | null
          category?: string | null
          channel_id?: string
          content?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_urls?: string[] | null
          likes?: number | null
          post_type?: string
          status?: Database["public"]["Enums"]["approval_status"] | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "channel_posts_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_posts_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_subscriptions: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          subscriber_id: string
        }
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          subscriber_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          subscriber_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_subscriptions_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_subscriptions_subscriber_id_fkey"
            columns: ["subscriber_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          news_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          news_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          news_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news: {
        Row: {
          ad_paid: boolean | null
          approved_by: string | null
          bureau_approved: boolean | null
          caption: string
          category: Database["public"]["Enums"]["news_category"]
          city: string | null
          created_at: string
          id: string
          is_featured: boolean | null
          likes: number | null
          pin_order: number | null
          reporter_id: string
          scheduled_at: string | null
          state: string | null
          status: Database["public"]["Enums"]["approval_status"] | null
          tags: string[] | null
          thumbnail_url: string | null
          updated_at: string
          video_url: string
          views: number | null
          with_ad: boolean | null
        }
        Insert: {
          ad_paid?: boolean | null
          approved_by?: string | null
          bureau_approved?: boolean | null
          caption: string
          category: Database["public"]["Enums"]["news_category"]
          city?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean | null
          likes?: number | null
          pin_order?: number | null
          reporter_id: string
          scheduled_at?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["approval_status"] | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string
          video_url: string
          views?: number | null
          with_ad?: boolean | null
        }
        Update: {
          ad_paid?: boolean | null
          approved_by?: string | null
          bureau_approved?: boolean | null
          caption?: string
          category?: Database["public"]["Enums"]["news_category"]
          city?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean | null
          likes?: number | null
          pin_order?: number | null
          reporter_id?: string
          scheduled_at?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["approval_status"] | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string
          video_url?: string
          views?: number | null
          with_ad?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "news_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_likes: {
        Row: {
          created_at: string
          id: string
          news_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          news_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          news_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_likes_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          message: string | null
          read: boolean | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          message?: string | null
          read?: boolean | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          message?: string | null
          read?: boolean | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string | null
          id: string
          metadata: Json | null
          payment_type: Database["public"]["Enums"]["payment_type"]
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          razorpay_subscription_id: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string | null
          id?: string
          metadata?: Json | null
          payment_type: Database["public"]["Enums"]["payment_type"]
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_subscription_id?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string | null
          id?: string
          metadata?: Json | null
          payment_type?: Database["public"]["Enums"]["payment_type"]
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_subscription_id?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          content: string
          content_id: string
          content_type: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          content: string
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          content?: string
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          aadhar_back_url: string | null
          aadhar_front_url: string | null
          aadhar_number: string | null
          ad_videos_month: number | null
          ad_videos_reset_at: string | null
          approval_status: Database["public"]["Enums"]["approval_status"] | null
          avatar_url: string | null
          ban_reason: string | null
          banned_until: string | null
          banner_url: string | null
          category: Database["public"]["Enums"]["news_category"] | null
          created_at: string
          date_of_birth: string | null
          district: string | null
          email: string | null
          employment_id: string | null
          full_name: string
          id: string
          is_banned: boolean | null
          monthly_sub_active: boolean | null
          pending_payout: number | null
          phone: string | null
          qualification: string | null
          referral_code: string | null
          referred_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          state: string | null
          subscription_expires_at: string | null
          subscription_type: string | null
          total_earnings: number | null
          updated_at: string
          username: string
          yearly_fee_paid: boolean | null
        }
        Insert: {
          aadhar_back_url?: string | null
          aadhar_front_url?: string | null
          aadhar_number?: string | null
          ad_videos_month?: number | null
          ad_videos_reset_at?: string | null
          approval_status?:
            | Database["public"]["Enums"]["approval_status"]
            | null
          avatar_url?: string | null
          ban_reason?: string | null
          banned_until?: string | null
          banner_url?: string | null
          category?: Database["public"]["Enums"]["news_category"] | null
          created_at?: string
          date_of_birth?: string | null
          district?: string | null
          email?: string | null
          employment_id?: string | null
          full_name: string
          id: string
          is_banned?: boolean | null
          monthly_sub_active?: boolean | null
          pending_payout?: number | null
          phone?: string | null
          qualification?: string | null
          referral_code?: string | null
          referred_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          state?: string | null
          subscription_expires_at?: string | null
          subscription_type?: string | null
          total_earnings?: number | null
          updated_at?: string
          username: string
          yearly_fee_paid?: boolean | null
        }
        Update: {
          aadhar_back_url?: string | null
          aadhar_front_url?: string | null
          aadhar_number?: string | null
          ad_videos_month?: number | null
          ad_videos_reset_at?: string | null
          approval_status?:
            | Database["public"]["Enums"]["approval_status"]
            | null
          avatar_url?: string | null
          ban_reason?: string | null
          banned_until?: string | null
          banner_url?: string | null
          category?: Database["public"]["Enums"]["news_category"] | null
          created_at?: string
          date_of_birth?: string | null
          district?: string | null
          email?: string | null
          employment_id?: string | null
          full_name?: string
          id?: string
          is_banned?: boolean | null
          monthly_sub_active?: boolean | null
          pending_payout?: number | null
          phone?: string | null
          qualification?: string | null
          referral_code?: string | null
          referred_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          state?: string | null
          subscription_expires_at?: string | null
          subscription_type?: string | null
          total_earnings?: number | null
          updated_at?: string
          username?: string
          yearly_fee_paid?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reel_likes: {
        Row: {
          created_at: string
          id: string
          reel_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          reel_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reel_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reel_likes_reel_id_fkey"
            columns: ["reel_id"]
            isOneToOne: false
            referencedRelation: "reels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reel_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reels: {
        Row: {
          created_at: string
          description: string | null
          id: string
          likes: number | null
          status: Database["public"]["Enums"]["approval_status"] | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string | null
          updated_at: string
          user_id: string
          video_url: string
          views: number | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          likes?: number | null
          status?: Database["public"]["Enums"]["approval_status"] | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
          video_url: string
          views?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          likes?: number | null
          status?: Database["public"]["Enums"]["approval_status"] | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
          video_url?: string
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "reels_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_tracking: {
        Row: {
          bureau_commission: number
          bureau_id: string | null
          created_at: string
          id: string
          paid_at: string | null
          referral_type: string
          referred_user_id: string
          referrer_commission: number
          referrer_id: string
          referrer_role: string
          state_bureau_commission: number
          state_bureau_id: string | null
          status: string
        }
        Insert: {
          bureau_commission?: number
          bureau_id?: string | null
          created_at?: string
          id?: string
          paid_at?: string | null
          referral_type: string
          referred_user_id: string
          referrer_commission?: number
          referrer_id: string
          referrer_role: string
          state_bureau_commission?: number
          state_bureau_id?: string | null
          status?: string
        }
        Update: {
          bureau_commission?: number
          bureau_id?: string | null
          created_at?: string
          id?: string
          paid_at?: string | null
          referral_type?: string
          referred_user_id?: string
          referrer_commission?: number
          referrer_id?: string
          referrer_role?: string
          state_bureau_commission?: number
          state_bureau_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_tracking_bureau_id_fkey"
            columns: ["bureau_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_tracking_referred_user_id_fkey"
            columns: ["referred_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_tracking_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_tracking_state_bureau_id_fkey"
            columns: ["state_bureau_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_items: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          content_id: string
          content_type?: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean | null
          sender_id: string | null
          sender_role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean | null
          sender_id?: string | null
          sender_role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean | null
          sender_id?: string | null
          sender_role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_activity: {
        Row: {
          created_at: string
          duration_seconds: number | null
          id: string
          session_end: string | null
          session_start: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          id?: string
          session_end?: string | null
          session_start?: string
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          id?: string
          session_end?: string | null
          session_start?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_activity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      watch_history: {
        Row: {
          content_id: string
          content_type: string
          id: string
          user_id: string
          watch_duration: number | null
          watched_at: string
        }
        Insert: {
          content_id: string
          content_type?: string
          id?: string
          user_id: string
          watch_duration?: number | null
          watched_at?: string
        }
        Update: {
          content_id?: string
          content_type?: string
          id?: string
          user_id?: string
          watch_duration?: number | null
          watched_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_employment_id: { Args: never; Returns: string }
      generate_referral_code: { Args: never; Returns: string }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_channel_post_views: {
        Args: { post_id: string }
        Returns: undefined
      }
      increment_payout: {
        Args: { payout_amount: number; target_id: string }
        Returns: undefined
      }
      increment_reel_views: { Args: { reel_id: string }; Returns: undefined }
      increment_views: { Args: { news_id: string }; Returns: undefined }
      is_bureau_for_district: {
        Args: { _district: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "free"
        | "paid"
        | "reporter"
        | "bureau"
        | "admin"
        | "state_bureau"
        | "channel"
      approval_status: "pending" | "approved" | "rejected"
      news_category:
        | "crime"
        | "sports"
        | "national"
        | "international"
        | "entertainment"
        | "politics"
        | "technology"
        | "business"
        | "health"
        | "education"
        | "environment"
        | "local"
        | "food"
        | "shops"
        | "political"
        | "adhyatm"
        | "riktiyan"
        | "tour_and_travels"
        | "online_services"
        | "motivation"
        | "bhakti"
        | "yatra"
        | "dharm"
        | "lok_sanskriti"
        | "art"
        | "comedy"
        | "science"
        | "social"
        | "administration"
      payment_type:
        | "subscription_paid"
        | "subscription_reporter"
        | "ad_boost"
        | "referral_payout"
        | "likes_payout"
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
  public: {
    Enums: {
      app_role: [
        "free",
        "paid",
        "reporter",
        "bureau",
        "admin",
        "state_bureau",
        "channel",
      ],
      approval_status: ["pending", "approved", "rejected"],
      news_category: [
        "crime",
        "sports",
        "national",
        "international",
        "entertainment",
        "politics",
        "technology",
        "business",
        "health",
        "education",
        "environment",
        "local",
        "food",
        "shops",
        "political",
        "adhyatm",
        "riktiyan",
        "tour_and_travels",
        "online_services",
        "motivation",
        "bhakti",
        "yatra",
        "dharm",
        "lok_sanskriti",
        "art",
        "comedy",
        "science",
        "social",
        "administration",
      ],
      payment_type: [
        "subscription_paid",
        "subscription_reporter",
        "ad_boost",
        "referral_payout",
        "likes_payout",
      ],
    },
  },
} as const
