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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      crew: {
        Row: {
          created_at: string
          crew_name: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_name?: string | null
          id?: number
        }
        Update: {
          created_at?: string
          crew_name?: string | null
          id?: number
        }
        Relationships: []
      }
      gear: {
        Row: {
          category: Database["public"]["Enums"]["gear_category"]
          created_at: string
          description: string | null
          equipment_name: string | null
          id: number
          price: number | null
          quantity: number | null
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["gear_category"]
          created_at?: string
          description?: string | null
          equipment_name?: string | null
          id?: number
          price?: number | null
          quantity?: number | null
        }
        Update: {
          category?: Database["public"]["Enums"]["gear_category"]
          created_at?: string
          description?: string | null
          equipment_name?: string | null
          id?: number
          price?: number | null
          quantity?: number | null
        }
        Relationships: []
      }
      media: {
        Row: {
          created_at: string
          crew_id: number | null
          display_order: number | null
          file_path: string | null
          gear_id: number | null
          id: number
          is_thumbnail: boolean
          project_id: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_id?: number | null
          display_order?: number | null
          file_path?: string | null
          gear_id?: number | null
          id?: number
          is_thumbnail?: boolean
          project_id?: number | null
        }
        Update: {
          created_at?: string
          crew_id?: number | null
          display_order?: number | null
          file_path?: string | null
          gear_id?: number | null
          id?: number
          is_thumbnail?: boolean
          project_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crew"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_gear_id_fkey"
            columns: ["gear_id"]
            isOneToOne: false
            referencedRelation: "gear"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      project: {
        Row: {
          brief_description: string | null
          client: string | null
          created_at: string
          director: string | null
          full_description: string | null
          id: number
          slug: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          brief_description?: string | null
          client?: string | null
          created_at?: string
          director?: string | null
          full_description?: string | null
          id?: number
          slug?: string | null
          title?: string | null
        }
        Update: {
          brief_description?: string | null
          client?: string | null
          created_at?: string
          director?: string | null
          full_description?: string | null
          id?: number
          slug?: string | null
          title?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      gear_category:
        | "camera"
        | "lens"
        | "lens_adapter"
        | "camera_support"
        | "monitoring"
        | "power"
        | "filter"
        | "mattebox"
        | "lighting"
        | "grip"
        | "sound_recorder"
        | "microphone"
        | "boom_poles"
        | "windjammer"
        | "sound_accessories"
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
      gear_category: [
        "camera",
        "lens",
        "lens_adapter",
        "camera_support",
        "monitoring",
        "power",
        "filter",
        "mattebox",
        "lighting",
        "grip",
        "sound_recorder",
        "microphone",
        "boom_poles",
        "windjammer",
        "sound_accessories",
      ],
    },
  },
} as const
