export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Cadence = "daily" | "weekly" | "monthly" | "yearly" | "once";
export type MediaType = "photo" | "video";

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          push_token: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_url?: string | null;
          push_token?: string | null;
          created_at?: string;
        };
        Update: {
          display_name?: string;
          avatar_url?: string | null;
          push_token?: string | null;
        };
      };
      couples: {
        Row: {
          id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          created_at?: string;
        };
        Update: Record<string, never>;
      };
      couple_members: {
        Row: {
          couple_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: {
          couple_id: string;
          user_id: string;
          joined_at?: string;
        };
        Update: Record<string, never>;
      };
      couple_invites: {
        Row: {
          id: string;
          couple_id: string;
          inviter_id: string;
          code: string;
          accepted_at: string | null;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          inviter_id: string;
          code: string;
          accepted_at?: string | null;
          expires_at: string;
          created_at?: string;
        };
        Update: {
          accepted_at?: string | null;
        };
      };
      goals: {
        Row: {
          id: string;
          couple_id: string;
          owner_id: string | null;
          is_joint: boolean;
          title: string;
          description: string | null;
          cadence: Cadence;
          cadence_target: number;
          emoji: string;
          color: string;
          starts_on: string;
          ends_on: string | null;
          archived_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          couple_id: string;
          owner_id?: string | null;
          is_joint?: boolean;
          title: string;
          description?: string | null;
          cadence: Cadence;
          cadence_target?: number;
          emoji: string;
          color: string;
          starts_on?: string;
          ends_on?: string | null;
          archived_at?: string | null;
          created_at?: string;
        };
        Update: {
          title?: string;
          description?: string | null;
          cadence?: Cadence;
          cadence_target?: number;
          is_joint?: boolean;
          emoji?: string;
          color?: string;
          ends_on?: string | null;
          archived_at?: string | null;
        };
      };
      completions: {
        Row: {
          id: string;
          goal_id: string;
          user_id: string;
          note: string | null;
          completed_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          goal_id: string;
          user_id: string;
          note?: string | null;
          completed_at?: string;
          created_at?: string;
        };
        Update: {
          note?: string | null;
        };
      };
      completion_media: {
        Row: {
          id: string;
          completion_id: string;
          storage_path: string;
          media_type: MediaType;
          width: number | null;
          height: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          completion_id: string;
          storage_path: string;
          media_type?: MediaType;
          width?: number | null;
          height?: number | null;
          created_at?: string;
        };
        Update: { storage_path?: string; };
      };
      goal_reminders: {
        Row: {
          id: string;
          goal_id: string;
          user_id: string;
          enabled: boolean;
          hour: number;
          minute: number;
          day_of_week: number | null;
          timezone: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          goal_id: string;
          user_id: string;
          enabled?: boolean;
          hour: number;
          minute?: number;
          day_of_week?: number | null;
          timezone?: string;
          created_at?: string;
        };
        Update: {
          enabled?: boolean;
          hour?: number;
          minute?: number;
          day_of_week?: number | null;
          timezone?: string;
        };
      };
      dreams: {
        Row: {
          id: string;
          couple_id: string;
          owner_id: string | null;
          title: string;
          note: string | null;
          emoji: string;
          achieved_at: string | null;
          created_at: string;
          // Added in 0010 — optional so the app keeps working before the
          // migration is applied.
          achieved_note?: string | null;
          achieved_photo_path?: string | null;
          achieved_photo_width?: number | null;
          achieved_photo_height?: number | null;
          achieved_by?: string | null;
        };
        Insert: {
          id?: string;
          couple_id: string;
          owner_id?: string | null;
          title: string;
          note?: string | null;
          emoji?: string;
          achieved_at?: string | null;
          created_at?: string;
        };
        Update: {
          title?: string;
          note?: string | null;
          emoji?: string;
          owner_id?: string | null;
          achieved_at?: string | null;
          achieved_note?: string | null;
          achieved_photo_path?: string | null;
          achieved_photo_width?: number | null;
          achieved_photo_height?: number | null;
          achieved_by?: string | null;
        };
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          subscription: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          subscription: Json;
          created_at?: string;
        };
        Update: {
          subscription?: Json;
        };
      };
    };
  };
}

// Convenience row types
export type UserRow = Database["public"]["Tables"]["users"]["Row"];
export type CoupleRow = Database["public"]["Tables"]["couples"]["Row"];
export type GoalRow = Database["public"]["Tables"]["goals"]["Row"];
export type CompletionRow = Database["public"]["Tables"]["completions"]["Row"];
export type CompletionMediaRow = Database["public"]["Tables"]["completion_media"]["Row"];
export type DreamRow = Database["public"]["Tables"]["dreams"]["Row"];
export type GoalReminderRow = Database["public"]["Tables"]["goal_reminders"]["Row"];

// The goals list only needs what period math uses — notes and media are loaded
// per goal (history) or per page (journal).
export type CompletionLite = Pick<CompletionRow, "id" | "goal_id" | "user_id" | "completed_at">;

export type GoalWithCompletions = GoalRow & {
  completions: CompletionLite[];
};

export type MediaLite = Pick<CompletionMediaRow, "id" | "storage_path" | "width" | "height">;

export const REACTIONS = ["❤️", "🔥", "👏", "😂", "🥹"] as const;
export type ReactionEmoji = (typeof REACTIONS)[number];
export type ReactionLite = { user_id: string; emoji: string };

export type CompletionWithMedia = CompletionLite & {
  note: string | null;
  completion_media: MediaLite[];
  completion_reactions?: ReactionLite[];
};

export type JournalCompletion = CompletionWithMedia & {
  goals: { title: string; color: string } | null;
};
