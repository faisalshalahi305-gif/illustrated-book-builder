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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      app_owner: {
        Row: {
          created_at: string
          singleton: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          singleton?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          singleton?: boolean
          user_id?: string
        }
        Relationships: []
      }
      lessons: {
        Row: {
          chapter: number
          id: string
          position: number
          title: string
        }
        ComputedFields: never
        Insert: {
          chapter?: number
          id?: string
          position: number
          title: string
        }
        Update: {
          chapter?: number
          id?: string
          position?: number
          title?: string
        }
        Relationships: []
      }
      question_reports: {
        Row: {
          created_at: string
          id: string
          note: string | null
          question_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          question_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_reports_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      question_states: {
        Row: {
          correct_count: number
          last_streak_date: string | null
          mastered_at: string | null
          question_id: string
          segment_id: string
          status: string
          streak: number
          updated_at: string
          user_id: string
          wrong_count: number
        }
        ComputedFields: never
        Insert: {
          correct_count?: number
          last_streak_date?: string | null
          mastered_at?: string | null
          question_id: string
          segment_id: string
          status: string
          streak?: number
          updated_at?: string
          user_id?: string
          wrong_count?: number
        }
        Update: {
          correct_count?: number
          last_streak_date?: string | null
          mastered_at?: string | null
          question_id?: string
          segment_id?: string
          status?: string
          streak?: number
          updated_at?: string
          user_id?: string
          wrong_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "question_states_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_states_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "segments"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          choices: NonNullable<Json>
          correct_index: number
          created_at: string
          hint: string | null
          id: string
          image_url: string | null
          position: number
          rule_id: string
          solution: string | null
          source: string
          stem: string
        }
        ComputedFields: never
        Insert: {
          choices: NonNullable<Json>
          correct_index: number
          created_at?: string
          hint?: string | null
          id?: string
          image_url?: string | null
          position?: number
          rule_id: string
          solution?: string | null
          source?: string
          stem: string
        }
        Update: {
          choices?: NonNullable<Json>
          correct_index?: number
          created_at?: string
          hint?: string | null
          id?: string
          image_url?: string | null
          position?: number
          rule_id?: string
          solution?: string | null
          source?: string
          stem?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "rules"
            referencedColumns: ["id"]
          },
        ]
      }
      rule_marks: {
        Row: {
          note: string | null
          rule_id: string
          starred: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          note?: string | null
          rule_id: string
          starred?: boolean
          user_id?: string
        }
        Update: {
          note?: string | null
          rule_id?: string
          starred?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rule_marks_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "rules"
            referencedColumns: ["id"]
          },
        ]
      }
      rules: {
        Row: {
          body: string
          chapter: number
          id: string
          image_url: string | null
          lesson_id: string
          number: number
          title: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          chapter?: number
          id?: string
          image_url?: string | null
          lesson_id: string
          number: number
          title?: string | null
        }
        Update: {
          body?: string
          chapter?: number
          id?: string
          image_url?: string | null
          lesson_id?: string
          number?: number
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rules_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      segments: {
        Row: {
          chapter: number
          created_at: string
          from_rule: number
          id: string
          studied_on: string
          title: string
          to_rule: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter?: number
          created_at?: string
          from_rule: number
          id?: string
          studied_on: string
          title: string
          to_rule: number
          user_id?: string
        }
        Update: {
          chapter?: number
          created_at?: string
          from_rule?: number
          id?: string
          studied_on?: string
          title?: string
          to_rule?: number
          user_id?: string
        }
        Relationships: []
      }
      session_items: {
        Row: {
          answered_at: string | null
          choice_order: number[]
          guessed: boolean
          hint_used: boolean
          id: string
          is_correct: boolean | null
          position: number
          question_id: string
          recall_correct: boolean | null
          recalled_rule_id: string | null
          segment_id: string | null
          selected_index: number | null
          session_id: string
          status_after: string | null
          status_before: string | null
          time_spent_ms: number
          timed_out: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          choice_order: number[]
          guessed?: boolean
          hint_used?: boolean
          id?: string
          is_correct?: boolean | null
          position: number
          question_id: string
          recall_correct?: boolean | null
          recalled_rule_id?: string | null
          segment_id?: string | null
          selected_index?: number | null
          session_id: string
          status_after?: string | null
          status_before?: string | null
          time_spent_ms?: number
          timed_out?: boolean
          user_id?: string
        }
        Update: {
          answered_at?: string | null
          choice_order?: number[]
          guessed?: boolean
          hint_used?: boolean
          id?: string
          is_correct?: boolean | null
          position?: number
          question_id?: string
          recall_correct?: boolean | null
          recalled_rule_id?: string | null
          segment_id?: string | null
          selected_index?: number | null
          session_id?: string
          status_after?: string | null
          status_before?: string | null
          time_spent_ms?: number
          timed_out?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_items_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_items_recalled_rule_id_fkey"
            columns: ["recalled_rule_id"]
            isOneToOne: false
            referencedRelation: "rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_items_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "segments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          created_at: string
          current_index: number
          finished_at: string | null
          id: string
          kind: string
          local_date: string
          seconds_limit: number | null
          segment_id: string | null
          status: string
          timing_mode: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_index?: number
          finished_at?: string | null
          id?: string
          kind: string
          local_date: string
          seconds_limit?: number | null
          segment_id?: string | null
          status?: string
          timing_mode: string
          user_id?: string
        }
        Update: {
          created_at?: string
          current_index?: number
          finished_at?: string | null
          id?: string
          kind?: string
          local_date?: string
          seconds_limit?: number | null
          segment_id?: string | null
          status?: string
          timing_mode?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "segments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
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
