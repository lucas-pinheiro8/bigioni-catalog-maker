// Tipos do banco — espelham supabase/setup.sql.
// Se mudar o banco, regenere com: npx supabase gen types typescript --project-id <id> > src/integrations/supabase/types.ts
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      banners: {
        Row: {
          id: string;
          url: string;
          url_mobile: string | null;
          ordem: number;
          ativo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          url: string;
          url_mobile?: string | null;
          ordem?: number;
          ativo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          url?: string;
          url_mobile?: string | null;
          ordem?: number;
          ativo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      produtos: {
        Row: {
          id: string;
          referencia: string;
          linha: string;
          couro: string;
          solado: string;
          tamanho_min: number;
          tamanho_max: number;
          preco: number;
          ativo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          referencia: string;
          linha?: string;
          couro?: string;
          solado?: string;
          tamanho_min?: number;
          tamanho_max?: number;
          preco?: number;
          ativo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          referencia?: string;
          linha?: string;
          couro?: string;
          solado?: string;
          tamanho_min?: number;
          tamanho_max?: number;
          preco?: number;
          ativo?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      produto_cores: {
        Row: {
          id: string;
          produto_id: string;
          nome: string;
          ordem: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          produto_id: string;
          nome: string;
          ordem?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          produto_id?: string;
          nome?: string;
          ordem?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "produto_cores_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
        ];
      };
      produto_fotos: {
        Row: {
          id: string;
          cor_id: string;
          url: string;
          ordem: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          cor_id: string;
          url: string;
          ordem?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          cor_id?: string;
          url?: string;
          ordem?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "produto_fotos_cor_id_fkey";
            columns: ["cor_id"];
            isOneToOne: false;
            referencedRelation: "produto_cores";
            referencedColumns: ["id"];
          },
        ];
      };
      pedidos: {
        Row: {
          id: string;
          numero: number;
          cliente: Json;
          marca: Json;
          itens: Json;
          total_pares: number;
          total_valor: number;
          origem_ip_hash: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          numero?: number;
          cliente: Json;
          marca?: Json;
          itens: Json;
          total_pares: number;
          total_valor: number;
          origem_ip_hash?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          numero?: number;
          cliente?: Json;
          marca?: Json;
          itens?: Json;
          total_pares?: number;
          total_valor?: number;
          origem_ip_hash?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      tentativas_login: {
        Row: {
          id: number;
          ip_hash: string;
          sucesso: boolean;
          created_at: string;
        };
        Insert: {
          id?: number;
          ip_hash: string;
          sucesso?: boolean;
          created_at?: string;
        };
        Update: {
          id?: number;
          ip_hash?: string;
          sucesso?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
