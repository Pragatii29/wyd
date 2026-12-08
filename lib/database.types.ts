// Generated from Supabase project pvgcvtrynwmcjzbytanv (public schema). Do not edit by hand.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      app_settings: {
        Row: { key: string; updated_at: string; value: Json }
        Insert: { key: string; updated_at?: string; value: Json }
        Update: { key?: string; updated_at?: string; value?: Json }
        Relationships: []
      }
      blocks: {
        Row: { blocked_id: string; blocker_id: string; created_at: string }
        Insert: { blocked_id: string; blocker_id: string; created_at?: string }
        Update: { blocked_id?: string; blocker_id?: string; created_at?: string }
        Relationships: [
          { foreignKeyName: "blocks_blocked_id_fkey"; columns: ["blocked_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "blocks_blocker_id_fkey"; columns: ["blocker_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      chat_members: {
        Row: { chat_id: string; user_id: string }
        Insert: { chat_id: string; user_id: string }
        Update: { chat_id?: string; user_id?: string }
        Relationships: [
          { foreignKeyName: "chat_members_chat_id_fkey"; columns: ["chat_id"]; isOneToOne: false; referencedRelation: "chats"; referencedColumns: ["id"] },
          { foreignKeyName: "chat_members_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      chats: {
        Row: { created_at: string; created_by: string; id: string; is_group: boolean; thread_id: string | null }
        Insert: { created_at?: string; created_by: string; id?: string; is_group?: boolean; thread_id?: string | null }
        Update: { created_at?: string; created_by?: string; id?: string; is_group?: boolean; thread_id?: string | null }
        Relationships: [
          { foreignKeyName: "chats_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "chats_thread_id_fkey"; columns: ["thread_id"]; isOneToOne: false; referencedRelation: "threads"; referencedColumns: ["id"] },
        ]
      }
      messages: {
        Row: { body: string; chat_id: string; created_at: string; id: string; sender_id: string }
        Insert: { body: string; chat_id: string; created_at?: string; id?: string; sender_id: string }
        Update: { body?: string; chat_id?: string; created_at?: string; id?: string; sender_id?: string }
        Relationships: [
          { foreignKeyName: "messages_chat_id_fkey"; columns: ["chat_id"]; isOneToOne: false; referencedRelation: "chats"; referencedColumns: ["id"] },
          { foreignKeyName: "messages_sender_id_fkey"; columns: ["sender_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      contact_messages: {
        Row: {
          category: string | null
          urgent: boolean | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
        }
        Insert: {
          category?: string | null
          urgent?: boolean | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
        }
        Update: {
          category?: string | null
          urgent?: boolean | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
        }
        Relationships: []
      }
      triage_runs: {
        Row: {
          cost_usd: number | null
          duration_ms: number | null
          id: string
          labelled: number
          labels: Json
          method: string
          model: string | null
          notes: string | null
          started_at: string
          tokens: number | null
          tools: string[]
          total: number
        }
        Insert: {
          cost_usd?: number | null
          duration_ms?: number | null
          id?: string
          labelled?: number
          labels?: Json
          method: string
          model?: string | null
          notes?: string | null
          started_at?: string
          tokens?: number | null
          tools?: string[]
          total?: number
        }
        Update: {
          cost_usd?: number | null
          duration_ms?: number | null
          id?: string
          labelled?: number
          labels?: Json
          method?: string
          model?: string | null
          notes?: string | null
          started_at?: string
          tokens?: number | null
          tools?: string[]
          total?: number
        }
        Relationships: []
      }
      notifications: {
        Row: { body: string; read: boolean; sent_at: string; thread_id: string; title: string; user_id: string }
        Insert: { body: string; read?: boolean; sent_at?: string; thread_id: string; title: string; user_id: string }
        Update: { body?: string; read?: boolean; sent_at?: string; thread_id?: string; title?: string; user_id?: string }
        Relationships: [
          { foreignKeyName: "notifications_thread_id_fkey"; columns: ["thread_id"]; isOneToOne: false; referencedRelation: "threads"; referencedColumns: ["id"] },
          { foreignKeyName: "notifications_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      profile_private: {
        Row: { id: string; phone: string; selfie_path: string | null; updated_at: string }
        Insert: { id: string; phone: string; selfie_path?: string | null; updated_at?: string }
        Update: { id?: string; phone?: string; selfie_path?: string | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "profile_private_id_fkey"; columns: ["id"]; isOneToOne: true; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      profiles: {
        Row: {
          area: string
          bio: string | null
          city: string
          created_at: string
          dob: string
          gender: Database["public"]["Enums"]["gender_t"]
          id: string
          interests: string[]
          lat: number | null
          lng: number | null
          name: string
          photo_check: Json | null
          photo_url: string
          rejection_reason: string | null
          social_url: string | null
          status: Database["public"]["Enums"]["profile_status_t"]
        }
        Insert: {
          area: string
          bio?: string | null
          city?: string
          created_at?: string
          dob: string
          gender: Database["public"]["Enums"]["gender_t"]
          id: string
          interests?: string[]
          lat?: number | null
          lng?: number | null
          name: string
          photo_check?: Json | null
          photo_url: string
          rejection_reason?: string | null
          social_url?: string | null
          status?: Database["public"]["Enums"]["profile_status_t"]
        }
        Update: {
          area?: string
          bio?: string | null
          city?: string
          created_at?: string
          dob?: string
          gender?: Database["public"]["Enums"]["gender_t"]
          id?: string
          interests?: string[]
          lat?: number | null
          lng?: number | null
          name?: string
          photo_check?: Json | null
          photo_url?: string
          rejection_reason?: string | null
          social_url?: string | null
          status?: Database["public"]["Enums"]["profile_status_t"]
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: { auth: string; created_at: string; endpoint: string; p256dh: string; user_id: string }
        Insert: { auth: string; created_at?: string; endpoint: string; p256dh: string; user_id: string }
        Update: { auth?: string; created_at?: string; endpoint?: string; p256dh?: string; user_id?: string }
        Relationships: [
          { foreignKeyName: "push_subscriptions_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      reports: {
        Row: { created_at: string; id: string; reason: string | null; reporter_id: string; target_id: string; target_type: string }
        Insert: { created_at?: string; id?: string; reason?: string | null; reporter_id: string; target_id: string; target_type: string }
        Update: { created_at?: string; id?: string; reason?: string | null; reporter_id?: string; target_id?: string; target_type?: string }
        Relationships: [
          { foreignKeyName: "reports_reporter_id_fkey"; columns: ["reporter_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      requests: {
        Row: { created_at: string; id: string; requester_id: string; status: Database["public"]["Enums"]["request_status_t"]; thread_id: string }
        Insert: { created_at?: string; id?: string; requester_id: string; status?: Database["public"]["Enums"]["request_status_t"]; thread_id: string }
        Update: { created_at?: string; id?: string; requester_id?: string; status?: Database["public"]["Enums"]["request_status_t"]; thread_id?: string }
        Relationships: [
          { foreignKeyName: "requests_requester_id_fkey"; columns: ["requester_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "requests_thread_id_fkey"; columns: ["thread_id"]; isOneToOne: false; referencedRelation: "threads"; referencedColumns: ["id"] },
        ]
      }
      threads: {
        Row: {
          area: string
          audience: Database["public"]["Enums"]["audience_t"]
          author_id: string
          body: string
          city: string
          created_at: string
          id: string
          lat: number | null
          lng: number | null
          moderation_reason: string | null
          status: Database["public"]["Enums"]["thread_status_t"]
          tags: string[]
        }
        Insert: {
          area: string
          audience?: Database["public"]["Enums"]["audience_t"]
          author_id: string
          body: string
          city: string
          created_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          moderation_reason?: string | null
          status: Database["public"]["Enums"]["thread_status_t"]
          tags?: string[]
        }
        Update: {
          area?: string
          audience?: Database["public"]["Enums"]["audience_t"]
          author_id?: string
          body?: string
          city?: string
          created_at?: string
          id?: string
          lat?: number | null
          lng?: number | null
          moderation_reason?: string | null
          status?: Database["public"]["Enums"]["thread_status_t"]
          tags?: string[]
        }
        Relationships: [
          { foreignKeyName: "threads_author_id_fkey"; columns: ["author_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      triage_list: {
        Args: { p_secret: string; p_only_untagged?: boolean }
        Returns: { id: string; message: string; category: string | null; urgent: boolean | null; created_at: string }[]
      }
      triage_log_run: {
        Args: {
          p_secret: string
          p_method: string
          p_duration_ms: number
          p_tokens: number | null
          p_cost_usd: number | null
          p_labelled: number
          p_total: number
          p_model: string | null
          p_tools: string[]
          p_labels: Json
          p_notes?: string | null
          p_started_at?: string
        }
        Returns: string
      }
      triage_set: {
        Args: { p_secret: string; p_id: string; p_category: string; p_urgent: boolean }
        Returns: undefined
      }
      create_wyd: {
        Args: {
          p_secret: string
          p_body: string
          p_audience: Database["public"]["Enums"]["audience_t"]
          p_city: string
          p_area: string
          p_tags: string[]
          p_live: boolean
          p_reason: string
        }
        Returns: string
      }
      match_users: {
        Args: { p_thread: string }
        Returns: { user_id: string }[]
      }
    }
    Enums: {
      audience_t: "all" | "women" | "men" | "non_binary"
      gender_t: "female" | "male" | "non_binary"
      profile_status_t: "pending" | "approved" | "rejected" | "suspended"
      request_status_t: "pending" | "accepted" | "declined"
      thread_status_t: "live" | "review" | "blocked"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"]
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]

export const Constants = {
  public: {
    Enums: {
      audience_t: ["all", "women", "men", "non_binary"],
      gender_t: ["female", "male", "non_binary"],
      profile_status_t: ["pending", "approved", "rejected", "suspended"],
      request_status_t: ["pending", "accepted", "declined"],
      thread_status_t: ["live", "review", "blocked"],
    },
  },
} as const
