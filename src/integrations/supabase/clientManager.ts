import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Get environment variables
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Validar configurações
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(`
    Configuração do Supabase ausente:
    - SUPABASE_URL: ${SUPABASE_URL ? '✅' : '❌'}
    - SUPABASE_ANON_KEY: ${SUPABASE_ANON_KEY ? '✅' : '❌'}
    
    Por favor, verifique a configuração do Supabase.
  `);
}

// Singleton para gerenciar instâncias do cliente Supabase
class SupabaseClientManager {
  private static instance: SupabaseClientManager;
  private authClient: SupabaseClient<Database> | null = null;
  private publicClient: SupabaseClient<Database> | null = null;

  private constructor() {
    // Construtor privado para garantir o padrão Singleton
  }

  public static getInstance(): SupabaseClientManager {
    if (!SupabaseClientManager.instance) {
      SupabaseClientManager.instance = new SupabaseClientManager();
    }
    return SupabaseClientManager.instance;
  }

  // Cliente autenticado para rotas protegidas
  public getAuthClient(): SupabaseClient<Database> {
    if (!this.authClient) {
      this.authClient = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
          storageKey: 'agenda-livre-auth-v4'
        }
      });
    }
    return this.authClient;
  }

  // Cliente público para rotas públicas
  public getPublicClient(): SupabaseClient<Database> {
    if (!this.publicClient) {
      this.publicClient = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
          storageKey: 'agenda-livre-public-v4'
        },
        global: {
          headers: {
            'X-Client-Info': 'agenda-livre-public'
          }
        }
      });
    }
    return this.publicClient;
  }
}

// Exportar instâncias dos clientes
export const supabase = SupabaseClientManager.getInstance().getAuthClient();
export const supabasePublic = SupabaseClientManager.getInstance().getPublicClient();
