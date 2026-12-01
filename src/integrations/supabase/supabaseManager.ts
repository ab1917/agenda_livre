import { supabase, supabasePublic, resetSupabaseClients } from '@/integrations/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/database.types';

// Classe para gerenciar os clientes Supabase
// Agora atua como um wrapper em torno do singletonClient para garantir instância única
class SupabaseManager {
  private static instance: SupabaseManager;

  // Construtor privado para garantir o padrão Singleton
  private constructor() {}

  // Método para obter a instância única
  public static getInstance(): SupabaseManager {
    if (!SupabaseManager.instance) {
      SupabaseManager.instance = new SupabaseManager();
    }
    return SupabaseManager.instance;
  }

  // Getter para o cliente autenticado
  public get authClient(): SupabaseClient<Database> {
    return supabase;
  }

  // Getter para o cliente público
  public get publicClient(): SupabaseClient<Database> {
    return supabasePublic;
  }

  // Método para limpar e recriar os clientes (útil para testes)
  public resetClients(): void {
    resetSupabaseClients();
  }
}

// Exportar o gerenciador como singleton
export const supabaseManager = SupabaseManager.getInstance();

// Exportar os clientes para uso direto
export const supabaseClient = supabaseManager.authClient; // Renomeado para evitar conflito de nome na importação
export const supabasePublicClient = supabaseManager.publicClient;

// Manter compatibilidade com exports antigos se necessário
export { supabase as supabaseLegacy, supabasePublic as supabasePublicLegacy }; 
// Mas o arquivo original exportava 'supabase' e 'supabasePublic' consts.
// Vamos re-exportar para manter compatibilidade exata.
export { supabase, supabasePublic };
