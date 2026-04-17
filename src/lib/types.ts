export type UserRole = "agent" | "admin";

export type Profile = {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  active: boolean;
};

export type DailyReport = {
  id: string;
  agent_id: string;
  report_date: string; // YYYY-MM-DD
  leads_contacted: number;
  leads_answered: number;
  appointments_set: number;
  presentations_done: number;
  closings: number;
  premium_total: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type WeeklyAudit = {
  id: string;
  agent_id: string;
  week_start: string;
  crm_leads_contacted: number | null;
  crm_leads_answered: number | null;
  crm_appointments: number | null;
  crm_presentations: number | null;
  crm_closings: number | null;
  crm_premium_total: number | null;
  admin_notes: string | null;
  created_at: string;
};

export type FunnelTotals = {
  leads_contacted: number;
  leads_answered: number;
  appointments_set: number;
  presentations_done: number;
  closings: number;
  premium_total: number;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at"> & { created_at?: string };
        Update: Partial<Profile>;
      };
      daily_reports: {
        Row: DailyReport;
        Insert: Omit<DailyReport, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<DailyReport>;
      };
      weekly_audits: {
        Row: WeeklyAudit;
        Insert: Omit<WeeklyAudit, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<WeeklyAudit>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
};
