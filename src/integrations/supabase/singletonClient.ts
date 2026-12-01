import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/config/supabase';

// Usar as chaves do arquivo de configuração
// Isso garante que as chaves corretas sejam usadas, mesmo que as variáveis de ambiente não estejam definidas

// Validar configurações
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(`
    Configuração do Supabase ausente:
    - SUPABASE_URL: ${SUPABASE_URL ? '✅' : '❌'}
    - SUPABASE_ANON_KEY: ${SUPABASE_ANON_KEY ? '✅' : '❌'}
    
    Por favor, verifique a configuração do Supabase.
  `);
}

// Verificar se já existe uma instância global
declare global {
  interface Window {
    __SUPABASE_AUTH_INSTANCE__: any;
    __SUPABASE_PUBLIC_INSTANCE__: any;
  }
}

// Função para obter o cliente autenticado
export function getSupabase() {
  if (typeof window !== 'undefined') {
    if (!window.__SUPABASE_AUTH_INSTANCE__) {
      // console.log('🔑 Criando nova instância do cliente Supabase autenticado');
      window.__SUPABASE_AUTH_INSTANCE__ = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
          storageKey: 'agenda-livre-auth-v4'
        }
      });
    }
    return window.__SUPABASE_AUTH_INSTANCE__;
  }
  
  // Fallback para SSR ou testes
  return createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
      storageKey: 'agenda-livre-auth-v4'
    }
  });
}

// Função para obter o cliente público
export function getSupabasePublic() {
  if (typeof window !== 'undefined') {
    if (!window.__SUPABASE_PUBLIC_INSTANCE__) {
      // console.log('🌐 Criando nova instância do cliente Supabase público');
      window.__SUPABASE_PUBLIC_INSTANCE__ = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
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
    return window.__SUPABASE_PUBLIC_INSTANCE__;
  }
  
  // Fallback para SSR ou testes
  return createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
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

// Exportar funções para uso direto - evita inicialização precoce
export const supabase = typeof window !== 'undefined' ? getSupabase() : createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'agenda-livre-auth-v4'
  }
});

export const supabasePublic = typeof window !== 'undefined' ? getSupabasePublic() : createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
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

// Função para limpar as instâncias (útil para testes)
export function resetSupabaseClients() {
  if (typeof window !== 'undefined') {
    window.__SUPABASE_AUTH_INSTANCE__ = null;
    window.__SUPABASE_PUBLIC_INSTANCE__ = null;
  }
}
